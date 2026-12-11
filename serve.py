"""Run the vocabulary app with write access to its project CSVs."""

import argparse
import hashlib
import json
import os
import tempfile
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
STATIC_FILES = {
    "/": ("language_practice.html", "text/html"),
    "/language_practice.html": ("language_practice.html", "text/html"),
    "/assets/practice.css": ("assets/practice.css", "text/css"),
    "/assets/csv.js": ("assets/csv.js", "text/javascript"),
    "/assets/practice.js": ("assets/practice.js", "text/javascript"),
    "/assets/vocabulary.js": ("assets/vocabulary.js", "text/javascript"),
}
CSV_PREFIX = "/api/vocabulary/"
WRITE_LOCK = Lock()


def csv_files():
    return {
        path.name: path for path in ROOT.glob("*.csv")
        if path.is_file() and not path.is_symlink()
    }


def version(data):
    return f'"{hashlib.sha256(data).hexdigest()}"'


class Handler(BaseHTTPRequestHandler):
    @property
    def host(self):
        return f"127.0.0.1:{self.server.server_port}"

    def send_data(self, data, content_type, etag=None):
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", f"{content_type}; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        if etag:
            self.send_header("ETag", etag)
        self.end_headers()
        self.wfile.write(data)

    def csv_path(self, url_path):
        if not url_path.startswith(CSV_PREFIX):
            return None
        return csv_files().get(unquote(url_path[len(CSV_PREFIX):]))

    def do_GET(self):
        if self.headers.get("Host") != self.host:
            self.send_error(HTTPStatus.FORBIDDEN)
            return
        url_path = urlsplit(self.path).path
        if url_path == "/api/vocabulary":
            self.send_data(json.dumps(sorted(csv_files())).encode(), "application/json")
            return
        try:
            path = self.csv_path(url_path)
            if path:
                data = path.read_bytes()
                self.send_data(data, "text/csv", version(data))
            elif url_path in STATIC_FILES:
                filename, content_type = STATIC_FILES[url_path]
                self.send_data((ROOT / filename).read_bytes(), content_type)
            else:
                self.send_error(HTTPStatus.NOT_FOUND)
        except OSError:
            self.send_error(HTTPStatus.INTERNAL_SERVER_ERROR)

    def do_POST(self):
        # Only the app's own origin can submit updates.
        if self.headers.get("Host") != self.host or self.headers.get("Origin") != f"http://{self.host}":
            self.send_error(HTTPStatus.FORBIDDEN)
            return
        path = self.csv_path(urlsplit(self.path).path)
        if not path:
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        length = self.headers.get("Content-Length", "")
        if self.headers.get_content_type() != "text/csv" or not length.isascii() or not length.isdecimal():
            self.send_error(HTTPStatus.BAD_REQUEST)
            return
        if len(length) > 8 or int(length) > 10 * 1024 * 1024:
            self.send_error(HTTPStatus.REQUEST_ENTITY_TOO_LARGE)
            return
        data = self.rfile.read(int(length))
        try:
            if len(data) != int(length) or not data.decode("utf-8-sig").strip():
                self.send_error(HTTPStatus.BAD_REQUEST)
                return
        except UnicodeDecodeError:
            self.send_error(HTTPStatus.BAD_REQUEST)
            return
        try:
            with WRITE_LOCK:
                if self.headers.get("If-Match") != version(path.read_bytes()):
                    self.send_error(HTTPStatus.PRECONDITION_FAILED)
                    return
                with tempfile.NamedTemporaryFile(dir=ROOT, delete=False) as temporary:
                    temp_path = Path(temporary.name)
                try:
                    temp_path.write_bytes(data)
                    temp_path.chmod(path.stat().st_mode & 0o777)
                    os.replace(temp_path, path)
                finally:
                    temp_path.unlink(missing_ok=True)
        except OSError:
            self.send_error(HTTPStatus.INTERNAL_SERVER_ERROR)
            return
        self.send_data(b"", "text/plain", version(data))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), Handler) as server:
        print(f"Open http://127.0.0.1:{server.server_port}/language_practice.html", flush=True)
        server.serve_forever()

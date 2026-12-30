import http.client
import json
import tempfile
import threading
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

import serve


class SaveTest(unittest.TestCase):
    def test_only_current_version_from_app_origin_can_be_saved(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(serve, "ROOT", Path(folder)):
            csv = Path(folder) / "unit 1" / "deck.csv"
            csv.parent.mkdir()
            original = b"\xef\xbb\xbfKorean,English\r\nword,original\r\n"
            updated = original.replace(b"original", b"updated")
            csv.write_bytes(original)
            with serve.ThreadingHTTPServer(("127.0.0.1", 0), serve.Handler) as server:
                worker = threading.Thread(target=server.serve_forever, daemon=True)
                worker.start()
                try:
                    with closing(http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=3)) as client:
                        client.request("GET", "/api/vocabulary")
                        self.assertEqual(json.loads(client.getresponse().read()), ["unit 1/deck.csv"])
                        path = "/api/vocabulary/unit%201/deck.csv"
                        client.request("GET", path)
                        response = client.getresponse()
                        self.assertEqual(response.read(), original)
                        headers = {"Content-Type": "text/csv", "If-Match": response.getheader("ETag")}
                        client.request("POST", path, updated, headers)
                        response = client.getresponse()
                        self.assertEqual(response.status, 403)
                        response.read()
                        self.assertEqual(csv.read_bytes(), original)

                        headers["Origin"] = f"http://127.0.0.1:{server.server_port}"
                        client.request("POST", path, updated, headers)
                        response = client.getresponse()
                        self.assertEqual(response.status, 200)
                        response.read()
                        self.assertEqual(csv.read_bytes(), updated)

                        client.request("POST", path, original, headers)
                        response = client.getresponse()
                        self.assertEqual(response.status, 412)
                        response.read()
                        self.assertEqual(csv.read_bytes(), updated)
                finally:
                    server.shutdown()
                    worker.join()

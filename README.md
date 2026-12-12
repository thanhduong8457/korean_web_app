# Language Vocabulary Practice

Open `language_practice.html` in a browser. Choose **Load vocabulary CSV** or use the file picker to select a Korean or Chinese CSV. No vocabulary loads automatically, and an invalid file leaves the current session in place. Loading a valid file starts a new session and sets the practice modes for that language.

Included files:

- `unit8_locations.csv` contains Korean vocabulary. `unit11_transport.csv` includes example sentences and English translations.
- `chinese_vocabulary.csv` contains the 20 Chinese entries from `new_word.md`.

CSV headers determine the language:

- Korean requires `Korean` and `English`. Optional columns include `Hanja`, `Category`, `Example_Korean` (or `Example`), and `Example_English`.
- Chinese requires `Simplified` (or `Chinese`) and `Vietnamese`. Optional columns include `Traditional`, `Pinyin`, `Category`, and `Example`.

Use a UTF-8 CSV with at least one usable entry. Practice skips blank, malformed, incomplete, and duplicate rows.

Choose **System**, **Light**, or **Dark** from the **Theme** menu. Examples appear with revealed answers and in **Show all words** when the CSV provides them.

Hanja appears with Korean prompts, revealed Korean answers, and entries in **Show all words**. Use the **Hanja** field in **Edit** or **Add word** to update it.

After loading a CSV, select **Show all words** to see the entire deck. Select **Copy** beside an entry to copy its word. Use **Edit** beside a word or **Add word**, then select **Save entry**. A file opened from **Project CSV** is saved in place. For a file opened with **Load vocabulary CSV**, use **Download CSV** to keep your changes. Both save paths preserve existing columns and practice data and append any newly used optional columns.

Choose a direction and optionally filter by category. Press Enter to check an answer, then Enter again to advance. An empty answer reveals the solution and counts as incorrect. Switching modes preserves session scores; loading another CSV or selecting **Restart session** clears them. Flashcard review, pronunciation, and remembered/practice-again ratings remain available.

For Korean, English answers ignore case, extra whitespace, and final punctuation; spaced slash alternatives and optional parenthetical explanations work as before. For Chinese, Vietnamese answers ignore case and normalize Unicode while keeping accents. Commas, semicolons, and spaced slashes explicitly list Vietnamese alternatives. Chinese answers accept the listed Simplified or Traditional form, but not Pinyin.

To save directly to a project CSV, run this command from the project folder:

```sh
python3 serve.py
```

Open http://127.0.0.1:8000/language_practice.html, select a file under **Project CSV**, and use **Save entry** to write updates automatically. The local server keeps the app available while it runs. Open the HTML directly for file-picker imports and CSV downloads. Pronunciation requires browser speech support and a suitable Korean or Chinese voice.

## Project structure

- `language_practice.html` contains the page and dialog markup.
- `assets/practice.css` contains the layout, typography, and themes.
- `assets/csv.js` handles CSV reading, entry validation, and export.
- `assets/practice.js` runs quiz and flashcard sessions.
- `assets/vocabulary.js` handles theme controls, file loading, and the vocabulary editor.
- `serve.py` serves the app locally and saves changes to project CSVs.

Run `node tests/csv.test.cjs` to check CSV edits and export, and `python3 -B -m unittest discover -s tests` to check server saves and stale-file protection. The app requires no dependency install or build.

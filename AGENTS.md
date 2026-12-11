# Repository Guidelines

## Project Structure

- `language_practice.html` contains the interface markup. `assets/practice.css` defines the layout and themes. `assets/csv.js` handles CSV data, `assets/practice.js` runs practice sessions, and `assets/vocabulary.js` handles imports, the editor, and theme selection.
- Root-level CSV files supply vocabulary. Use `unit8_locations.csv` for a Korean example and `chinese_vocabulary.csv` for a Chinese example. `new_word.md` records the original Chinese vocabulary, and `README.md` explains how to use the app.

## Local Development

Run `python3 serve.py` from the repository root and open `http://127.0.0.1:8000/language_practice.html`. Choose a **Project CSV** to save edits directly to that file. Opening `language_practice.html` directly also supports file-picker imports and downloads. The page runs without a build or dependency install.

## Coding Style and Vocabulary Files

Use two-space indentation, camelCase for JavaScript names and element IDs, and kebab-case for CSS classes. Match the surrounding style. The repository has no configured formatter or linter.

Use descriptive dataset names such as `unit8_locations.csv`. Korean imports require `Korean` and `English`. Chinese imports require `Simplified` or `Chinese`, plus `Vietnamese`. Both accept `Category`. When editing a dataset, preserve its column order, encoding, line endings, and existing practice fields. Quote fields containing commas and check for duplicate entries before adding rows.

## Manual Testing

Run `node tests/csv.test.cjs` for CSV round-trip checks. For app changes, load a Korean and a Chinese dataset and verify both answer directions, category filtering, and flashcard review. Check that a successful import resets scores and that a rejected file preserves the active session. For CSV changes, load the edited file and confirm the expected entry count and category labels.

## Commits and Pull Requests

Recent commits use short, action-oriented subjects such as `add new words for unit 8`. Keep each commit focused. In a pull request, summarize what changed, list the datasets or browser flows checked, and link the related issue when one exists. Include a screenshot for visible UI changes.

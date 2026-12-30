# Repository Guidelines

## Project Structure

- `language_practice.html` contains the markup, `assets/` the styles and scripts, and `serve.py` the local server. `README.md` lists what each file does and explains how to use the app.
- Vocabulary lives in `active_korean1/`, `active_korean2/`, and `chinese_vocabulary.csv`. Use `active_korean2/active_korean2_unit6_etiquette.csv` as a Korean example.

## Local Development

Run `python3 serve.py` from the repository root and open `http://127.0.0.1:8000/language_practice.html`. Edits to decks on the home screen save directly to their CSV. Opening `language_practice.html` directly also supports file-picker imports and downloads. The page runs without a build or dependency install.

## Adding Vocabulary (required)

Before adding words to a CSV, creating a deck, or parsing notes, photos, or textbook pages into one, read `VOCABULARY_RULES.md` in full and follow it. It defines the header, every column, and the allowed `Part_of_Speech` values. The work is finished only when `node tests/decks.test.cjs` exits without errors.

## Coding Style and Vocabulary Files

Use two-space indentation, camelCase for JavaScript names and element IDs, and kebab-case for CSS classes. Match the surrounding style. The repository has no configured formatter or linter.

Use descriptive dataset names such as `unit8_locations.csv`. Korean imports require `Korean` and `English`. Chinese imports require `Simplified` or `Chinese`, plus `Vietnamese`. Both accept `Category` and `Part_of_Speech`. When editing a dataset, preserve its column order, encoding, line endings, and existing practice fields. Quote fields containing commas and check for duplicate entries before adding rows.

## Manual Testing

Run `node tests/csv.test.cjs` for CSV round trips, `node tests/decks.test.cjs` to check every deck against `VOCABULARY_RULES.md`, `node tests/practice.test.cjs` for answer matching and scoring, and `python3 -B -m unittest discover -s tests` for the server. For app changes, load a Korean and a Chinese dataset and verify both answer directions, category and word type filtering, and flashcard review. Check that the results screen offers the missed words and that a rejected file leaves the home screen open with an explanation. For CSV changes, load the edited file and confirm the expected entry count and category labels.

## Commits and Pull Requests

Recent commits use short, action-oriented subjects such as `add new words for unit 8`. Keep each commit focused. In a pull request, summarize what changed, list the datasets or browser flows checked, and link the related issue when one exists. Include a screenshot for visible UI changes.

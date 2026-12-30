# Language Vocabulary Practice

Practice Korean and Chinese vocabulary from CSV files. From the project folder, run:

```sh
python3 serve.py
```

Then open http://127.0.0.1:8000/language_practice.html. The home screen lists every CSV in the project folder and its direct subfolders, grouped by folder. The app needs no dependency install or build.

You can also open `language_practice.html` directly in a browser. In that case, use **Open a CSV file** to load a deck and **Download CSV** to keep your edits.

## Using the app

1. **Choose a deck.** A file that cannot be read shows an explanation and leaves you on the home screen.
2. **Set up a round.** Pick a direction and, if you like, a category or word type, such as only verbs.
3. **Practice.** A round goes through each selected word.
   - **Write:** type the answer and press Enter to check it, then Enter again to continue. An empty answer reveals the solution and counts as missed.
   - **Flashcards:** flip the card, then choose **Practice again** or **Got it**. Words marked **Practice again** return until you remember them. Shortcuts: Space flips, 1 is practice again, 2 is got it, R listens.
4. **Review the results.** The score counts words you got right the first time. You can practice only the missed words or start a new round.

Scores last for one round and are not saved. Leaving a round ends it.

The deck page also lists its words. Search them, listen, copy, or select **Edit** or **Add word**. Decks opened from the home screen save straight to their CSV. If the file changed on disk in the meantime, the app refuses to overwrite it. Decks opened with **Open a CSV file** need **Download CSV**. Both ways keep existing columns and practice data, and append any newly used optional columns.

Pronunciation requires browser speech support and a suitable Korean or Chinese voice.

### Answer matching

- Korean and English: case, extra whitespace, and final punctuation are ignored. Spaced slashes separate alternatives, and text in parentheses is optional in English answers.
- Vietnamese: case is ignored and accents matter. Commas, semicolons, and spaced slashes separate alternatives.
- Chinese: the listed Simplified or Traditional form is accepted, but not Pinyin.

## Vocabulary files

Headers determine the language:

- Korean requires `Korean` and `English`. Optional columns include `Hanja`, `Category`, `Part_of_Speech`, `Example_Korean` (or `Example`), and `Example_English`.
- Chinese requires `Simplified` (or `Chinese`) and `Vietnamese`. Optional columns include `Traditional`, `Pinyin`, `Category`, `Part_of_Speech`, and `Example`.

Use a UTF-8 CSV with at least one usable entry. Practice skips blank, malformed, incomplete, and duplicate rows.

`Part_of_Speech` holds the word type (Noun, Verb, Adjective, and so on). It appears on cards and in the word list. [VOCABULARY_RULES.md](VOCABULARY_RULES.md) defines the allowed values and how to fill in every column, for people and for AI tools such as Codex.

To add a deck, put its CSV in a folder such as `active_korean2/`. The deck name comes from the filename: `active_korean2_unit6_etiquette.csv` appears as "Unit 6: Etiquette" under "Active Korean 2".

## Project structure

- `language_practice.html` contains the markup for every screen.
- `assets/practice.css` contains the styles. The theme colors are variables at the top.
- `assets/csv.js` handles CSV reading, entry validation, and export.
- `assets/languages.js` holds language labels, the word type list, and answer matching.
- `assets/session.js` holds round order and scoring.
- `assets/ui.js` holds shared helpers: navigation between screens, theme, copy, and speech.
- `assets/practice.js` runs the practice and results screens.
- `assets/deck.js` runs the deck page and word editor.
- `assets/library.js` runs the home screen, file loading, and saving.
- `serve.py` serves the app locally and saves changes to project CSVs.

## Tests

```sh
node tests/csv.test.cjs
node tests/practice.test.cjs
node tests/decks.test.cjs
python3 -B -m unittest discover -s tests
```

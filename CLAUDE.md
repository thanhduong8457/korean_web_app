# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

AGENTS.md above covers style, dataset rules, the manual test checklist, and commits. `README.md` describes user-facing behavior, including the answer-matching rules; update it when that behavior changes.

## Commands

```sh
python3 serve.py [--port 8000]                # run the app; edits write to the real CSVs
node tests/csv.test.cjs                       # CSV parse/edit/export checks (plain asserts, silent on success)
node tests/practice.test.cjs                  # answer matching and round scoring
node tests/decks.test.cjs                     # every CSV against VOCABULARY_RULES.md; run after any CSV edit
python3 -B -m unittest discover -s tests      # server save and stale-file checks
python3 -B -m unittest tests.test_serve.SaveTest.test_only_current_version_from_app_origin_can_be_saved   # single test
```

There is no build, lint, or dependency install.

## Architecture

The scripts are classic deferred scripts, not ES modules, because the page must keep working from `file://`. They share one global scope and load in the order listed in `language_practice.html`. Functions may call into later files at event time (`practice.js` calls `showDeck()` in `deck.js`), but top-level code may only use earlier files.

- **Pure logic, no DOM:** `csv.js`, `languages.js`, `session.js`. The Node tests load these with `vm`, so keep DOM access out of them.
- **Shared UI helpers:** `ui.js` (`$`, `el()`, `showScreen()`, theme, copy, speech).
- **Screens:** `practice.js`, `deck.js`, `library.js`. Each owns the listeners for its own elements. `library.js` loads last and starts the app.

**Flow:** `loadDeck()` (library) → `openDeck()` (deck) → `startRound()` (practice) → `showSummary()`. State lives in two globals: `activeDeck` in `deck.js` and `round` in `practice.js`. Setup and editing happen only on the deck screen, so a round never has to react to them.

**The `source` object** returned by `readVocabulary()` is the central data structure. `source.data` holds the usable entries, and each entry's `record` points to its original row in `source.records`. `writeVocabulary()` emits untouched rows from their raw text and serializes only edited ones, so unknown columns, malformed rows, the BOM, and line endings survive a save. Keep that lossless round trip when changing `csv.js`.

**Languages:** `readVocabulary()` detects `ko` or `zh` from the headers and maps internal keys (`word`, `meaning`, `cat`, `hanja`, and so on) to column names in `source.fields`. The editor form is generated from `fields`. `LANGUAGES` in `languages.js` holds labels, speech codes, and matching rules. A new language needs changes in both files; a new annotation field needs `fields` plus `wordNotes()`. `PARTS_OF_SPEECH` there is the single list of word types; the editor, the filter, and `decks.test.cjs` use it, and `VOCABULARY_RULES.md` documents it. Duplicates are keyed by word alone for Chinese, and by category, word, and meaning for Korean (`vocabularyKey()`).

**Saving:** `saveEntry()` edits a `structuredClone` of `source` and swaps it in only on success. With `activeDeck.project` set, it POSTs the whole file: the server checks `If-Match` against the SHA-256 ETag (412 if the file changed on disk), requires the app's own `Host` and `Origin`, and replaces the file atomically. Without it, the edit stays in memory and `hasEdits` triggers discard warnings until the CSV is downloaded.

**Server scope:** `serve.py` serves the page, `.css` and `.js` files directly in `assets/`, and CSVs in the root and its direct subfolders. Anything else returns 404.

## Vocabulary CSVs

Newer Korean decks use this header, with a UTF-8 BOM and CRLF line endings:

```
Category,Korean,English,EnKo_Attempts,EnKo_Accuracy,KoEn_Attempts,KoEn_Accuracy,EnKo_Forgot,KoEn_Forgot,Example_Korean,Example_English,Hanja,Part_of_Speech
```

The app preserves the practice columns but never updates them; scores exist only in memory for one round. Every deck has `Part_of_Speech`. Older decks lack the example and Hanja columns, and `unit1-5.csv` and `chinese_vocabulary.csv` use LF, so check a file before editing it.

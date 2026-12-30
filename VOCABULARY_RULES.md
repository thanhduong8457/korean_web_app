# Vocabulary CSV Rules

Follow these rules whenever you add words to a CSV, create a deck, or turn notes, a photo, or a textbook page into one. They apply to every person and every AI tool (Codex, Claude Code, and others).

## Steps

1. Read the source and list each vocabulary item once. Do not invent words that are not in the source. Report anything you cannot read instead of guessing.
2. Choose the file: `active_korean2/active_korean2_unit10_topic.csv` for a new unit, or the existing file for that unit.
3. Fill in the columns below for each word.
4. Look up `Part_of_Speech` and `Hanja` in a dictionary, preferably the [Korean Learners' Dictionary](https://krdict.korean.go.kr/eng). If you cannot look words up, say so and list the ones you are unsure about.
5. Run `node tests/decks.test.cjs` and fix every problem it reports.
6. Report the number of words added and any uncertain entries.

## File format

New Korean decks use exactly this header:

```csv
Category,Korean,English,EnKo_Attempts,EnKo_Accuracy,KoEn_Attempts,KoEn_Accuracy,EnKo_Forgot,KoEn_Forgot,Example_Korean,Example_English,Hanja,Part_of_Speech
```

- Save as UTF-8 with a BOM, CRLF line endings, and a final line ending.
- Quote any field that contains a comma, quotation mark, or line break. Write a quotation mark inside a field as `""`.
- Every row has the same number of fields as the header.
- When adding to an existing file, keep its header, column order, encoding, line endings, and practice values. Some older decks have fewer columns.

## Korean columns

| Column | Rule |
| --- | --- |
| `Category` | The unit topic, such as `Shopping`. Reuse the file's existing categories. This is a topic, not a part of speech. |
| `Korean` | Dictionary form for verbs and adjectives: `먹다`, not `먹어요`. Separate alternatives with ` / `: `하나 / 한`. |
| `English` | Short meaning. Use `to eat` for verbs and `to be busy` for adjectives. Separate alternatives with ` / ` and put explanations in parentheses: `older brother (said by a male)`. The app accepts each alternative as an answer, so do not separate them with commas. |
| `EnKo_Attempts` to `KoEn_Accuracy` | `0` for a new word. |
| `EnKo_Forgot`, `KoEn_Forgot` | Empty for a new word. |
| `Example_Korean` | One short, polite sentence (`-아요/어요`) that uses the word with this meaning, at the level of the unit. |
| `Example_English` | A natural translation of that sentence. |
| `Hanja` | Only for words with Chinese roots, keeping the Hangul part: `豫約하다`. Leave native Korean words and loanwords empty. |
| `Part_of_Speech` | Required. One value from the next section, spelled exactly as shown. |

Do not add a row whose Category, Korean, and English all match an existing row in the file.

## Part_of_Speech values

Use one value per row, and choose it for the meaning in that row. The same spelling can differ: `이` is a Noun as "tooth", a Determiner as "this", and a Numeral as "two".

| Value | Korean term | Use for | Examples |
| --- | --- | --- | --- |
| `Noun` | 명사 | People, things, places, names, days | 학교, 월요일, 제주도 |
| `Pronoun` | 대명사 | Words standing in for a noun | 저, 우리, 여기, 누구 |
| `Numeral` | 수사 | Numbers | 하나, 십일, 백 |
| `Counter` | 의존 명사 | Units used after a number | 명, 개, 시, 원 |
| `Verb` | 동사 | Actions and changes, including 하다 verbs | 먹다, 예약하다 |
| `Adjective` | 형용사 | States and qualities ending in 다 | 바쁘다, 있다, 재미있다 |
| `Determiner` | 관형사 | Words that only come before a noun | 이, 무슨, 어떤, 몇 |
| `Adverb` | 부사 | Words that modify verbs, adjectives, or sentences, including connectors | 빨리, 아주, 그래서 |
| `Particle` | 조사 | Endings attached to nouns | 부터, 까지, 보다 (than) |
| `Suffix` | 접사 | Word-building endings | 쯤 |
| `Interjection` | 감탄사 | Words that stand alone as a call or reply | 여보세요 |
| `Grammar` | 어미, 문법 표현 | Verb endings and sentence patterns, written with a leading `-` | -거나, -(으)ㄹ 수 있다 |
| `Phrase` | 표현 | Collocations, sentences, and forms that are not dictionary entries | 약을 먹다, 고맙습니다., 하루에 |

When it is not obvious:

- **English can mislead.** `좋아하다` (to like) is a Verb. `좋다` (to be good), `피곤하다`, and `미안하다` are Adjectives.
- **Verb or adjective?** If the present form before a noun is `-는` (먹는, 맞는), it is a Verb. If it is `-(으)ㄴ` (바쁜, 좋은), it is an Adjective. `있다`, `없다`, and words ending in them, such as `맛있다`, are exceptions: label them Adjective.
- **More than one dictionary entry?** Match the meaning and the example. `늦다` as "to be late" for something is a Verb.
- **Noun and adverb?** Time words such as `오늘`, `어제`, and `지금` are Nouns here.
- **Not every word ending in 다 is a verb.** `캐나다` and `바다` are Nouns.
- **Numbers** are always Numerals here, including `공` and `영` and the short forms `한` and `두`, even where the dictionary says noun or determiner.
- **Containers used for counting** (`병`, `잔`, `캔`) are Counters when the meaning is "counter for …".
- **Item with a space:** use Noun when it is made only of nouns (`비행기 표`), otherwise Phrase (`줄을 서다`, `입어 보다`).
- **Noun plus a particle, or a conjugated form** (`어디로`, `하루에`, `걸어서`): Phrase, unless the dictionary lists it as a word.

## Chinese decks

`chinese_vocabulary.csv` uses `Simplified,Traditional,Pinyin,Vietnamese,Category,Example,Part_of_Speech`, UTF-8 without a BOM and LF line endings. Use tone marks in Pinyin, keep Vietnamese accents, and leave `Traditional` empty when it matches Simplified. Choose `Part_of_Speech` from the same values, for the meaning given. A verb with its object, such as `睁眼`, is a Phrase.

## Example

Source note: `예약하다 – reserve`, from unit 5, Reservations.

```csv
Reservations,예약하다,to reserve,0,0,0,0,,,호텔을 예약했어요.,I reserved a hotel.,豫約하다,Verb
```

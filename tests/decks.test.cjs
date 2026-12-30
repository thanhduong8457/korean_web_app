// Checks every vocabulary CSV against VOCABULARY_RULES.md and lists all problems at once.
const { readFileSync, readdirSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { runInNewContext } = require('node:vm');

const root = resolve(__dirname, '..');
const load = name => readFileSync(join(root, 'assets', name), 'utf8');
const { readVocabulary, PARTS_OF_SPEECH } = runInNewContext(
  load('csv.js') + load('languages.js') + '\n({ readVocabulary, PARTS_OF_SPEECH })'
);

const HEADERS = {
  ko: 'Category,Korean,English,EnKo_Attempts,EnKo_Accuracy,KoEn_Attempts,KoEn_Accuracy,EnKo_Forgot,KoEn_Forgot,Example_Korean,Example_English,Hanja,Part_of_Speech'.split(','),
  zh: 'Simplified,Traditional,Pinyin,Vietnamese,Category,Example,Part_of_Speech'.split(',')
};

function checkRow({ word, pos }, language) {
  if (!pos) return 'Part_of_Speech is empty';
  if (!PARTS_OF_SPEECH.includes(pos)) return `unknown Part_of_Speech "${pos}"`;
  if (language !== 'ko') return '';
  const parts = word.split(' / ');
  if (['Verb', 'Adjective'].includes(pos) && !parts.every(part => /^\S+다$/.test(part))) return `a ${pos} must be one word in dictionary form (-다)`;
  if (parts.some(part => part.includes(' ')) && !word.startsWith('-') && !['Noun', 'Phrase'].includes(pos)) return `an item with a space must be a Noun or Phrase, not ${pos}`;
  if (word.startsWith('-') && !['Grammar', 'Particle', 'Suffix'].includes(pos)) return `an item starting with "-" cannot be a ${pos}`;
  return '';
}

function checkDeck(text) {
  const source = readVocabulary(text);
  const { language, columns } = source;
  const problems = [];
  const expected = HEADERS[language].filter(name => columns.includes(name));
  // Older decks may lack optional columns, but the order is fixed.
  if (columns.join() !== expected.join()) problems.push(`header has unknown or misplaced columns: ${columns}`);
  if (Boolean(source.bom) !== (language === 'ko')) problems.push(language === 'ko' ? 'missing UTF-8 BOM' : 'unexpected UTF-8 BOM');
  if (/\r\n/.test(text) && /[^\r]\n/.test(text)) problems.push('mixed line endings');
  if (source.skipped) problems.push(`${source.skipped} incomplete or malformed rows (check commas and field counts)`);
  if (source.duplicates) problems.push(`${source.duplicates} duplicate rows`);
  if (!columns.includes('Part_of_Speech')) return [...problems, 'header lacks Part_of_Speech'];
  for (const item of source.data) {
    const problem = checkRow(item, language);
    if (problem) problems.push(`${item.word} (${item.meaning}): ${problem}`);
  }
  return problems;
}

const documented = [...readFileSync(join(root, 'VOCABULARY_RULES.md'), 'utf8').split('## Part_of_Speech values')[1].matchAll(/^\| `([A-Z][a-z]+)` \| [^|]*[가-힣]/gm)].map(match => match[1]);
if (documented.join() !== PARTS_OF_SPEECH.join()) {
  console.error(`VOCABULARY_RULES.md and PARTS_OF_SPEECH list different values: ${documented}`);
  process.exitCode = 1;
}

const csvIn = folder => readdirSync(join(root, folder)).filter(name => name.endsWith('.csv')).map(name => join(folder, name));
const folders = readdirSync(root, { withFileTypes: true }).filter(entry => entry.isDirectory() && !entry.name.startsWith('.'));
for (const path of ['.', ...folders.map(entry => entry.name)].flatMap(csvIn)) {
  let problems;
  try { problems = checkDeck(readFileSync(join(root, path), 'utf8')); } catch (error) { problems = [error.message]; }
  for (const problem of problems) {
    console.error(`${path}: ${problem}`);
    process.exitCode = 1;
  }
}

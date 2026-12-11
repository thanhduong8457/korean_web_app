const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');

const { readVocabulary, saveVocabularyEntry, writeVocabulary } = runInNewContext(
  readFileSync(resolve(__dirname, '../assets/csv.js'), 'utf8') +
  '\n({ readVocabulary, saveVocabularyEntry, writeVocabulary })'
);

const korean = '\uFEFFCategory,Korean,English,EnKo_Attempts,Notes\r\nTravel,기차,train,3,"keep, this"\r\n';
const source = readVocabulary(korean);
assert.equal(writeVocabulary(source), korean);
saveVocabularyEntry(source, {
  word: '기차', meaning: 'train', cat: 'Travel', example: '기차를 타요.',
  exampleTranslation: 'I take the train, too.'
}, source.data[0]);
saveVocabularyEntry(source, { word: '버스', meaning: 'bus', cat: 'Transit' });
const exported = writeVocabulary(source);
assert.equal(exported,
  '\uFEFFCategory,Korean,English,EnKo_Attempts,Notes,Example_Korean,Example_English\r\n' +
  'Travel,기차,train,3,"keep, this",기차를 타요.,"I take the train, too."\r\n' +
  'Transit,버스,bus,0,,,\r\n');
assert.equal(readVocabulary(exported).data[0].exampleTranslation, 'I take the train, too.');

const chinese = readVocabulary('Chinese,Vietnamese,Example\n你好,xin chào,"你好，\n朋友！"\n"bad');
assert.equal(chinese.data[0].example, '你好，\n朋友！');
assert.throws(() => saveVocabularyEntry(chinese, { word: '你好', meaning: 'chào bạn' }), /already exists/);
saveVocabularyEntry(chinese, { word: '再见', meaning: 'tạm biệt', cat: 'General' });
const reimported = readVocabulary(writeVocabulary(chinese));
assert.equal(reimported.data.length, 2);
assert.equal(reimported.skipped, 1);

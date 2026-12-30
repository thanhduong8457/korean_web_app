const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');

const load = name => readFileSync(resolve(__dirname, '../assets', name), 'utf8');
const { isCorrectAnswer, wordNotes, createSession, recordResult, nextItem, sessionScore } = runInNewContext(
  load('languages.js') + load('session.js') +
  '\n({ isCorrectAnswer, wordNotes, createSession, recordResult, nextItem, sessionScore })'
);

// Korean ↔ English
const manners = { word: '예의', meaning: 'Etiquette / manners (polite behavior)', hanja: '禮儀' };
for (const answer of ['etiquette', ' MANNERS. ', 'manners (polite behavior)']) {
  assert.ok(isCorrectAnswer(manners, answer, 'ko', true), answer);
}
assert.ok(!isCorrectAnswer(manners, 'polite', 'ko', true));
assert.ok(!isCorrectAnswer(manners, '  ', 'ko', true));
assert.ok(isCorrectAnswer(manners, '예의'.normalize('NFD'), 'ko', false));

// Chinese ↔ Vietnamese
const study = { word: '学习', traditional: '學習', pinyin: 'xuéxí', meaning: 'Học, học tập' };
assert.ok(isCorrectAnswer(study, 'học tập', 'zh', true));
assert.ok(!isCorrectAnswer(study, 'hoc tap', 'zh', true));
assert.ok(isCorrectAnswer(study, '學習', 'zh', false));
assert.ok(!isCorrectAnswer(study, 'xuéxí', 'zh', false));
assert.equal(wordNotes(study, { withPinyin: false }).join(), 'Traditional: 學習');

// Written round: each word appears once.
const items = ['a', 'b', 'c'];
const written = createSession(items);
const seen = [];
while (written.current) {
  seen.push(written.current);
  recordResult(written, written.current !== 'b');
  nextItem(written);
}
assert.deepEqual(seen.sort(), items);
assert.equal(written.completed, 3);
assert.equal(sessionScore(written).correct, 2);
assert.equal(sessionScore(written).percent, 67);

// Flashcard round: a missed word returns until it is remembered, but still counts as missed.
const cards = createSession(items, { repeatMissed: true });
const first = cards.current;
recordResult(cards, false);
assert.equal(cards.completed, 0);
let turns = 1;
while (nextItem(cards)) { recordResult(cards, true); turns++; }
assert.equal(turns, 4);
assert.equal(cards.completed, 3);
assert.deepEqual([...cards.missed], [first]);

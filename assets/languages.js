// Everything that differs between languages: labels, speech, and answer matching.
// No DOM access here, so tests/practice.test.cjs can load this file directly.
// "askMeaning" is true when the learner sees the word and gives its meaning.
const LANGUAGES = {
  ko: {
    name: 'Korean', wordLang: 'ko', speechLang: 'ko-KR',
    meaningName: 'English', meaningLang: 'en',
    answerHelp: 'Capital letters, extra spaces and final punctuation don’t matter.',
    accepts: (item, answer, askMeaning) =>
      koreanVariants(askMeaning ? item.meaning : item.word, askMeaning).includes(normalizeKorean(answer, askMeaning))
  },
  zh: {
    name: 'Chinese', wordLang: 'zh-Hans', speechLang: 'zh-CN',
    meaningName: 'Vietnamese', meaningLang: 'vi',
    answerHelp: 'Vietnamese accents matter. Simplified and Traditional are both accepted.',
    accepts: (item, answer, askMeaning) =>
      chineseVariants(item, askMeaning).some(variant => normalizeChinese(variant, askMeaning) === normalizeChinese(answer, askMeaning))
  }
};

// The only values allowed in the Part_of_Speech column. VOCABULARY_RULES.md explains how to choose one.
const PARTS_OF_SPEECH = [
  'Noun', 'Pronoun', 'Numeral', 'Counter', 'Verb', 'Adjective', 'Determiner', 'Adverb',
  'Particle', 'Suffix', 'Interjection', 'Grammar', 'Phrase'
];

function isCorrectAnswer(item, answer, language, askMeaning) {
  return Boolean(answer.trim()) && LANGUAGES[language].accepts(item, answer, askMeaning);
}

function normalizeKorean(value, english) {
  const clean = value.normalize('NFC').trim().replace(/\s+/g, ' ').replace(/[.!?。！？]+$/u, '').trim();
  return english ? clean.toLowerCase() : clean;
}

function koreanVariants(value, english) {
  const parts = [value, ...value.split(/\s+\/\s+/)];
  // Parentheses provide optional explanations, e.g. "one (1)".
  if (english) parts.push(...parts.map(part => part.replace(/\([^)]*\)/g, '').trim()));
  return parts.map(part => normalizeKorean(part, english)).filter(Boolean);
}

function normalizeChinese(value, vietnamese) {
  const clean = value.normalize('NFC').trim().replace(/\s+/gu, ' ');
  return vietnamese ? clean.toLocaleLowerCase('vi') : clean;
}

function chineseVariants(item, vietnamese) {
  if (!vietnamese) return [item.word, item.traditional].filter(Boolean);
  return [item.meaning, ...item.meaning.split(/\s*[,;]\s*|\s+\/\s+/u)].filter(Boolean);
}

// Extra forms shown beside a word. Pinyin is left out of prompts because it is part of the answer.
function wordNotes(item, { withPinyin = true } = {}) {
  return [
    item.hanja && `Hanja: ${item.hanja}`,
    item.traditional && item.traditional !== item.word && `Traditional: ${item.traditional}`,
    withPinyin && item.pinyin && `Pinyin: ${item.pinyin}`
  ].filter(Boolean);
}

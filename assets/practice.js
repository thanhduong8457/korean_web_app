const $ = id => document.getElementById(id);
let fullData = [], deck = [], queue = [], current = null;
let checked = false, isFlipped = false, learnedCount = 0;
let answered = 0, correct = 0;
let vocabularyLanguage = null;
const isStudy = () => $('activity').value === 'study';
const isSourcePrompt = () => $('mode').value === 'ko-en' || $('mode').value === 'zh-vi';
const isChinese = () => vocabularyLanguage === 'zh';

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function refillQueue(previous) {
  queue = shuffle([...deck]);
  avoidRepeat(previous);
}

function avoidRepeat(previous) {
  if (queue.length > 1 && previous && queue[0].word === previous.word) {
    const different = queue.findIndex(item => item.word !== previous.word);
    if (different > 0) [queue[0], queue[different]] = [queue[different], queue[0]];
  }
}

function filterDeck(resetStats = false) {
  const previous = current;
  const filter = $('lessonFilter');
  deck = fullData.filter(item => filter.selectedIndex === 0 || item.cat === filter.value);
  learnedCount = 0;
  if (resetStats) { answered = 0; correct = 0; }
  refillQueue(previous);
  nextWord(false);
}

function nextWord(refill = true) {
  const previous = current;
  if (!queue.length && refill && !isStudy()) refillQueue(previous);
  avoidRepeat(previous);
  current = queue.shift() || null;
  checked = false;
  isFlipped = false;
  $('card').classList.remove('is-flipped');
  $('frontFace').inert = false;
  $('frontFace').setAttribute('aria-hidden', 'false');
  $('backFace').inert = true;
  $('backFace').setAttribute('aria-hidden', 'true');
  $('answerForm').hidden = isStudy();
  $('studyPanel').hidden = !isStudy();
  $('answer').value = '';
  updateAnswerButton();
  $('answer').disabled = !current;
  $('check').disabled = !current;
  $('next').hidden = true;
  $('feedback').textContent = '';
  $('feedback').className = 'feedback';
  showExample($('quizExample'));
  showExample($('cardExample'), current);
  $('hard').disabled = $('easy').disabled = !current;
  $('flip').disabled = !current;
  $('flip').textContent = 'Show answer';
  $('audio').disabled = !current || !('speechSynthesis' in window);
  $('audio').hidden = !isSourcePrompt() && !isStudy();
  $('copyCard').disabled = !current;
  $('copyCard').textContent = 'Copy';
  $('cardCopyStatus').textContent = '';
  $('cardCategory').textContent = current ? current.cat : 'Complete';
  $('frontWord').textContent = current ? (isSourcePrompt() ? current.word : current.meaning) : 'All cards remembered!';
  $('frontWord').lang = isSourcePrompt() ? (isChinese() ? 'zh-Hans' : 'ko') : (isChinese() ? 'vi' : 'en');
  const traditional = current?.traditional;
  const frontDetail = traditional && traditional !== current.word ? `Traditional: ${traditional}` : hanjaLabel(current);
  $('frontDetail').textContent = isSourcePrompt() ? frontDetail : '';
  $('frontDetail').lang = isChinese() ? 'zh-Hant' : 'ko';
  $('backMeaning').textContent = current ? (isChinese() ? isSourcePrompt() ? `Vietnamese: ${current.meaning}${current.pinyin ? `\nPinyin: ${current.pinyin}` : ''}` : chineseAnswer(current) : isSourcePrompt() ? current.meaning : current.word) : 'Restart the session or choose another category.';
  $('backMeaning').lang = isSourcePrompt() ? (isChinese() ? 'vi' : 'en') : (isChinese() ? 'zh' : 'ko');
  $('backHanja').textContent = hanjaLabel(current);
  $('backHanja').hidden = !$('backHanja').textContent;
  $('cardHint').hidden = Boolean(current) && !isStudy();
  $('cardHint').textContent = current ? 'Select Show answer to review the translation.' : 'Restart the session or choose another category.';
  $('answerLabel').textContent = isChinese() ? isSourcePrompt() ? 'Enter the Vietnamese meaning' : 'Enter the Chinese word' : isSourcePrompt() ? 'Type the English meaning' : 'Type the Korean word or phrase';
  $('answer').lang = isSourcePrompt() ? (isChinese() ? 'vi' : 'en') : (isChinese() ? 'zh' : 'ko');
  $('answerHelp').textContent = isChinese() ? 'Vietnamese ignores case and keeps accents. Either Chinese form is accepted. An empty answer counts as incorrect.' : 'Capitalization, extra spaces, and final punctuation are ignored. An empty answer counts as incorrect.';
  $('shortcuts').textContent = isStudy() ? 'Space: flip • 1: practice again • 2: remembered • R: listen' : 'Press Enter to check your answer, then Enter for the next word.';
  updateStats();
  if (current && !isStudy() && !$('vocabularyDialog').open) $('answer').focus();
}

function hanjaLabel(item) {
  return item?.hanja ? `Hanja: ${item.hanja}` : '';
}

function showExample(element, item) {
  element.replaceChildren();
  const hasExample = item && (item.example || item.exampleTranslation);
  element.hidden = !hasExample;
  if (!hasExample) return;
  const label = document.createElement('strong');
  label.textContent = 'Example';
  element.append(label);
  for (const [text, language] of [[item.example, isChinese() ? 'zh' : 'ko'], [item.exampleTranslation, 'en']]) {
    if (!text) continue;
    const line = document.createElement('p');
    line.textContent = text;
    line.lang = language;
    element.append(line);
  }
}

function normalize(value, english) {
  const clean = value.normalize('NFC').trim().replace(/\s+/g, ' ').replace(/[.!?。！？]+$/u, '').trim();
  return english ? clean.toLowerCase() : clean;
}

function answerVariants(value, english) {
  const parts = [value, ...value.split(/\s+\/\s+/)];
  // Parentheses provide optional explanations, e.g. "one (1)".
  if (english) parts.push(...parts.map(part => part.replace(/\([^)]*\)/g, '').trim()));
  return parts.map(part => normalize(part, english)).filter(Boolean);
}

function chineseAnswer(item) {
  return `Simplified: ${item.word}${item.traditional && item.traditional !== item.word ? `\nTraditional: ${item.traditional}` : ''}${item.pinyin ? `\nPinyin: ${item.pinyin}` : ''}`;
}

function normalizeChineseAnswer(value, vietnamese) {
  const clean = value.normalize('NFC').trim().replace(/\s+/gu, ' ');
  return vietnamese ? clean.toLocaleLowerCase('vi') : clean;
}

function chineseVariants(item, vietnamese) {
  if (!vietnamese) return [item.word, item.traditional].filter(Boolean);
  return [item.meaning, ...item.meaning.split(/\s*[,;]\s*|\s+\/\s+/u)].filter(Boolean);
}

function updateAnswerButton() {
  $('check').textContent = $('answer').value.trim() ? 'Check answer' : 'Show answer';
}

function checkAnswer(event) {
  event.preventDefault();
  if (!current || checked || isStudy()) return;
  const english = !isChinese() && isSourcePrompt();
  const expected = isSourcePrompt() ? current.meaning : current.word;
  const showAnswer = !$('answer').value.trim();
  const match = !showAnswer && (isChinese()
    ? chineseVariants(current, isSourcePrompt()).some(answer => normalizeChineseAnswer(answer, isSourcePrompt()) === normalizeChineseAnswer($('answer').value, isSourcePrompt()))
    : answerVariants(expected, english).includes(normalize($('answer').value, english)));
  checked = true;
  answered++;
  if (match) correct++;
  const revealed = isChinese() ? isSourcePrompt() ? `Correct answer: ${current.meaning}${current.pinyin ? `\nPinyin: ${current.pinyin}` : ''}` : chineseAnswer(current) : expected;
  $('feedback').textContent = isChinese()
    ? showAnswer ? revealed : `${match ? 'Correct!' : 'Incorrect.'}\n${revealed}`
    : showAnswer ? revealed : match ? `Correct! ${revealed}` : `Incorrect. Correct answer: ${revealed}`;
  if (!isSourcePrompt() && current.hanja) $('feedback').append(`\n${hanjaLabel(current)}`);
  $('feedback').className = showAnswer ? 'feedback' : `feedback ${match ? 'correct' : 'incorrect'}`;
  showExample($('quizExample'), current);
  $('answer').disabled = true;
  $('check').disabled = true;
  $('next').hidden = false;
  $('audio').hidden = false;
  updateStats();
  $('next').focus();
}

function updateStats() {
  $('answeredCount').textContent = answered;
  $('correctCount').textContent = correct;
  $('incorrectCount').textContent = answered - correct;
  const pct = answered ? Math.round(correct / answered * 100) : 0;
  $('accuracy').textContent = `${pct}%`;
  $('progressBar').style.width = `${pct}%`;
  $('accuracyBar').setAttribute('aria-valuenow', pct);
  $('cardCount').textContent = `${deck.length} words in selection`;
  $('studyProgress').textContent = `Remembered: ${learnedCount} / ${deck.length} · Remaining: ${queue.length + (current ? 1 : 0)}. Flashcard ratings do not affect practice scores.`;
}

function flipCard() {
  if (!current || !isStudy()) return;
  isFlipped = !isFlipped;
  $('card').classList.toggle('is-flipped', isFlipped);
  $('frontFace').inert = isFlipped;
  $('frontFace').setAttribute('aria-hidden', String(isFlipped));
  $('backFace').inert = !isFlipped;
  $('backFace').setAttribute('aria-hidden', String(!isFlipped));
  $('flip').textContent = isFlipped ? 'Show question' : 'Show answer';
}

function markCard(remembered) {
  if (!current || !isStudy()) return;
  if (remembered) learnedCount++;
  else queue.push(current);
  nextWord(false);
  $('flip').focus();
}

function speakCurrent() {
  if (!current || !('speechSynthesis' in window)) return;
  const utter = new SpeechSynthesisUtterance(current.word);
  utter.lang = isChinese() ? 'zh-CN' : 'ko-KR';
  utter.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

function installVocabulary({ data, language }) {
  fullData = data;
  vocabularyLanguage = language;
  $('mode').replaceChildren(...(language === 'zh'
    ? [new Option('Chinese → Vietnamese', 'zh-vi'), new Option('Vietnamese → Chinese', 'vi-zh')]
    : [new Option('Korean → English', 'ko-en'), new Option('English → Korean', 'en-ko')]));
  $('pageTitle').textContent = language === 'zh' ? 'Chinese Vocabulary Practice' : 'Korean Vocabulary Practice';
  document.title = $('pageTitle').textContent;
  const pronunciation = language === 'zh' ? 'Chinese' : 'Korean';
  $('audio').title = `Listen to ${pronunciation} pronunciation`;
  $('audio').setAttribute('aria-label', $('audio').title);
  updateCategories();
  for (const id of ['mode', 'lessonFilter', 'activity', 'reset']) $(id).disabled = false;
  filterDeck(true);
}

function updateCategories(selection) {
  const filter = $('lessonFilter');
  filter.replaceChildren(new Option('All categories'));
  [...new Set(fullData.map(item => item.cat))].sort().forEach(cat => filter.add(new Option(cat, cat)));
  const index = Array.from(filter.options).findIndex((option, index) => index > 0 && option.value === selection);
  filter.selectedIndex = Math.max(0, index);
}

$('answerForm').addEventListener('submit', checkAnswer);
$('answer').addEventListener('input', updateAnswerButton);
// Do not submit while Enter is being used to compose text with an IME.
$('answer').addEventListener('keydown', event => {
  if (event.key === 'Enter' && (event.isComposing || event.keyCode === 229)) event.preventDefault();
});
$('next').addEventListener('click', () => nextWord());
['mode', 'lessonFilter', 'activity'].forEach(id => $(id).addEventListener('change', () => filterDeck()));
$('reset').addEventListener('click', () => filterDeck(true));
$('flip').addEventListener('click', flipCard);
$('hard').addEventListener('click', () => markCard(false));
$('easy').addEventListener('click', () => markCard(true));
$('audio').addEventListener('click', speakCurrent);
$('copyCard').addEventListener('click', event => {
  copyWord($('frontWord').textContent, event.currentTarget, $('cardCopyStatus'));
});
$('card').addEventListener('click', event => { if (!event.target.closest('button')) flipCard(); });
window.addEventListener('keydown', event => {
  if (!isStudy() || $('vocabularyDialog').open || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
  if (event.code === 'Space' && event.target.tagName !== 'BUTTON') { event.preventDefault(); flipCard(); }
  else if (event.key === '1') markCard(false);
  else if (event.key === '2') markCard(true);
  else if (event.key.toLowerCase() === 'r') speakCurrent();
});
$('loadCsv').focus();

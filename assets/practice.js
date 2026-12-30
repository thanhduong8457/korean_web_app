// Practice and summary screens: written answers and flashcards.
let round = null; // { session, activity, askMeaning, language, checked, flipped }

function startRound(items, options) {
  if (!items.length) return;
  round = { ...options, session: createSession(items, { repeatMissed: options.activity === 'flashcards' }) };
  $('cardStage').classList.toggle('is-flashcard', round.activity === 'flashcards');
  $('answerForm').hidden = round.activity !== 'write';
  showScreen('practiceScreen');
  showCard();
}

function showCard() {
  const { session, askMeaning, activity } = round;
  const language = LANGUAGES[round.language];
  const item = session.current;
  if (!item) { showSummary(); return; }
  round.checked = false;

  $('cardCategory').textContent = [item.pos, item.cat].filter(Boolean).join(' · ');
  $('backLabel').textContent = ['Answer', item.pos].filter(Boolean).join(' · ');
  $('promptWord').textContent = askMeaning ? item.word : item.meaning;
  $('promptWord').lang = askMeaning ? language.wordLang : language.meaningLang;
  $('promptNotes').textContent = askMeaning ? wordNotes(item, { withPinyin: false }).join('\n') : '';
  $('copyPrompt').textContent = 'Copy';
  // Hearing the word would give the answer away when only its meaning is shown.
  $('listenPrompt').hidden = !canSpeak || !askMeaning;
  $('feedback').hidden = true;
  updateProgress();

  if (activity === 'flashcards') {
    fillAnswer('back', item);
    setFlipped(false, { animate: false });
    $('flip').focus();
  } else {
    setFlipped(false, { animate: false });
    $('answerLabel').textContent = `Type the ${askMeaning ? language.meaningName : language.name}`;
    $('answerHelp').textContent = language.answerHelp;
    $('answer').lang = askMeaning ? language.meaningLang : language.wordLang;
    $('answer').value = '';
    $('answer').readOnly = false;
    $('check').hidden = false;
    updateCheckLabel();
    $('answer').focus();
  }
}

// The answer appears on the flashcard back and in the written-answer feedback, with the same parts in both.
function fillAnswer(prefix, item) {
  const language = LANGUAGES[round.language];
  $(`${prefix}Answer`).textContent = round.askMeaning ? item.meaning : item.word;
  $(`${prefix}Answer`).lang = round.askMeaning ? language.meaningLang : language.wordLang;
  $(`${prefix}Notes`).textContent = wordNotes(item).join('\n');
  showExample($(`${prefix}Example`), item, round.language);
}

function updateProgress() {
  const { completed, total } = round.session;
  $('progressText').textContent = `${completed} / ${total}`;
  $('progress').max = total;
  $('progress').value = completed;
}

function updateCheckLabel() {
  $('check').textContent = $('answer').value.trim() ? 'Check' : 'Show answer';
}

function checkAnswer(event) {
  event.preventDefault();
  if (round.checked) return;
  const { session, language, askMeaning } = round;
  const answer = $('answer').value;
  const correct = isCorrectAnswer(session.current, answer, language, askMeaning);
  round.checked = true;
  recordResult(session, correct);
  updateProgress();

  $('answer').readOnly = true;
  $('check').hidden = true;
  $('feedback').className = `feedback ${correct ? 'is-correct' : 'is-incorrect'}`;
  $('feedbackTitle').textContent = correct ? 'Correct!' : answer.trim() ? 'Not quite. The answer is:' : 'The answer is:';
  fillAnswer('feedback', session.current);
  $('listenAnswer').hidden = !canSpeak;
  $('continue').textContent = session.queue.length ? 'Continue' : 'See results';
  $('feedback').hidden = false;
  announce(`${$('feedbackTitle').textContent} ${$('feedbackAnswer').textContent}`);
  $('continue').focus();
}

function setFlipped(flipped, { animate = true } = {}) {
  round.flipped = flipped;
  const card = $('card');
  // Skip the animation between cards, or the turning card would show the next answer.
  card.classList.toggle('no-animation', !animate);
  card.classList.toggle('is-flipped', flipped);
  if (!animate) {
    void card.offsetWidth;
    card.classList.remove('no-animation');
  }
  for (const [face, visible] of [['cardFront', !flipped], ['cardBack', flipped]]) {
    $(face).inert = !visible;
    $(face).setAttribute('aria-hidden', String(!visible));
  }
  const flashcards = round.activity === 'flashcards';
  $('flipPanel').hidden = !flashcards || flipped;
  $('ratePanel').hidden = !flashcards || !flipped;
}

function flipCard() {
  setFlipped(!round.flipped);
  if (round.flipped) {
    announce($('backAnswer').textContent);
    $('card').focus({ preventScroll: true });
  } else $('flip').focus();
}

function rateCard(remembered) {
  if (!round.flipped) return;
  recordResult(round.session, remembered);
  nextItem(round.session);
  showCard();
}

function showSummary() {
  const { session, language } = round;
  const { correct, percent } = sessionScore(session);
  const missed = [...session.missed];
  $('summaryTitle').textContent = missed.length ? 'Round complete' : 'Perfect round!';
  $('summaryScore').textContent = `${percent}%`;
  $('summaryText').textContent = `${correct} of ${session.total} words ${round.activity === 'flashcards' ? 'remembered' : 'correct'} on the first try.`;
  $('practiceMissed').hidden = !missed.length;
  $('practiceMissed').textContent = `Practice ${missed.length} missed ${missed.length === 1 ? 'word' : 'words'}`;
  $('missedSection').hidden = !missed.length;
  $('missedList').replaceChildren(...missed.map(item => el('li', {},
    el('strong', { textContent: item.word, lang: LANGUAGES[language].wordLang }),
    el('span', { textContent: item.meaning, lang: LANGUAGES[language].meaningLang }))));
  showScreen('summaryScreen');
}

function speakCurrent() {
  speak(round.session.current.word, round.language);
}

$('answerForm').addEventListener('submit', checkAnswer);
$('answer').addEventListener('input', updateCheckLabel);
// Do not submit while Enter is being used to compose text with an IME.
$('answer').addEventListener('keydown', event => {
  if (event.key === 'Enter' && (event.isComposing || event.keyCode === 229)) event.preventDefault();
});
$('continue').addEventListener('click', () => {
  nextItem(round.session);
  showCard();
});
$('flip').addEventListener('click', flipCard);
$('again').addEventListener('click', () => rateCard(false));
$('remembered').addEventListener('click', () => rateCard(true));
$('card').addEventListener('click', event => {
  if (round.activity === 'flashcards' && !event.target.closest('button')) flipCard();
});
$('copyPrompt').addEventListener('click', event => copyText($('promptWord').textContent, event.currentTarget));
for (const id of ['listenPrompt', 'listenBack', 'listenAnswer']) {
  $(id).hidden = !canSpeak;
  $(id).addEventListener('click', speakCurrent);
}
$('quitPractice').addEventListener('click', () => showDeck());
$('summaryBack').addEventListener('click', () => showDeck());
$('practiceMissed').addEventListener('click', () => startRound([...round.session.missed], round));
$('practiceAll').addEventListener('click', () => startPractice(round.activity));

window.addEventListener('keydown', event => {
  if ($('practiceScreen').hidden || round.activity !== 'flashcards') return;
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (event.code === 'Space' && event.target.tagName !== 'BUTTON') { event.preventDefault(); flipCard(); }
  else if (event.key === '1') rateCard(false);
  else if (event.key === '2') rateCard(true);
  else if (event.key.toLowerCase() === 'r' && (round.askMeaning || round.flipped)) speakCurrent();
});

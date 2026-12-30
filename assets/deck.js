// Deck screen: practice setup, the word list, and the word editor.
// source: the result of readVocabulary(). project: { url, etag } when edits save to disk, otherwise null.
let activeDeck = null; // { source, title, filename, project, hasEdits }
let editingEntry = null;

function openDeck(deck) {
  activeDeck = { ...deck, hasEdits: false };
  const { name, meaningName } = LANGUAGES[deck.source.language];
  $('askMeaningLabel').textContent = `${name} → ${meaningName}`;
  $('askWordLabel').textContent = `${meaningName} → ${name}`;
  $('wordSearch').value = '';
  $('editStatus').textContent = '';
  updateCategories();
  showDeck();
}

function showDeck() {
  renderDeck();
  showScreen('deckScreen');
}

function renderDeck() {
  const { source, title, filename, project, hasEdits } = activeDeck;
  $('deckTitle').textContent = title;
  $('deckStatus').textContent = [
    `${source.data.length} words from ${filename}.`,
    source.skipped && `Skipped ${source.skipped} incomplete or malformed rows.`,
    source.duplicates && `Skipped ${source.duplicates} duplicate rows.`,
    project ? 'Edits save to this file.' : 'Download the CSV to keep any edits.'
  ].filter(Boolean).join(' ');
  $('downloadCsv').classList.toggle('primary', hasEdits);
  renderWords();
}

function updateCategories(selected = '') {
  const categories = [...new Set(activeDeck.source.data.map(item => item.cat))].sort();
  $('category').replaceChildren(new Option('All categories', ''), ...categories.map(cat => new Option(cat, cat)));
  $('category').value = categories.includes(selected) ? selected : '';
}

function selectedWords() {
  const category = $('category').value;
  return activeDeck.source.data.filter(item => !category || item.cat === category);
}

function startPractice(activity) {
  startRound(selectedWords(), {
    activity, askMeaning: $('askMeaning').checked, language: activeDeck.source.language
  });
}

function renderWords() {
  const selected = selectedWords();
  const query = $('wordSearch').value.normalize('NFC').trim().toLowerCase();
  const words = selected.filter(item => !query ||
    [item.word, item.meaning, item.hanja, item.traditional, item.pinyin].some(text => text?.normalize('NFC').toLowerCase().includes(query)));
  $('roundSize').textContent = `${selected.length} ${selected.length === 1 ? 'word' : 'words'} in this round`;
  $('wordCount').textContent = `(${words.length})`;
  $('noWords').hidden = words.length > 0;
  $('wordList').replaceChildren(...words.map(wordRow));
}

function wordRow(item) {
  const { language } = activeDeck.source;
  const { wordLang, meaningLang } = LANGUAGES[language];
  const button = (label, action) => {
    const node = el('button', { type: 'button', className: 'quiet', textContent: label, ariaLabel: `${label} ${item.word}` });
    node.addEventListener('click', () => action(node));
    return node;
  };
  return el('li', {},
    el('div', { className: 'word-text' },
      el('p', { className: 'word-heading' },
        el('strong', { textContent: item.word, lang: wordLang }),
        el('span', { textContent: item.meaning, lang: meaningLang })),
      el('p', { className: 'muted', textContent: [item.cat, ...wordNotes(item)].join(' · ') }),
      ...exampleNodes(item, language)),
    el('div', { className: 'word-actions' },
      canSpeak ? button('Listen', () => speak(item.word, language)) : null,
      button('Copy', node => copyText(item.word, node)),
      button('Edit', () => openEditor(item))));
}

const FIELD_LABELS = { example: 'Example', exampleTranslation: 'Example translation', cat: 'Category' };

function openEditor(entry = null) {
  editingEntry = entry;
  $('entryTitle').textContent = entry ? 'Edit word' : 'Add word';
  $('entryError').textContent = '';
  $('entryFields').replaceChildren(...Object.entries(activeDeck.source.fields).map(([key, column]) => {
    const input = el(key.startsWith('example') ? 'textarea' : 'input', {
      name: key,
      required: key === 'word' || key === 'meaning',
      value: entry?.[key] || '',
      placeholder: key === 'cat' ? 'General' : ''
    });
    return el('label', { className: 'field' }, FIELD_LABELS[key] || column, input);
  }));
  $('entryDialog').showModal();
  $('entryForm').elements.namedItem('word').focus();
}

async function saveEntry(event) {
  event.preventDefault();
  if ($('entryForm').inert) return;
  const item = Object.fromEntries(Array.from(new FormData($('entryForm')), ([key, value]) => [key, value.trim()]));
  item.cat ||= 'General';
  $('entryError').textContent = '';
  $('entryForm').inert = true;
  try {
    if (!item.word || !item.meaning) throw new Error('Enter both the word and its meaning.');
    // Edit a copy, so a failed save leaves the open deck as it was.
    const updated = structuredClone(activeDeck.source);
    saveVocabularyEntry(updated, item, updated.data[activeDeck.source.data.indexOf(editingEntry)]);
    if (activeDeck.project) await saveProjectDeck(activeDeck.project, writeVocabulary(updated));
    else activeDeck.hasEdits = true;
    activeDeck.source = updated;
  } catch (error) {
    $('entryError').textContent = error.message;
    return;
  } finally {
    $('entryForm').inert = false;
  }
  updateCategories($('category').value);
  renderDeck();
  $('editStatus').textContent = activeDeck.project
    ? `Saved ${item.word} to ${activeDeck.filename}.`
    : `Saved ${item.word} for now. Download the CSV to keep it.`;
  $('entryDialog').close();
}

function downloadDeck() {
  const url = URL.createObjectURL(new Blob([writeVocabulary(activeDeck.source)], { type: 'text/csv;charset=utf-8' }));
  const name = activeDeck.filename.split('/').at(-1).replace(/\.csv$/i, '');
  const link = el('a', { href: url, download: `${name}-updated.csv` });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  activeDeck.hasEdits = false;
  renderDeck();
  $('editStatus').textContent = 'CSV download requested.';
}

$('category').addEventListener('change', renderWords);
$('wordSearch').addEventListener('input', renderWords);
$('startFlashcards').addEventListener('click', () => startPractice('flashcards'));
$('startWrite').addEventListener('click', () => startPractice('write'));
$('addWord').addEventListener('click', () => openEditor());
$('downloadCsv').addEventListener('click', downloadDeck);
$('entryForm').addEventListener('submit', saveEntry);
$('cancelEdit').addEventListener('click', () => $('entryDialog').close());
$('entryDialog').addEventListener('cancel', event => {
  if ($('entryForm').inert) event.preventDefault();
});
window.addEventListener('beforeunload', event => {
  if (!activeDeck?.hasEdits) return;
  event.preventDefault();
  event.returnValue = true;
});

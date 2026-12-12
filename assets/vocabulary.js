let source = null;
let loadedFilename = '';
let loadRequest = 0;
let hasEdits = false;
let editingEntry = null;
let projectFile = null;
let saving = false;

const themeSelect = $('theme');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const themeKey = 'language-practice-theme';

function applyTheme() {
  document.documentElement.dataset.theme = themeSelect.value === 'system'
    ? systemTheme.matches ? 'dark' : 'light'
    : themeSelect.value;
}

try {
  const saved = localStorage.getItem(themeKey);
  if (saved === 'light' || saved === 'dark') themeSelect.value = saved;
} catch {
  // Some browsers block storage when the page is opened from a local file.
}
applyTheme();
systemTheme.addEventListener('change', applyTheme);
themeSelect.addEventListener('change', () => {
  applyTheme();
  try { localStorage.setItem(themeKey, themeSelect.value); } catch {}
});

function showLoadStatus() {
  const { data, language, skipped, duplicates } = source;
  const saveStatus = projectFile ? ' Changes save to this file.' : hasEdits ? ' Download the updated CSV to keep your edits.' : '';
  $('loadStatus').textContent = `Loaded ${data.length} ${language === 'zh' ? 'Chinese' : 'Korean'} vocabulary items from ${loadedFilename}.${skipped ? ` Skipped ${skipped} incomplete or malformed rows.` : ''}${duplicates ? ` Skipped ${duplicates} duplicate rows.` : ''}${saveStatus}`;
}

function beginEdit(entry = null) {
  editingEntry = entry;
  $('entryTitle').textContent = entry ? 'Edit word' : 'Add word';
  $('entryError').textContent = '';
  $('entryFields').replaceChildren();
  for (const [key, column] of Object.entries(source.fields)) {
    const label = document.createElement('label');
    const input = document.createElement(key.startsWith('example') ? 'textarea' : 'input');
    label.textContent = { example: 'Example', exampleTranslation: 'Example translation', cat: 'Category' }[key] || column;
    input.name = key;
    input.required = key === 'word' || key === 'meaning';
    input.value = entry?.[key] || '';
    if (key === 'cat') input.placeholder = 'General';
    if (input.tagName === 'TEXTAREA') input.rows = 2;
    label.append(input);
    $('entryFields').append(label);
  }
  $('entryForm').hidden = false;
  $('entryForm').elements.namedItem('word').focus();
}

async function copyWord(word, button, status = $('copyStatus')) {
  try {
    if (location.protocol === 'file:' || !navigator.clipboard) {
      const selection = document.createElement('textarea');
      selection.value = word;
      selection.readOnly = true;
      selection.className = 'copy-selection';
      (button.closest('dialog') ?? document.body).append(selection);
      try {
        selection.select();
        if (!document.execCommand('copy')) throw new Error('Copy unavailable');
      } finally {
        selection.remove();
        button.focus({ preventScroll: true });
      }
    } else {
      await navigator.clipboard.writeText(word);
    }
    button.textContent = 'Copied';
    status.textContent = `Copied ${word}.`;
    setTimeout(() => { if (button.textContent === 'Copied') button.textContent = 'Copy'; }, 1800);
  } catch {
    button.textContent = 'Retry copy';
    status.textContent = 'Could not copy the word.';
  }
}

function renderVocabulary() {
  const wordList = $('wordList');
  const language = source.language === 'zh' ? 'zh-Hans' : 'ko';
  $('vocabularySummary').textContent = `${source.data.length} words · ${loadedFilename}`;
  wordList.replaceChildren();
  for (const entry of source.data) {
    const row = document.createElement('li');
    const details = document.createElement('div');
    const word = document.createElement('h3');
    word.className = 'list-word';
    word.textContent = entry.word;
    word.lang = language;
    const meaning = document.createElement('p');
    meaning.textContent = entry.meaning;
    meaning.lang = language === 'ko' ? 'en' : 'vi';
    const metadata = document.createElement('p');
    metadata.className = 'status';
    metadata.textContent = [entry.cat, hanjaLabel(entry), entry.traditional, entry.pinyin].filter(Boolean).join(' · ');
    const example = document.createElement('div');
    example.className = 'example';
    showExample(example, entry);
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.textContent = 'Edit';
    edit.setAttribute('aria-label', `Edit ${entry.word}`);
    edit.addEventListener('click', () => beginEdit(entry));
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = 'Copy';
    copy.setAttribute('aria-label', `Copy ${entry.word}`);
    copy.addEventListener('click', () => copyWord(entry.word, copy));
    const actions = document.createElement('div');
    actions.className = 'word-actions';
    actions.append(copy, edit);
    details.append(word, meaning, metadata, example);
    row.append(details, actions);
    wordList.append(row);
  }
}

$('showVocabulary').addEventListener('click', () => {
  renderVocabulary();
  $('vocabularyDialog').showModal();
});
$('closeVocabulary').addEventListener('click', () => $('vocabularyDialog').close());
$('vocabularyDialog').addEventListener('cancel', event => {
  if (saving) event.preventDefault();
});
$('addWord').addEventListener('click', () => beginEdit());
$('cancelEdit').addEventListener('click', () => {
  $('entryForm').hidden = true;
  $('addWord').focus();
});

$('entryForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (saving) return;
  const item = Object.fromEntries(Array.from(new FormData(event.currentTarget), ([key, value]) => [key, value.trim()]));
  item.cat ||= 'General';
  try {
    if (!item.word || !item.meaning) throw new Error('Enter both the word and its meaning.');
    if (projectFile) {
      const updated = structuredClone(source);
      saveVocabularyEntry(updated, item, updated.data[source.data.indexOf(editingEntry)]);
      await saveProjectFile(updated);
      source = updated;
      fullData = updated.data;
    } else {
      saveVocabularyEntry(source, item, editingEntry);
      hasEdits = true;
    }
  } catch (error) {
    $('entryError').textContent = error.message;
    return;
  }
  const filter = $('lessonFilter');
  updateCategories(filter.selectedIndex > 0 ? filter.value : undefined);
  filterDeck();
  renderVocabulary();
  showLoadStatus();
  $('editStatus').textContent = projectFile
    ? `Saved ${item.word} to ${loadedFilename}.`
    : `Saved ${item.word} to this session. Download the updated CSV to keep your edits.`;
  $('entryForm').hidden = true;
  $('addWord').focus();
});

async function saveProjectFile(updated) {
  saving = true;
  $('entryError').textContent = '';
  $('editStatus').textContent = `Saving to ${loadedFilename}…`;
  $('entryForm').inert = $('wordList').inert = true;
  for (const id of ['closeVocabulary', 'addWord', 'downloadCsv']) $(id).disabled = true;
  try {
    const response = await fetch(projectFile.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv', 'If-Match': projectFile.etag },
      body: writeVocabulary(updated)
    });
    if (response.status === 412) throw new Error('This CSV changed on disk. Reopen the project CSV before saving again.');
    if (!response.ok) throw new Error(`Could not save the CSV (HTTP ${response.status}).`);
    projectFile.etag = response.headers.get('ETag');
  } catch (error) {
    $('editStatus').textContent = '';
    throw error;
  } finally {
    saving = false;
    $('entryForm').inert = $('wordList').inert = false;
    for (const id of ['closeVocabulary', 'addWord', 'downloadCsv']) $(id).disabled = false;
  }
}

$('downloadCsv').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([writeVocabulary(source)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${loadedFilename.replace(/\.csv$/i, '')}-updated.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  hasEdits = false;
  showLoadStatus();
  $('editStatus').textContent = 'CSV download requested.';
});

$('loadCsv').addEventListener('click', () => $('csvFile').click());
$('csvFile').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  await loadVocabulary(file.name, async () => ({ bytes: await file.arrayBuffer() }));
});

async function loadVocabulary(filename, read) {
  const request = ++loadRequest;
  $('loadStatus').textContent = `Loading ${filename}…`;
  $('showVocabulary').disabled = true;
  try {
    const { bytes, linkedFile = null } = await read();
    if (request !== loadRequest) return;
    const newSource = readVocabulary(new TextDecoder('utf-8', { ignoreBOM: true, fatal: true }).decode(bytes));
    if (hasEdits && !window.confirm('Load a new CSV and discard the edits you have not downloaded?')) {
      showLoadStatus();
      return;
    }
    source = newSource;
    projectFile = linkedFile;
    loadedFilename = filename;
    hasEdits = false;
    if ($('vocabularyDialog').open) $('vocabularyDialog').close();
    $('entryForm').hidden = true;
    $('editStatus').textContent = '';
    $('filePanel').hidden = true;
    showLoadStatus();
    installVocabulary(source);
  } catch (error) {
    if (request !== loadRequest) return;
    $('loadStatus').textContent = `Could not read ${filename}: ${error.message}${loadedFilename ? ` Still using ${loadedFilename}.` : ''}`;
  } finally {
    if (request === loadRequest) $('showVocabulary').disabled = !source;
  }
}

$('projectCsv').addEventListener('change', async event => {
  const filename = event.target.value;
  event.target.value = '';
  if (!filename) return;
  await loadVocabulary(filename, async () => {
    const url = `/api/vocabulary/${encodeURIComponent(filename)}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`The project server returned HTTP ${response.status}.`);
    return { bytes: await response.arrayBuffer(), linkedFile: { url, etag: response.headers.get('ETag') } };
  });
});

async function showProjectFiles() {
  if (location.hostname !== '127.0.0.1') return;
  try {
    const response = await fetch('/api/vocabulary');
    if (!response.ok) return;
    const files = await response.json();
    if (!files.length) return;
    for (const filename of files) $('projectCsv').add(new Option(filename, filename));
    $('projectPanel').hidden = false;
  } catch {
    // A regular static server still supports file-picker imports and downloads.
  }
}
showProjectFiles();

window.addEventListener('beforeunload', event => {
  if (!hasEdits) return;
  event.preventDefault();
  event.returnValue = true;
});

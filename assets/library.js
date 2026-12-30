// Home screen: the deck library, file imports, and requests to serve.py. Loads last and starts the app.
const DECK_API = '/api/vocabulary';
let openRequest = 0;

// "active_korean2/active_korean2_unit6_etiquette.csv" → { group: "Active Korean 2", title: "Unit 6: Etiquette", number: 6 }
function describeDeck(path) {
  const tidy = text => {
    const words = text.replace(/_+/g, ' ').replace(/([a-z])(\d)/gi, '$1 $2').trim();
    return words.charAt(0).toUpperCase() + words.slice(1);
  };
  const parts = path.split('/');
  const folder = parts.length > 1 ? parts[0] : '';
  let name = parts.at(-1).replace(/\.csv$/i, '');
  if (folder && name.startsWith(`${folder}_`)) name = name.slice(folder.length + 1);
  const unit = name.match(/^(unit|lesson)_?0*(\d[\d-]*)_?(.*)$/i);
  const topic = unit && unit[3].toLowerCase() !== 'vocabulary' ? tidy(unit[3]) : '';
  return {
    group: folder ? tidy(folder).replace(/ [a-z]/g, letter => letter.toUpperCase()) : 'Other decks',
    title: unit ? `${tidy(unit[1])} ${unit[2]}${topic && `: ${topic}`}` : tidy(name),
    number: unit ? parseInt(unit[2], 10) : Infinity
  };
}

function decodeVocabulary(bytes) {
  return readVocabulary(new TextDecoder('utf-8', { ignoreBOM: true, fatal: true }).decode(bytes));
}

async function fetchProjectDeck(path) {
  const url = `${DECK_API}/${path.split('/').map(encodeURIComponent).join('/')}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`The project server returned HTTP ${response.status}.`);
  return {
    source: decodeVocabulary(await response.arrayBuffer()),
    title: describeDeck(path).title,
    filename: path,
    project: { url, etag: response.headers.get('ETag') }
  };
}

async function saveProjectDeck(project, csv) {
  const response = await fetch(project.url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/csv', 'If-Match': project.etag },
    body: csv
  });
  if (response.status === 412) throw new Error('This CSV changed on disk. Reopen the deck before saving again.');
  if (!response.ok) throw new Error(`Could not save the CSV (HTTP ${response.status}).`);
  project.etag = response.headers.get('ETag');
}

// A file that cannot be read leaves the library open with an explanation.
async function loadDeck(filename, read) {
  const request = ++openRequest;
  $('loadStatus').textContent = `Opening ${filename}…`;
  try {
    const deck = await read();
    if (request !== openRequest) return;
    $('loadStatus').textContent = '';
    openDeck(deck);
  } catch (error) {
    if (request === openRequest) $('loadStatus').textContent = `Could not read ${filename}: ${error.message}`;
  }
}

async function deckCard(path) {
  const { title } = describeDeck(path);
  let detail, readable = true;
  try {
    const { source } = await fetchProjectDeck(path);
    detail = `${source.data.length} words · ${LANGUAGES[source.language].name}`;
  } catch (error) {
    detail = error.message;
    readable = false;
  }
  const card = el('button', { type: 'button', className: 'deck-card', disabled: !readable },
    el('strong', { textContent: title }), el('span', { className: 'muted', textContent: detail }));
  card.addEventListener('click', () => loadDeck(path, () => fetchProjectDeck(path)));
  return el('li', {}, card);
}

async function renderLibrary() {
  // serve.py accepts requests only on this host. Elsewhere the file picker is the way in.
  if (location.hostname !== '127.0.0.1') return;
  try {
    const response = await fetch(DECK_API);
    if (!response.ok) return;
    const groups = new Map();
    for (const path of await response.json()) {
      const info = describeDeck(path);
      if (!groups.has(info.group)) groups.set(info.group, []);
      groups.get(info.group).push({ path, ...info });
    }
    const sections = await Promise.all([...groups].map(async ([group, decks]) => {
      decks.sort((a, b) => a.number - b.number || a.title.localeCompare(b.title));
      return el('section', {},
        el('h2', { textContent: group }),
        el('ul', { className: 'deck-grid' }, ...await Promise.all(decks.map(deck => deckCard(deck.path)))));
    }));
    // Folders first, then loose files.
    sections.sort((a, b) => (a.firstChild.textContent === 'Other decks') - (b.firstChild.textContent === 'Other decks'));
    $('library').replaceChildren(...sections);
    $('homeIntro').textContent = groups.size ? 'Choose a deck to start.' : 'Open a vocabulary CSV to start.';
  } catch {
    // A regular static server still supports file imports and downloads.
  }
}

function goHome() {
  if (activeDeck?.hasEdits && !window.confirm('Leave this deck and discard the edits you have not downloaded?')) return;
  activeDeck = null;
  openRequest++;
  $('loadStatus').textContent = '';
  showScreen('homeScreen');
  renderLibrary();
}

$('openCsv').addEventListener('click', () => $('csvFile').click());
$('csvFile').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  await loadDeck(file.name, async () => ({
    source: decodeVocabulary(await file.arrayBuffer()),
    title: describeDeck(file.name).title,
    filename: file.name,
    project: null
  }));
});
$('brand').addEventListener('click', goHome);
$('backToLibrary').addEventListener('click', goHome);

renderLibrary();

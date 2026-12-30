// Keep original records for export, including columns and rows the app does not use.
function parseCSV(text) {
  const rows = [];
  let start = 0, row = [], field = '', quoted = false, closed = false, invalid = false;
  const finishField = () => {
    row.push(field);
    field = '';
    closed = false;
  };
  const finishRow = end => {
    finishField();
    rows.push({ cells: row, raw: text.slice(start, end), invalid: invalid || quoted, unterminated: quoted });
    row = [];
    invalid = false;
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') { quoted = false; closed = true; }
      else field += ch;
    } else if (ch === ',') finishField();
    else if (ch === '\n' || ch === '\r') {
      finishRow(i);
      if (ch === '\r' && text[i + 1] === '\n') i++;
      start = i + 1;
    } else if (ch === '"' && !field.trim() && !closed) { field = ''; quoted = true; }
    else if (closed) {
      if (ch.trim()) invalid = true;
    } else {
      if (ch === '"') invalid = true;
      field += ch;
    }
  }
  if (start < text.length) finishRow(text.length);
  return rows;
}

function readVocabulary(text) {
  const bom = text.startsWith('\uFEFF') ? '\uFEFF' : '';
  const records = parseCSV(text.slice(bom.length));
  const header = records.find(record => record.cells.some(cell => cell.trim()) || record.invalid);
  if (!header || header.invalid) throw new Error('The CSV header is missing or malformed.');
  const columns = header.cells.slice();
  const names = columns.map(name => name.trim().toLowerCase());
  const chineseWord = names.includes('simplified') ? 'Simplified' : 'Chinese';
  const language = names.includes(chineseWord.toLowerCase()) && names.includes('vietnamese') ? 'zh' : 'ko';
  const fields = language === 'zh'
    ? { word: chineseWord, meaning: 'Vietnamese', pos: 'Part_of_Speech', cat: 'Category', traditional: 'Traditional', pinyin: 'Pinyin', example: 'Example' }
    : { word: 'Korean', meaning: 'English', pos: 'Part_of_Speech', hanja: 'Hanja', cat: 'Category', example: names.includes('example_korean') || !names.includes('example') ? 'Example_Korean' : 'Example', exampleTranslation: 'Example_English' };
  const indexes = Object.fromEntries(Object.entries(fields).map(([key, name]) => [key, names.indexOf(name.toLowerCase())]));
  if (indexes.word < 0 || indexes.meaning < 0) {
    throw new Error('The CSV needs Korean and English columns, or Simplified (or Chinese) and Vietnamese columns.');
  }
  const data = [], seen = new Set();
  let skipped = 0, duplicates = 0;
  for (const record of records.slice(records.indexOf(header) + 1)) {
    if (!record.invalid && record.cells.every(cell => !cell.trim())) continue;
    const item = Object.fromEntries(Object.entries(indexes).map(([key, index]) => [key, record.cells[index]?.trim() || '']));
    if (record.invalid || record.cells.length !== columns.length || !item.word || !item.meaning) { skipped++; continue; }
    item.cat ||= 'General';
    const key = vocabularyKey(item, language);
    if (seen.has(key)) { duplicates++; continue; }
    seen.add(key);
    data.push({ ...item, record });
  }
  if (!data.length) throw new Error('No usable vocabulary rows were found.');
  return {
    data, language, skipped, duplicates, fields, indexes, records, header, columns, bom,
    lineEnding: text.match(/\r\n|\n|\r/)?.[0] || '\r\n',
    finalNewline: /[\r\n]$/.test(text)
  };
}

function vocabularyKey(item, language) {
  return language === 'zh' ? item.word.normalize('NFC') : JSON.stringify([item.cat, item.word, item.meaning]);
}

function saveVocabularyEntry(source, item, existing) {
  const key = vocabularyKey(item, source.language);
  if (source.data.some(entry => entry !== existing && vocabularyKey(entry, source.language) === key)) {
    throw new Error('This entry already exists in the vocabulary.');
  }
  const record = existing?.record || { cells: source.columns.map(name =>
    /^(enko|koen)_(attempts|accuracy)$/i.test(name.trim()) ? '0' : '') };
  for (const [field, value] of Object.entries(item)) {
    const previous = existing?.[field] || '';
    if (existing && previous === value) continue;
    if (source.indexes[field] < 0 && (!value || (field === 'cat' && value === 'General'))) continue;
    if (source.indexes[field] < 0) {
      source.indexes[field] = source.columns.length;
      source.columns.push(source.fields[field]);
    }
    record.cells[source.indexes[field]] = value;
  }
  record.edited = true;
  if (existing) Object.assign(existing, item);
  else {
    const last = source.records.at(-1);
    const index = source.records.length - Number(last.unterminated);
    source.records.splice(index, 0, record);
    source.data.push({ ...item, record });
  }
}

function writeVocabulary(source) {
  const serialize = cells => source.columns.map((_, index) => {
    const value = cells[index] ?? '';
    return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  }).join(',');
  const originalWidth = source.header.cells.length;
  const extraColumns = source.columns.length - originalWidth;
  const rows = source.records.map(record => {
    if (record === source.header && extraColumns) return serialize(source.columns);
    if (record.edited) return serialize(record.cells);
    if (extraColumns && !record.invalid && record.cells.length === originalWidth && record.cells.some(cell => cell.trim())) {
      return record.raw + ','.repeat(extraColumns);
    }
    return record.raw;
  });
  return source.bom + rows.join(source.lineEnding) + (source.finalNewline ? source.lineEnding : '');
}

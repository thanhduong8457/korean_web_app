// Helpers shared by every screen: element creation, navigation, theme, copy, and speech.
const $ = id => document.getElementById(id);

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(child => child != null));
  return node;
}

const SCREENS = ['homeScreen', 'deckScreen', 'practiceScreen', 'summaryScreen'];

function showScreen(id) {
  for (const screen of SCREENS) $(screen).hidden = screen !== id;
  $('appBar').hidden = id === 'practiceScreen';
  window.scrollTo(0, 0);
  $(id).querySelector('h1')?.focus();
}

function announce(message) {
  $('announcer').textContent = message;
}

function exampleNodes(item, language) {
  return [[item.example, LANGUAGES[language].wordLang], [item.exampleTranslation, 'en']]
    .filter(([text]) => text)
    .map(([text, lang]) => el('p', { textContent: text, lang }));
}

function showExample(element, item, language) {
  element.replaceChildren(...exampleNodes(item, language));
  element.hidden = !element.childElementCount;
}

const canSpeak = 'speechSynthesis' in window;

function speak(word, language) {
  if (!canSpeak) return;
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = LANGUAGES[language].speechLang;
  utterance.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

async function copyText(text, button) {
  try {
    // The clipboard API is unreliable when the page is opened from a local file.
    if (location.protocol === 'file:' || !navigator.clipboard) {
      const selection = el('textarea', { value: text, readOnly: true, className: 'visually-hidden' });
      document.body.append(selection);
      try {
        selection.select();
        if (!document.execCommand('copy')) throw new Error('Copy unavailable');
      } finally {
        selection.remove();
        button.focus({ preventScroll: true });
      }
    } else {
      await navigator.clipboard.writeText(text);
    }
    button.textContent = 'Copied';
    announce(`Copied ${text}.`);
    setTimeout(() => { if (button.textContent === 'Copied') button.textContent = 'Copy'; }, 1800);
  } catch {
    button.textContent = 'Retry copy';
    announce('Could not copy the word.');
  }
}

const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const THEME_KEY = 'language-practice-theme';

function applyTheme() {
  const choice = $('theme').value;
  document.documentElement.dataset.theme = choice === 'system' ? (systemTheme.matches ? 'dark' : 'light') : choice;
}

try {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') $('theme').value = saved;
} catch {
  // Some browsers block storage when the page is opened from a local file.
}
applyTheme();
systemTheme.addEventListener('change', applyTheme);
$('theme').addEventListener('change', () => {
  applyTheme();
  try { localStorage.setItem(THEME_KEY, $('theme').value); } catch {}
});

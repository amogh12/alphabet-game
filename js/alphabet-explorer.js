// Alphabet Sounds — pick any letter, try saying its sound, then tap to hear it.
// Screen 1: grid of all 26 letters (capitals by default, abc toggle for lowercase).
// Screen 2: the chosen letter as a big + small pair ("A a"), silent at first so she can try the sound herself.
//           "Hear it" plays the phonics sound and reveals a picture word;
//           "I said it!" celebrates her try. Letters she has practised get a ⭐ on the grid.

const TILE_COLORS = ['#FF6B6B','#FF8C42','#5CB85C','#2E86C1','#8E44AD','#E91E8C','#F39C12'];
const DONE_KEY = 'alphabetSoundsDone';

let currentIndex = 0;
let upperCase = true;     // grid shows capitals (the ones she knows); the letter card shows both
let doneLetters = new Set();

try { doneLetters = new Set(JSON.parse(localStorage.getItem(DONE_KEY) || '[]')); } catch (e) {}

function saveDone() {
  try { localStorage.setItem(DONE_KEY, JSON.stringify([...doneLetters])); } catch (e) {}
}

function sayPhoneme(letter) {
  if (!soundEnabled) return;
  const a = new Audio(`audio/phonics/${letter.toLowerCase()}.mp3`);
  a.onerror = () => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(letter);
    u.rate = 0.6; u.pitch = 1.2; u.volume = 1;
    window.speechSynthesis.speak(u);
  };
  a.play().catch(() => {});
}

function darken(hex) {
  const n = parseInt(hex.replace('#',''), 16);
  const r = Math.max(0, (n >> 16) - 55);
  const g = Math.max(0, ((n >> 8) & 0xff) - 55);
  const b = Math.max(0, (n & 0xff) - 55);
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

function showLetter(l) { return upperCase ? l.toUpperCase() : l.toLowerCase(); }

// ── Screen 1: picker ──────────────────────────────────────────────────────────

function buildGrid() {
  const grid = document.getElementById('letter-grid');
  grid.innerHTML = '';
  ITEMS.forEach((item, i) => {
    const color = TILE_COLORS[i % TILE_COLORS.length];
    const btn = document.createElement('button');
    btn.className = 'letter-pick' + (doneLetters.has(item.letter) ? ' done' : '');
    btn.textContent = showLetter(item.letter);
    btn.style.background = color;
    btn.style.boxShadow = `0 6px 0 ${darken(color)}`;
    btn.style.animationDelay = (i * 0.02) + 's';
    btn.setAttribute('aria-label', `Letter ${item.letter}`);
    btn.addEventListener('click', () => openLetter(i));
    grid.appendChild(btn);
  });
  document.getElementById('case-toggle').textContent = upperCase ? 'abc' : 'ABC';
}

function showPicker() {
  document.getElementById('letter-screen').hidden = true;
  document.getElementById('picker-screen').hidden = false;
  document.getElementById('explorer-subtitle').textContent = 'Pick a letter!';
  buildGrid();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Screen 2: one letter ──────────────────────────────────────────────────────

function openLetter(index) {
  currentIndex = index;
  const item = ITEMS[index];
  const color = TILE_COLORS[index % TILE_COLORS.length];

  document.getElementById('picker-screen').hidden = true;
  document.getElementById('letter-screen').hidden = false;
  document.getElementById('explorer-subtitle').textContent = 'Try it first, then listen!';

  const card = document.getElementById('explorer-card');
  card.style.background = color;
  card.style.boxShadow = `0 10px 0 ${darken(color)}`;
  // big + small together: "A a"
  document.getElementById('explorer-letter').innerHTML =
    `<span>${item.letter.toUpperCase()}</span><span>${item.letter.toLowerCase()}</span>`;
  card.classList.remove('card-bounce'); void card.offsetWidth; card.classList.add('card-bounce');

  document.getElementById('explorer-prompt').textContent = 'Can you say its sound? 🗣️';

  // picture word stays hidden until she hears the sound
  const ex = document.getElementById('explorer-example');
  ex.classList.add('hidden-example');
  ex.classList.remove('reveal');
  document.getElementById('explorer-emoji').textContent = item.emoji;
  const w = item.word.toLowerCase();
  document.getElementById('explorer-word').innerHTML = `<b>${w[0]}</b>${w.slice(1)}`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  // no sound here on purpose — she tries first
}

function hearIt() {
  const item = ITEMS[currentIndex];
  sayPhoneme(item.letter);
  const card = document.getElementById('explorer-card');
  card.classList.remove('card-bounce'); void card.offsetWidth; card.classList.add('card-bounce');
  document.getElementById('explorer-prompt').textContent = 'Now you say it! 🗣️';

  const ex = document.getElementById('explorer-example');
  if (ex.classList.contains('hidden-example')) {
    ex.classList.remove('hidden-example');
    void ex.offsetWidth;
    ex.classList.add('reveal');
  }
  markDone(item.letter);
}

function saidIt() {
  const item = ITEMS[currentIndex];
  playSound('correct');
  spawnConfetti();
  const p = PRAISE[Math.floor(Math.random() * PRAISE.length)];
  document.getElementById('explorer-prompt').textContent = `${p[0]} ${p[1]}`;
  markDone(item.letter);
}

function markDone(letter) {
  if (doneLetters.has(letter)) return;
  doneLetters.add(letter);
  saveDone();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('case-toggle').addEventListener('click', () => {
    upperCase = !upperCase;
    buildGrid();
  });
  document.getElementById('explorer-card').addEventListener('click', hearIt);
  document.getElementById('hear-btn').addEventListener('click', hearIt);
  document.getElementById('said-btn').addEventListener('click', saidIt);
  document.getElementById('pick-btn').addEventListener('click', showPicker);
  document.getElementById('explorer-emoji').addEventListener('click', () => {
    sayWord(ITEMS[currentIndex].word.toLowerCase());
  });
  showPicker();
});

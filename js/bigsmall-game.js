// Big & Small — match uppercase letters to their lowercase partners.
// Every round: see the BIG letter she already knows → find its small (lowercase) letter.
// Answers are always lowercase — the goal is learning lowercase, not practising uppercase.
// Later rounds mix in look-alike letters (b/d/p/q, n/m/u, i/l/j…) so she learns to tell them apart.

const ROUNDS = 8;

// Letters whose lowercase looks different from uppercase — the ones that need practice.
const DIFFERENT = ['A','B','D','E','F','G','H','I','J','L','M','N','Q','R','T','Y'];
// Letters whose lowercase is just a smaller copy — easy warm-ups.
const SAME = ['C','K','O','P','S','U','V','W','X','Z'];

// Look-alike lowercase letters used as tricky distractors.
const LOOKALIKES = {
  a:['e','o','d'], b:['d','p','q'], d:['b','p','q'], e:['a','c','o'], f:['t','l','j'],
  g:['q','j','y'], h:['n','b','k'], i:['l','j','t'], j:['i','g','y'], l:['i','t','j'],
  m:['n','w','u'], n:['m','h','u'], p:['q','b','d'], q:['p','g','d'], r:['n','h','v'],
  t:['f','l','i'], y:['g','j','v'], u:['n','v','w'], v:['w','u','y'], w:['m','v','u'],
  k:['h','x','l'], c:['o','e','s'], o:['c','a','e'], s:['z','c','x'], x:['k','z','v'],
  z:['s','x','n'],
};

const BTN_COLORS = [
  { bg: '#FFF3E0', border: '#FF8C42', shadow: '#D4600A' },
  { bg: '#E8F5E9', border: '#28B463', shadow: '#1A7D44' },
  { bg: '#EDE7F6', border: '#9B59B6', shadow: '#703688' },
  { bg: '#E3F2FD', border: '#2E86C1', shadow: '#1A5F8E' },
];

let queue = [], current = null, score = 0, roundNum = 0, wrongCount = 0;
let direction = 'toSmall';   // 'toSmall': show BIG, find small | 'toBig': show small, find BIG

function sayPrompt() {
  if (!current) return;
  const btn = document.getElementById('bs-sound-btn');
  btn.classList.remove('sound-pop'); void btn.offsetWidth; btn.classList.add('sound-pop');
  // "Find the small B" — TTS says the letter name, so lowercase/uppercase sounds the same
  sayWord(direction === 'toSmall' ? `Find the small ${current.letter}` : `Find the big ${current.letter}`);
}

function buildProgress() {
  const el = document.getElementById('progress');
  el.innerHTML = '';
  for (let i = 0; i < ROUNDS; i++) {
    const d = document.createElement('div');
    d.className = 'dot' + (i < roundNum ? ' done' : i === roundNum ? ' current' : '');
    el.appendChild(d);
  }
}

function pickDistractors(lower) {
  const tricky = roundNum >= 3;                 // first 3 rounds are gentle
  const picks = [];
  if (tricky) {
    const look = shuffle([...(LOOKALIKES[lower] || [])]);
    picks.push(...look.slice(0, 2));
  }
  // gentle rounds avoid look-alikes entirely
  const avoid = tricky ? [] : (LOOKALIKES[lower] || []);
  const rest = shuffle('abcdefghijklmnopqrstuvwxyz'.split('')
    .filter(l => l !== lower && !picks.includes(l) && !avoid.includes(l)));
  while (picks.length < 3) picks.push(rest.pop());
  return picks;
}

function nextQuestion() {
  if (roundNum >= ROUNDS) { showEnd(); return; }
  wrongCount = 0;
  hideTryAgainMsg(); hideHint();

  current = queue[roundNum];
  direction = 'toSmall';
  document.getElementById('round').textContent = roundNum + 1;

  const upper = current.letter, lower = upper.toLowerCase();
  const shown = direction === 'toSmall' ? upper : lower;

  document.getElementById('bs-prompt').textContent =
    direction === 'toSmall' ? 'Find the small letter!' : 'Find the BIG letter!';

  // Pair display: shown letter + empty dashed box for its partner
  const shownEl = document.getElementById('bs-shown');
  const slotEl  = document.getElementById('bs-slot');
  shownEl.textContent = shown;
  shownEl.className = 'bs-letter ' + (direction === 'toSmall' ? 'big' : 'small');
  slotEl.textContent = '?';
  slotEl.className = 'bs-letter bs-slot';
  // keep BIG on the left, small on the right
  const pair = document.getElementById('bs-pair');
  if (direction === 'toSmall') pair.append(shownEl, slotEl); else pair.append(slotEl, shownEl);
  shownEl.classList.remove('pop'); void shownEl.offsetWidth; shownEl.classList.add('pop');
  document.getElementById('bs-word').textContent = '';

  // 4 choices in the opposite case
  const choicesLower = shuffle([lower, ...pickDistractors(lower)]);
  const container = document.getElementById('bs-answers');
  container.innerHTML = '';
  choicesLower.forEach((l, i) => {
    const label = direction === 'toSmall' ? l : l.toUpperCase();
    const c = BTN_COLORS[i];
    const btn = document.createElement('button');
    btn.className = 'bs-btn';
    btn.textContent = label;
    btn.dataset.letter = l;
    btn.setAttribute('aria-label', `Letter ${l.toUpperCase()}`);
    btn.style.cssText = `background:${c.bg}; border-color:${c.border}; box-shadow:0 6px 0 ${c.shadow};`;
    btn.addEventListener('click', () => handleAnswer(btn, l));
    container.appendChild(btn);
  });

  sayPrompt();
  buildProgress();
}

function handleAnswer(btn, l) {
  if (btn.disabled) return;
  const lower = current.letter.toLowerCase();

  if (l === lower) {
    btn.classList.add('correct');
    document.querySelectorAll('.bs-btn').forEach(b => b.disabled = true);
    score++;
    document.getElementById('score').textContent = score;
    hideTryAgainMsg(); hideHint();
    spawnConfetti(); playSound('correct');
    sayLetter(current.letter);

    // the partner letter fills the empty box → "B b"
    const slotEl = document.getElementById('bs-slot');
    slotEl.textContent = direction === 'toSmall' ? lower : current.letter;
    slotEl.className = 'bs-letter filled ' + (direction === 'toSmall' ? 'small' : 'big') + ' pop';
    document.getElementById('bs-word').innerHTML =
      `<b>${current.letter}</b> <b>${lower}</b> &nbsp;${current.emoji} ${current.word.toLowerCase()}`;

    roundNum++;
    const p = PRAISE[Math.floor(Math.random() * PRAISE.length)];
    setTimeout(() => {
      showFeedbackOverlay(p[0], p[1], `${current.letter} ${lower} — ${current.emoji} ${current.word.toLowerCase()}`,
        '#00ACC1', 1800, nextQuestion);
    }, 1200);
  } else {
    btn.classList.add('wrong');
    btn.disabled = true;
    sayLetter(l);                       // say what she picked, so she hears it's a different letter
    wrongCount++; playSound('wrong'); showTryAgainMsg();
    if (wrongCount >= 1) showHint();
    if (wrongCount >= 2) activateHint();
  }
}

function showEnd() {
  playSound('fanfare'); spawnConfetti(); spawnConfetti();
  const stars = score >= ROUNDS ? '🌟🌟🌟' : '⭐⭐';
  showFeedbackOverlay('🎓', `${stars} ${score}/${ROUNDS}`,
    'You matched big and small letters! 🏆', '#00ACC1', 3500, restartGame);
}

function showTryAgainMsg() {
  const el = document.getElementById('try-again-msg');
  el.textContent = ENCOURAGE[Math.floor(Math.random() * ENCOURAGE.length)];
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
function hideTryAgainMsg() { document.getElementById('try-again-msg').classList.remove('show'); }
function showHint() { document.getElementById('hint-btn').classList.add('visible'); }
function hideHint() {
  document.getElementById('hint-btn').classList.remove('visible');
  document.querySelectorAll('.bs-btn.hint-glow').forEach(b => b.classList.remove('hint-glow'));
}
function activateHint() {
  playSound('hint');
  sayPrompt();
  const lower = current.letter.toLowerCase();
  document.querySelectorAll('.bs-btn').forEach(b => {
    if (!b.disabled && b.dataset.letter === lower) b.classList.add('hint-glow');
  });
}

function restartGame() {
  score = 0; roundNum = 0;
  document.getElementById('score').textContent = 0;
  // mostly letters that look different, plus 2 easy look-the-same ones
  const letters = shuffle([...shuffle([...DIFFERENT]).slice(0, 6), ...shuffle([...SAME]).slice(0, 2)]);
  queue = letters.map(L => ITEMS.find(it => it.letter === L));
  nextQuestion();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('hint-btn').addEventListener('click', activateHint);
  document.getElementById('bs-sound-btn').addEventListener('click', sayPrompt);
  restartGame();
});

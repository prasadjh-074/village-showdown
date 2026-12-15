import { world } from './world.js';
import { Match, MOVES, TARGET } from './match.js';
import { graphics, scoreboardTexture, stoneTexture } from './art.js';
import { Sound } from './audio.js';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const app = $('#game'),
  canvas = $('#world'),
  buttons = all('.slot'),
  picks = all('.pick');
const status = $('#status'),
  call = $('#call'),
  speech = $('#speech'),
  notice = $('#notice');
const audio = $('#audio'),
  fullscreen = $('#fullscreen'),
  rematch = $('#rematch');
const match = new Match(),
  sound = new Sound();
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const aim = { x: 0, y: 0 };
const imgs = graphics(),
  itemSource = imgs.items.map((item) => item.toDataURL());
const setImage = (selector, drawing) => {
  $(selector).src = drawing.toDataURL();
};
setImage('#avatarYou', imgs.you);
setImage('#avatarRival', imgs.them);
setImage('#logo', imgs.logo);
document.querySelector('link[rel=icon]').href = imgs.them.toDataURL();
app.style.setProperty('--wood', 'url(' + scoreboardTexture() + ')');
app.style.setProperty('--stone', 'url(' + stoneTexture() + ')');
for (const row of all('.gems'))
  for (let i = 0; i < TARGET; i++) row.appendChild(document.createElement('i'));
let scene,
  renderRequired = true,
  lastDraw = 0,
  now = 0,
  last = 0,
  frameRequest = 0,
  lastPhase = 'ready',
  lastBeat = -1,
  paused = false;
const intro = [
  'Best of luck!',
  'I trained with a chicken.',
  'I brought my lucky rock.',
  'Scissors? Never heard of ’em.',
  'I have a plan. Probably.',
];
const replies = {
  won: [
    'My hat slipped!',
    'You saw that coming?',
    'I blame the chicken.',
    'I demand a recount!',
    'That was my good rock.',
  ],
  lost: [
    'A fine trade!',
    'My rock collection pays off.',
    'Pure skill. Mostly.',
    'The hat never lies.',
    'I practiced all harvest.',
  ],
  draw: ['Great minds!', 'Are you copying me?', 'Twins!', 'Same move, same hat?', 'You read my mind.'],
};
let nextLine = 9700,
  hideSpeech = 0,
  hideNotice = 0,
  lineIndex = 0;
function talk(text, span = 2250) {
  speech.textContent = text;
  speech.hidden = false;
  hideSpeech = now + span;
  nextLine = now + 16500;
}
function toast(text, duration = 1350) {
  notice.textContent = text;
  notice.hidden = false;
  hideNotice = now + duration;
  status.textContent = text;
}
function pop(node, large = false) {
  if (motion.matches) return;
  node.animate(
    [
      { transform: 'scale(.92) translateY(3px)', opacity: 0.75 },
      { transform: 'scale(' + (large ? 1.13 : 1.055) + ') translateY(-2px)', opacity: 1, offset: 0.45 },
      { transform: 'scale(1) translateY(0)', opacity: 1 },
    ],
    { duration: large ? 240 : 170, easing: 'ease-out' },
  );
}
function burst(big, score) {
  if (motion.matches) return;
  const palette =
    score > 0
      ? ['#fff165', '#5cffab', '#f5ffff', '#18d898', '#ffab2d']
      : score < 0
        ? ['#ffc663', '#fa6345', '#ffdf8b']
        : ['#a5ffff', '#fff4c1', '#7ebeff'];
  const n = big ? 94 : score === 1 ? 30 : 14;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'),
      dir = i % 2 === 0 ? 1 : -1;
    const size = 3 + Math.floor(Math.random() * 6);
    p.style.cssText =
      '--size:' +
      size +
      'px;--hue:' +
      palette[i % palette.length] +
      ';left:' +
      (big ? (i % 2 === 0 ? 15 : 85) : 50 + dir * 13) +
      '%;top:' +
      (big ? 76 : 68) +
      '%';
    $('#effects').appendChild(p);
    const dx = dir * (big ? 0.2 + Math.random() * 0.36 : Math.random() * 0.22) * innerWidth;
    const dy = (big ? 0.47 + Math.random() * 0.42 : 0.08 + Math.random() * 0.27) * innerHeight;
    const frames = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      frames.push({
        transform:
          'translate(' +
          Math.round(dx * t) +
          'px,' +
          Math.round(-dy * 4 * t * (1 - t) + 0.2 * t * t * innerHeight) +
          'px) rotate(' +
          Math.round(t * 6) * 45 +
          'deg)',
        opacity: t < 0.75 ? 1 : (1 - t) * 4,
      });
    }
    const animation = p.animate(frames, {
      duration: big ? 1520 + Math.random() * 843 : 670 + Math.random() * 425,
      delay: Math.random() * (big ? 430 : 82),
      fill: 'backwards',
    });
    animation.onfinish = () => p.remove();
    animation.oncancel = () => p.remove();
  }
}
function updateBoard() {
  for (const [side, score] of [
    ['your', match.you],
    ['their', match.them],
  ]) {
    const label = $('#' + side + 'Score');
    if (label.textContent !== String(score) && score) pop(label, true);
    label.textContent = score;
    const slots = $('#' + side + 'Gems').children;
    for (let i = 0; i < TARGET; i++) slots[i].classList.toggle('lit', i < score);
  }
  $('#round').textContent = match.round;
}
function select(index) {
  if (!match.play(index, now, motion.matches)) return;
  sound.start();
  speech.hidden = notice.hidden = true;
  nextLine = now + 15200;
  status.textContent = 'You picked ' + MOVES[index] + '. Rock, paper, scissors…';
  updatePhase();
}
function reset() {
  const end = match.phase === 'finished';
  match.reset();
  sound.stop();
  sound.start();
  sound.cue('reset');
  speech.hidden = notice.hidden = true;
  $('#effects').replaceChildren();
  lastPhase = '';
  lastBeat = -1;
  updatePhase();
  if (end) {
    buttons[0].focus({ preventScroll: true });
    status.textContent = 'Rematch. Round 1. Choose your move.';
  } else toast('Match reset');
  nextLine = now + 12400;
}
function showChoices() {
  for (let i = 0; i < 2; i++) {
    const id = i ? match.rival : match.player;
    const pick = picks[i];
    pick.hidden = false;
    pick.firstElementChild.style.backgroundImage = 'url(' + itemSource[id] + ')';
    if (!motion.matches && !app.classList.contains('models'))
      pick.firstElementChild.animate(
        [
          { transform: 'translateY(26%) scale(.65) rotate(' + (i ? 14 : -14) + 'deg)', opacity: 0.35 },
          { transform: 'translateY(-5%) scale(1.075)', opacity: 1, offset: 0.63 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 234, easing: 'ease-out' },
      );
  }
}
function updatePhase() {
  const phase = match.phase;
  if (lastPhase === phase && lastBeat === match.beat) return;
  renderRequired = true;
  lastPhase = phase;
  lastBeat = match.beat;
  app.dataset.stage = phase;
  for (let i = 0; i < 3; i++) {
    buttons[i].classList.toggle('chosen', phase !== 'ready' && match.player === i);
    buttons[i].setAttribute('aria-disabled', String(phase !== 'ready'));
  }
  $('#moves').hidden = phase === 'finished';
  $('#again').hidden = phase !== 'finished';
  const result = match.result,
    type = result === 1 ? 'won' : result === 0 ? 'draw' : 'lost';
  const verdict = result === 1 ? 'YOU WIN!' : result === 0 ? 'DRAW!' : 'YOU LOSE!';
  if (phase === 'result' || phase === 'finished') {
    app.dataset.outcome = result === 1 ? 'win' : result === 0 ? 'tie' : 'loss';
  } else delete app.dataset.outcome;
  if (phase === 'count' || phase === 'shoot') {
    call.textContent = ['ROCK…', 'PAPER…', 'SCISSORS…', 'SHOOT!'][match.beat];
    sound.cue(match.beat);
    if (phase === 'shoot') showChoices();
  } else if (phase === 'result') {
    call.textContent = verdict;
    sound.cue(type);
    burst(false, result);
    updateBoard();
    status.textContent =
      'You chose ' +
      MOVES[match.player] +
      '. Villager chose ' +
      MOVES[match.rival] +
      '. ' +
      verdict +
      ' Score ' +
      match.you +
      ' to ' +
      match.them +
      '.';
    if (match.round % 2 === 0 || result === 0)
      talk(replies[type][lineIndex++ % replies[type].length], 1920);
  } else {
    for (const pick of picks) pick.hidden = true;
    if (phase === 'finished') {
      call.textContent = verdict;
      $('#finalScore').textContent = 'Final score  ' + match.you + ' – ' + match.them;
      speech.hidden = true;
      status.textContent =
        'Match over. ' + verdict + ' Final score ' + match.you + ' to ' + match.them + '. Rematch?';
      rematch.focus({ preventScroll: true });
      if (result === 1) {
        burst(true, 1);
        sound.cue('champion');
      } else {
        burst(false, -1);
        sound.cue('runner');
        talk('That was a good trade!', 3050);
      }
    } else {
      updateBoard();
      call.textContent = 'Choose your move';
      if (match.round > 1) status.textContent = 'Round ' + match.round + '. Choose your move.';
    }
  }
  pop(call, phase === 'result' || phase === 'finished');
}
function setAudio() {
  audio.setAttribute('aria-pressed', String(sound.on));
  audio.dataset.tip = sound.on ? 'Mute' : 'Sound on';
}
function syncFull() {
  const full = !!(document.fullscreenElement || document.webkitFullscreenElement);
  fullscreen.setAttribute('aria-pressed', String(full));
  fullscreen.dataset.tip = full ? 'Exit fullscreen' : 'Fullscreen';
  renderRequired = true;
}
function fullUnavailable() {
  toast('Fullscreen is unavailable in this browser.', 2360);
}
async function toggleFull() {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const node = document.documentElement;
      const enter = node.requestFullscreen || node.webkitRequestFullscreen;
      if (!enter) return fullUnavailable();
      await enter.call(node);
    }
    syncFull();
  } catch {
    fullUnavailable();
  }
}
for (const [i, button] of buttons.entries()) {
  button.querySelector('img').src = itemSource[i];
  button.addEventListener('click', () => select(i));
}
audio.addEventListener('click', () => {
  sound.toggle();
  setAudio();
});
fullscreen.addEventListener('click', toggleFull);
document.addEventListener('fullscreenchange', syncFull);
document.addEventListener('webkitfullscreenchange', syncFull);
$('#restart').addEventListener('click', reset);
rematch.addEventListener('click', reset);
document.addEventListener('keydown', (event) => {
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  if (event.repeat) {
    if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
    return;
  }
  const key = event.key.toLowerCase();
  if (['1', '2', '3'].includes(key)) {
    event.preventDefault();
    select(+key - 1);
  } else if (key === 'm') audio.click();
  else if (key === 'f') toggleFull();
  else if ((key === 'arrowright' || key === 'arrowleft') && buttons.includes(document.activeElement)) {
    event.preventDefault();
    buttons[(buttons.indexOf(document.activeElement) + (key === 'arrowright' ? 1 : 2)) % 3].focus();
  }
});
app.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType === 'touch') return;
    aim.x = (2 * e.clientX) / innerWidth - 1;
    aim.y = (2 * e.clientY) / innerHeight - 1;
  },
  { passive: true },
);
app.addEventListener('pointerleave', () => (aim.x = aim.y = 0));
app.addEventListener('click', (e) => {
  if (e.target.closest('button') || match.phase !== 'ready') return;
  if (
    Math.abs(e.clientX - innerWidth / 2) < Math.min(innerHeight * 0.168, innerWidth * 0.35) &&
    e.clientY > innerHeight * 0.235 &&
    e.clientY < innerHeight * 0.65
  ) {
    talk(intro[lineIndex++ % intro.length]);
    sound.start();
    sound.cue('hmm');
  }
});
function resize() {
  scene?.resize(app.clientWidth, app.clientHeight);
  renderRequired = true;
}
function loop(ts) {
  if (paused) return;
  const elapsed = last ? ts - last : 0;
  last = ts;
  now += Math.max(0, elapsed);
  match.advance(now);
  updatePhase();
  if (now > hideNotice && !notice.hidden) notice.hidden = true;
  if (now > hideSpeech && !speech.hidden) speech.hidden = true;
  if (now > nextLine && match.phase === 'ready' && !motion.matches)
    talk(intro[lineIndex++ % intro.length]);
  // Resting poses need fewer frames than a live reveal, especially on high-refresh displays.
  const frameInterval = match.phase === 'ready' || match.phase === 'finished' ? 31 : 14;
  if (renderRequired || (!motion.matches && now - lastDraw >= frameInterval)) {
    lastDraw = now;
    scene?.render(now, match, aim, motion.matches, !speech.hidden);
    renderRequired = false;
  }
  frameRequest = requestAnimationFrame(loop);
}
function run() {
  setAudio();
  syncFull();
  updateBoard();
  scene = world(canvas, imgs.items);
  resize();
  window.addEventListener('resize', resize, { passive: true });
  if (window.visualViewport) visualViewport.addEventListener('resize', resize, { passive: true });
  motion.addEventListener('change', () => {
    renderRequired = true;
  });
  document.addEventListener('visibilitychange', () => {
    paused = document.visibilityState === 'hidden';
    cancelAnimationFrame(frameRequest);
    if (!paused) {
      last = 0;
      renderRequired = true;
      frameRequest = requestAnimationFrame(loop);
    } else sound.stop();
  });
  loop(performance.now());
}
run();

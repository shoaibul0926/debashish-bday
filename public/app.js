'use strict';

const $ = (sel) => document.querySelector(sel);
const candles = [...document.querySelectorAll('.candle')];
const state = {
  cfg: {},
  name: 'Debashish',
  scene: 'intro',
  blowing: false,
  celebrated: false,
  confettiTimer: null,
  heartTimer: null,
  wishTimer: null,
  transitioning: false,
};
const book = { pages: [], index: 0 };

const PALETTE = ['#f3c969', '#e8a87c', '#f6e7c8', '#d9b3ff', '#9fd3e6', '#f2a7b8'];

function hint(text) { $('#hint').textContent = text; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function decorate() {
  const sky = $('#stars');
  const count = Math.round((innerWidth * innerHeight) / 9000);
  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    const size = Math.random() < 0.9 ? 1 + Math.random() * 1.5 : 2.5 + Math.random() * 1.5;
    s.style.cssText = `width:${size}px;height:${size}px;left:${Math.random() * 100}%;top:${Math.random() * 100}%;` +
      `--dur:${2 + Math.random() * 4}s;animation-delay:${-Math.random() * 6}s`;
    sky.appendChild(s);
  }
}

// Background music is a real piano recording; effects are shaped noise
// (breath, paper, taps) so nothing sounds electronic.
const sound = { ctx: null, master: null, noise: null, muted: false, music: null };

function ensureAudio() {
  if (!sound.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    sound.ctx = new AC();
    sound.master = sound.ctx.createGain();
    sound.master.gain.value = sound.muted ? 0 : 1;
    sound.master.connect(sound.ctx.destination);
    const len = sound.ctx.sampleRate * 2;
    sound.noise = sound.ctx.createBuffer(1, len, sound.ctx.sampleRate);
    const data = sound.noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      // slightly smoothed white noise: closer to air and paper than raw hiss
      last = last * 0.6 + (Math.random() * 2 - 1) * 0.4;
      data[i] = last * 1.8;
    }
  }
  if (sound.ctx.state === 'suspended') sound.ctx.resume();
  return sound.ctx;
}

function noise(start, dur, { type = 'bandpass', from = 800, to = 300, gain = 0.3, q = 0.8, attack = 0.15, offset = 0 } = {}) {
  const ctx = sound.ctx;
  const src = ctx.createBufferSource();
  src.buffer = sound.noise;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + Math.max(0.004, dur * attack));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(filter).connect(g).connect(sound.master);
  src.start(start, offset);
  src.stop(start + dur + 0.05);
}

const sfx = {
  click() {
    if (!ensureAudio()) return;
    // soft finger tap
    noise(sound.ctx.currentTime, 0.05, { type: 'lowpass', from: 1800, to: 600, gain: 0.35, attack: 0.05 });
  },
  blow() {
    if (!ensureAudio()) return;
    const t = sound.ctx.currentTime;
    // a real breath: rises, holds, trails off, with low rumble underneath
    noise(t, 1.2, { from: 900, to: 350, gain: 0.5, q: 0.5, attack: 0.25 });
    noise(t + 0.02, 1.0, { type: 'lowpass', from: 450, to: 150, gain: 0.35, attack: 0.3 });
  },
  unwrap() {
    if (!ensureAudio()) return;
    const t = sound.ctx.currentTime;
    // crinkly paper as the lid lifts
    for (let i = 0; i < 6; i++) {
      noise(t + i * 0.07 + Math.random() * 0.03, 0.12, { type: 'highpass', from: 2500 + Math.random() * 1500, to: 4000, gain: 0.12, q: 0.7, attack: 0.1, offset: Math.random() });
    }
  },
  page() {
    if (!ensureAudio()) return;
    const t = sound.ctx.currentTime;
    // paper swish
    noise(t, 0.4, { from: 1200, to: 3500, gain: 0.2, q: 0.5, attack: 0.35 });
  },
};

function startMusic() {
  if (sound.music) return;
  const src = state.cfg.music;
  if (!src) return;
  const a = new Audio(src);
  a.loop = true;
  a.preload = 'auto';
  a.volume = 0;
  a.muted = sound.muted;
  sound.music = a;
  a.play().then(() => {
    const t0 = performance.now();
    (function fade(now) {
      const k = Math.min(1, (now - t0) / 4000);
      a.volume = 0.45 * k;
      if (k < 1) requestAnimationFrame(fade);
    })(t0);
  }).catch(() => { sound.music = null; });
}

function toggleSound() {
  sound.muted = !sound.muted;
  if (ensureAudio()) sound.master.gain.setTargetAtTime(sound.muted ? 0 : 1, sound.ctx.currentTime, 0.1);
  if (sound.music) sound.music.muted = sound.muted;
  else if (!sound.muted) startMusic();
  const btn = $('#sound-btn');
  btn.textContent = sound.muted ? '🔇' : '🔊';
  btn.setAttribute('aria-label', sound.muted ? 'Turn sound on' : 'Turn sound off');
}

function openGift() {
  if (state.scene !== 'intro' || state.transitioning) return;
  const gift = $('#gift');
  if (gift.classList.contains('opened')) return;
  gift.classList.add('opened');
  $('#open-gift').classList.remove('pulse');
  burst(160, true);
  ensureAudio();
  sfx.unwrap();
  startMusic();
  setTimeout(() => goTo('cake', centerOf(gift)), 1100);
}

const canvas = $('#confetti');
const ctx = canvas.getContext('2d');
let pieces = [];
function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', resize);
resize();

function burst(n, fromCenter = false) {
  for (let i = 0; i < n; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 4 + Math.random() * 9;
    pieces.push({
      x: fromCenter ? canvas.width / 2 : Math.random() * canvas.width,
      y: fromCenter ? canvas.height * 0.55 : -20 - Math.random() * canvas.height * 0.6,
      w: 6 + Math.random() * 6, h: 8 + Math.random() * 10,
      vx: fromCenter ? Math.cos(angle) * speed : -1.5 + Math.random() * 3,
      vy: fromCenter ? Math.sin(angle) * speed - 6 : 2 + Math.random() * 3.5,
      gravity: fromCenter ? 0.18 : 0,
      r: Math.random() * Math.PI, vr: -0.12 + Math.random() * 0.24,
      wobble: Math.random() * 10,
      color: pick(['#f3c969', '#f6e7c8', '#e8a87c', '#f2a7b8', '#9fd3e6', '#ffffff']),
    });
  }
}

(function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const p of pieces) {
    p.wobble += 0.05;
    p.vy = p.gravity ? Math.min(p.vy + p.gravity, 4) : p.vy;
    p.vx *= p.gravity ? 0.985 : 1;
    p.x += p.vx + Math.sin(p.wobble) * 0.8;
    p.y += p.vy;
    p.r += p.vr;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.r);
    ctx.scale(1, Math.cos(p.wobble * 2));
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
  pieces = pieces.filter((p) => p.y < canvas.height + 40);
  requestAnimationFrame(animate);
})();

function launchBalloons(n) {
  const box = $('#balloons');
  for (let i = 0; i < n; i++) {
    const b = document.createElement('div');
    b.className = 'balloon';
    b.style.left = Math.random() * 92 + 'vw';
    b.style.background = PALETTE[i % PALETTE.length];
    b.style.animationDuration = 7 + Math.random() * 5 + 's';
    b.style.animationDelay = Math.random() * 2.5 + 's';
    box.appendChild(b);
    setTimeout(() => b.remove(), 16000);
  }
}

function floatHearts() {
  const h = document.createElement('div');
  h.className = 'heart';
  h.textContent = pick(['✦', '✧', '♡', '✦', '⋆']);
  h.style.left = Math.random() * 96 + 'vw';
  h.style.setProperty('--size', 14 + Math.random() * 18 + 'px');
  h.style.setProperty('--dur', 9 + Math.random() * 6 + 's');
  h.style.setProperty('--dx', -40 + Math.random() * 80 + 'px');
  document.body.appendChild(h);
  setTimeout(() => h.remove(), 16000);
}

function showWish(i) {
  const wishes = state.cfg.wishes || [];
  if (!wishes.length) return;
  const el = $('#lyric-line');
  el.textContent = wishes[i % wishes.length].replace('{name}', state.name);
  el.classList.remove('sing');
  void el.offsetWidth;
  el.classList.add('sing');
}

function startWishes() {
  let i = 0;
  showWish(i);
  clearInterval(state.wishTimer);
  state.wishTimer = setInterval(() => {
    showWish(++i);
    if (i === (state.cfg.wishes || []).length) $('#to-letter').classList.add('pulse');
  }, 3800);
}

function goTo(scene, origin) {
  if (state.transitioning || scene === state.scene) return Promise.resolve();
  state.transitioning = true;
  const wipe = $('#wipe');
  const x = origin ? origin.x + 'px' : '50%';
  const y = origin ? origin.y + 'px' : '50%';
  wipe.classList.add('covering');
  return wipe.animate(
    [{ clipPath: `circle(0% at ${x} ${y})` }, { clipPath: `circle(150% at ${x} ${y})` }],
    { duration: 850, easing: 'cubic-bezier(.7, 0, .3, 1)', fill: 'forwards' },
  ).finished.then(() => {
    document.querySelectorAll('.scene').forEach((s) => s.classList.toggle('active', s.id === 'scene-' + scene));
    document.body.dataset.scene = scene;
    state.scene = scene;
    scrollTo(0, 0);
    wipe.classList.remove('covering');
    return wipe.animate(
      [{ clipPath: 'circle(150% at 50% 50%)', opacity: 1 }, { clipPath: 'circle(150% at 50% 50%)', opacity: 0 }],
      { duration: 700, easing: 'ease-out', fill: 'forwards' },
    ).finished;
  }).then(() => {
    wipe.getAnimations().forEach((a) => a.cancel());
    state.transitioning = false;
  });
}

function centerOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function litCandles() { return candles.filter((c) => !c.classList.contains('out')); }

function extinguish(candle) {
  candle.classList.add('out');
  candle.style.removeProperty('--lean');
  candle.style.removeProperty('--size');
  if (!litCandles().length) candlesOut();
}

function candlesOut() {
  if (state.celebrated) return;
  state.celebrated = true;
  $('#cake').classList.add('all-out');
  hint('Yaaay! 🎉👏');
  burst(220, true);
  setTimeout(() => goTo('party', centerOf($('#cake'))).then(startParty), 1700);
}

function tapBlow() {
  if (state.blowing || state.celebrated) return;
  state.blowing = true;
  $('#tap-btn').classList.remove('pulse');
  hint('Whooosh… 🌬️');
  sfx.blow();
  litCandles().forEach((c, i) => {
    c.style.setProperty('--lean', '-40deg');
    c.style.setProperty('--size', '0.75');
    setTimeout(() => extinguish(c), 300 + i * 170);
  });
}

function startParty() {
  startWishes();
  burst(300);
  launchBalloons(18);
  clearInterval(state.confettiTimer);
  state.confettiTimer = setInterval(() => burst(45), 3500);
}

function openLetter(e) {
  clearInterval(state.confettiTimer);
  clearInterval(state.wishTimer);
  pieces = [];
  goTo('letter', e && centerOf(e.currentTarget)).then(() => {
    showPage(0);
    clearInterval(state.heartTimer);
    state.heartTimer = setInterval(floatHearts, 1400);
  });
}

function backToParty(e) {
  clearInterval(state.heartTimer);
  goTo('party', e && centerOf(e.currentTarget)).then(startParty);
}

function relight(e) {
  clearInterval(state.heartTimer);
  clearInterval(state.wishTimer);
  clearInterval(state.confettiTimer);
  goTo('cake', e && centerOf(e.currentTarget)).then(() => {
    state.celebrated = false;
    state.blowing = false;
    candles.forEach((c) => c.classList.remove('out'));
    $('#cake').classList.remove('all-out');
    $('#to-letter').classList.remove('pulse');
    hint('Candles relit! Make another wish 🕯️');
  });
}

function para(text, cls) {
  const p = document.createElement('p');
  if (cls) p.className = cls;
  p.textContent = text;
  return p;
}

const PAGE_ART = [
  {
    caption: 'Late nights, long chats',
    svg: `<svg viewBox="0 0 240 120" aria-hidden="true">
      <path d="M78 22a34 34 0 1 0 30 52a28 28 0 1 1 -30 -52z" fill="#f3d9a0"/>
      <g fill="#d9a845"><circle cx="40" cy="28" r="2.5"/><circle cx="200" cy="22" r="2"/><circle cx="214" cy="70" r="2.5"/><circle cx="28" cy="88" r="2"/></g>
      <rect x="128" y="26" width="76" height="30" rx="15" fill="#f6c9d0"/><path d="M146 54l-6 12l16-10z" fill="#f6c9d0"/>
      <rect x="112" y="66" width="70" height="28" rx="14" fill="#fff" stroke="#e8c98a"/><path d="M166 92l8 10l-2-12z" fill="#fff" stroke="#e8c98a"/>
      <g fill="#c08a2e"><circle cx="152" cy="41" r="3"/><circle cx="166" cy="41" r="3"/><circle cx="180" cy="41" r="3"/></g>
      <g fill="#e49aa9"><circle cx="134" cy="80" r="3"/><circle cx="147" cy="80" r="3"/><circle cx="160" cy="80" r="3"/></g>
    </svg>`,
  },
  {
    caption: 'Never trusting you with my gotis 😂',
    svg: `<svg viewBox="0 0 240 120" aria-hidden="true">
      <g transform="translate(70 8)">
        <rect width="104" height="104" rx="10" fill="#fff" stroke="#e8c98a" stroke-width="2"/>
        <rect x="6" y="6" width="38" height="38" rx="6" fill="#f2a7b8"/><rect x="60" y="6" width="38" height="38" rx="6" fill="#9fd3e6"/>
        <rect x="6" y="60" width="38" height="38" rx="6" fill="#f3d27a"/><rect x="60" y="60" width="38" height="38" rx="6" fill="#b8dfae"/>
        <path d="M52 40l12 12l-12 12l-12-12z" fill="#d9a845"/>
        <g fill="#fff"><circle cx="18" cy="18" r="5"/><circle cx="32" cy="32" r="5"/><circle cx="86" cy="18" r="5"/><circle cx="72" cy="86" r="5"/></g>
      </g>
      <g transform="translate(14 54) rotate(-14)"><rect width="36" height="36" rx="8" fill="#fff" stroke="#c08a2e" stroke-width="2"/><g fill="#c08a2e"><circle cx="10" cy="10" r="3"/><circle cx="18" cy="18" r="3"/><circle cx="26" cy="26" r="3"/></g></g>
      <g transform="translate(192 30) rotate(12)"><rect width="32" height="32" rx="7" fill="#fff" stroke="#e49aa9" stroke-width="2"/><g fill="#e49aa9"><circle cx="10" cy="10" r="3"/><circle cx="22" cy="22" r="3"/></g></g>
    </svg>`,
  },
  {
    caption: 'Keep writing, Bhai',
    svg: `<svg viewBox="0 0 240 120" aria-hidden="true">
      <path d="M40 30q40-12 80 0v74q-40-12-80 0z" fill="#fff" stroke="#e8c98a" stroke-width="2"/>
      <path d="M120 30q40-12 80 0v74q-40-12-80 0z" fill="#fffaf0" stroke="#e8c98a" stroke-width="2"/>
      <g stroke="#e9d6b0" stroke-width="2" stroke-linecap="round"><path d="M54 48h52M54 60h48M54 72h52M54 84h36"/><path d="M134 48h52M134 60h40"/></g>
      <path d="M150 84c30-40 50-60 70-74c-8 24-28 50-62 78z" fill="#f6c9d0" stroke="#e49aa9" stroke-width="1.5"/>
      <path d="M150 84l-6 14l12-10" fill="#c08a2e"/>
    </svg>`,
  },
  {
    caption: 'Happiest Birthday, Debashish Bhai ❤️',
    svg: `<svg viewBox="0 0 240 120" aria-hidden="true">
      <ellipse cx="120" cy="108" rx="70" ry="7" fill="#efe2cc"/>
      <rect x="66" y="66" width="108" height="40" rx="8" fill="#85513c"/><rect x="62" y="60" width="116" height="12" rx="6" fill="#f3c969"/>
      <rect x="84" y="36" width="72" height="28" rx="7" fill="#fbf0d8"/><rect x="80" y="30" width="80" height="10" rx="5" fill="#f3c969"/>
      <g fill="#fffaf0" stroke="#d8c8a6"><rect x="104" y="12" width="6" height="18" rx="2"/><rect x="117" y="8" width="6" height="22" rx="2"/><rect x="130" y="12" width="6" height="18" rx="2"/></g>
      <g fill="#ffb43d"><ellipse cx="107" cy="7" rx="3" ry="5"/><ellipse cx="120" cy="3" rx="3" ry="5"/><ellipse cx="133" cy="7" rx="3" ry="5"/></g>
      <g fill="#e49aa9"><path d="M30 46c0-8 12-8 12 0c0-8 12-8 12 0c0 8-12 14-12 18c0-4-12-10-12-18z"/><path d="M190 30c0-6 9-6 9 0c0-6 9-6 9 0c0 6-9 10-9 14c0-4-9-8-9-14z"/></g>
      <g fill="#d9a845"><path d="M200 78l3 7l7 3l-7 3l-3 7l-3-7l-7-3l7-3z"/><path d="M38 86l2 5l5 2l-5 2l-2 5l-2-5l-5-2l5-2z"/></g>
    </svg>`,
  },
];

function buildLetter() {
  let pages = (state.cfg.pages || []).map((p) => (Array.isArray(p) ? p : [p])).filter((p) => p.length);
  if (!pages.length) pages = [['Happy birthday! 🎉']];
  const el = $('#book');
  el.replaceChildren();
  book.pages = pages.map((paras, i) => {
    const page = document.createElement('article');
    page.className = 'page';
    if (i === 0) page.appendChild(para(state.cfg.greeting || `Dear ${state.name},`, 'greeting'));
    paras.forEach((text) => page.appendChild(para(text)));
    if (i === pages.length - 1 && state.cfg.signoff) page.appendChild(para(state.cfg.signoff, 'signoff'));
    const art = PAGE_ART[i % PAGE_ART.length];
    const fig = document.createElement('figure');
    fig.className = 'page-art';
    fig.innerHTML = art.svg;
    const cap = document.createElement('figcaption');
    cap.textContent = art.caption;
    fig.appendChild(cap);
    page.appendChild(fig);
    page.appendChild(para('✦ ♡ ✦', 'ornament'));
    page.appendChild(para(`Page ${i + 1} of ${pages.length}`, 'page-no'));
    el.appendChild(page);
    return page;
  });
  showPage(0);
}

function showPage(i) {
  book.index = Math.max(0, Math.min(book.pages.length - 1, i));
  book.pages.forEach((page, n) => {
    page.classList.toggle('turned', n < book.index);
    page.classList.toggle('current', n === book.index);
    page.classList.toggle('ahead', n > book.index);
  });
  $('#page-count').textContent = `${book.index + 1} / ${book.pages.length}`;
  $('#prev-page').disabled = book.index === 0;
  $('#next-page').disabled = book.index === book.pages.length - 1;
}

async function init() {
  try {
    const res = await fetch('config.json', { cache: 'no-cache' });
    if (res.ok) state.cfg = await res.json();
  } catch {}
  state.name = state.cfg.name || state.name;
  document.querySelectorAll('[data-name]').forEach((el) => { el.textContent = state.name; });
  document.title = `Happy Birthday ${state.name}!`;
  if (state.cfg.from) $('#from-line').textContent = `— ${state.cfg.from}`;
  buildLetter();
}

$('#gift').addEventListener('click', openGift);
$('#gift').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openGift(); } });
$('#open-gift').addEventListener('click', openGift);
$('#cake').addEventListener('click', tapBlow);
$('#cake').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapBlow(); } });
$('#tap-btn').addEventListener('click', tapBlow);
$('#to-letter').addEventListener('click', openLetter);
$('#back-party').addEventListener('click', backToParty);
$('#relight-btn').addEventListener('click', relight);
function turnPage(step) {
  const before = book.index;
  showPage(book.index + step);
  if (book.index !== before) sfx.page();
  $('#scene-letter').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

$('#prev-page').addEventListener('click', () => turnPage(-1));
$('#next-page').addEventListener('click', () => turnPage(1));
document.addEventListener('keydown', (e) => {
  if (state.scene !== 'letter') return;
  if (e.key === 'ArrowRight') turnPage(1);
  if (e.key === 'ArrowLeft') turnPage(-1);
});

document.addEventListener('click', (e) => {
  if (e.target.closest('button:not(#sound-btn):not(.page-btn):not(#tap-btn):not(#open-gift)')) sfx.click();
});
$('#sound-btn').addEventListener('click', toggleSound);

decorate();
init();

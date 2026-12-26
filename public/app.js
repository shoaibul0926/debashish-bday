'use strict';

const $ = (sel) => document.querySelector(sel);
const candles = [...document.querySelectorAll('.candle')];
const state = {
  cfg: {},
  name: 'Debashish',
  scene: 'cake',
  blowing: false,
  celebrated: false,
  mic: null,
  muted: false,
  confettiTimer: null,
  heartTimer: null,
  transitioning: false,
};
const audio = { song: null, cheer: null, letter: null };
const book = { pages: [], index: 0 };

const PALETTE = ['#ff8fb1', '#ffd86b', '#9be7ff', '#c9a0ff', '#b5ff9b', '#ff9e6b'];

function hint(text) { $('#hint').textContent = text; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function decorate() {
  const bokeh = $('#bokeh');
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('span');
    const size = 20 + Math.random() * 90;
    s.style.cssText = `width:${size}px;height:${size}px;left:${Math.random() * 100}%;top:${Math.random() * 100}%;` +
      `background:${pick(PALETTE)};--blur:${4 + Math.random() * 10}px;--dur:${12 + Math.random() * 14}s;` +
      `--dx:${-60 + Math.random() * 120}px;--dy:${-60 + Math.random() * 120}px;animation-delay:${-Math.random() * 20}s`;
    bokeh.appendChild(s);
  }

  const bunting = $('#bunting');
  const count = Math.max(10, Math.round(innerWidth / 70));
  for (let i = 0; i < count; i++) {
    const sag = Math.sin((i / (count - 1)) * Math.PI) * 30;
    const flag = document.createElement('div');
    flag.className = 'flag';
    flag.style.cssText = `background:${PALETTE[i % PALETTE.length]};top:${sag}px;animation-delay:${-i * 0.3}s`;
    bunting.appendChild(flag);
    if (i < count - 1) {
      const bulb = document.createElement('div');
      const c = pick(['#fff3b0', '#ffd0e0', '#c8f4ff']);
      bulb.className = 'bulb';
      bulb.style.cssText = `background:${c};box-shadow:0 0 10px 3px ${c};top:${sag + 4}px;animation-delay:${-Math.random() * 2}s`;
      bunting.appendChild(bulb);
    }
  }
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
      color: pick(['#ffd86b', '#ff8fb1', '#9be7ff', '#b5ff9b', '#c9a0ff', '#ffffff']),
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
  h.textContent = pick(['💖', '💗', '💛', '🤍', '💜', '✨']);
  h.style.left = Math.random() * 96 + 'vw';
  h.style.setProperty('--size', 14 + Math.random() * 18 + 'px');
  h.style.setProperty('--dur', 9 + Math.random() * 6 + 's');
  h.style.setProperty('--dx', -40 + Math.random() * 80 + 'px');
  document.body.appendChild(h);
  setTimeout(() => h.remove(), 16000);
}

function loadAudio() {
  const make = (src, loop = false) => {
    if (!src) return null;
    const a = new Audio(src);
    a.preload = 'auto';
    a.loop = loop;
    return a;
  };
  audio.song = make(state.cfg.song);
  audio.cheer = make(state.cfg.cheer);
  audio.letter = make(state.cfg.letterMusic, true);
  if (audio.song) {
    audio.song.addEventListener('timeupdate', syncLyrics);
    audio.song.addEventListener('ended', () => $('#to-letter').classList.add('pulse'));
  }
}

function play(a, volume = 1) {
  if (!a) return;
  a.muted = state.muted;
  a.volume = volume;
  a.currentTime = 0;
  a.play().catch(() => {});
}

function fade(a, to, ms, then) {
  if (!a) return;
  const from = a.volume;
  const start = performance.now();
  (function step(now) {
    const t = Math.min(1, (now - start) / ms);
    a.volume = Math.min(1, Math.max(0, from + (to - from) * t));
    if (t < 1) requestAnimationFrame(step);
    else if (then) then();
  })(start);
}

function stopAll(except) {
  for (const a of Object.values(audio)) {
    if (a && a !== except && !a.paused) fade(a, 0, 800, () => a.pause());
  }
}

function syncLyrics() {
  const t = audio.song.currentTime;
  const lines = state.cfg.lyrics || [];
  let line = '🎶';
  for (const [at, text] of lines) if (t >= at) line = text.replace('{name}', state.name);
  const el = $('#lyric-line');
  if (el.textContent !== line) {
    el.textContent = line;
    el.classList.remove('sing');
    void el.offsetWidth;
    el.classList.add('sing');
  }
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
  stopMic();
  $('#cake').classList.add('all-out');
  hint('Yaaay! 🎉👏');
  play(audio.cheer, 0.9);
  burst(220, true);
  setTimeout(() => goTo('party', centerOf($('#cake'))).then(startParty), 1700);
}

function tapBlow() {
  if (state.blowing || state.celebrated) return;
  state.blowing = true;
  stopMic();
  hint('Whooosh… 🌬️');
  litCandles().forEach((c, i) => {
    c.style.setProperty('--lean', '-40deg');
    c.style.setProperty('--size', '0.75');
    setTimeout(() => extinguish(c), 300 + i * 170);
  });
}

async function micBlow() {
  if (state.mic || state.celebrated) return;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch {
    hint('Mic not available. Tap the cake to blow instead 🎂');
    return;
  }

  const ac = new (window.AudioContext || window.webkitAudioContext)();
  const analyser = ac.createAnalyser();
  analyser.fftSize = 1024;
  ac.createMediaStreamSource(stream).connect(analyser);
  state.mic = { stream, ac };

  const buf = new Float32Array(analyser.fftSize);
  const start = performance.now();
  let last = start, baseline = 0, samples = 0, sustained = 0;
  hint('Listening… now blow on the candles! 🌬️');
  $('#mic-btn').textContent = '🎤 Listening…';

  function tick(now) {
    if (!state.mic) return;
    analyser.getFloatTimeDomainData(buf);
    let sum = 0;
    for (const v of buf) sum += v * v;
    const rms = Math.sqrt(sum / buf.length);
    const dt = now - last;
    last = now;

    if (now - start < 700) {
      baseline += rms;
      samples++;
      return requestAnimationFrame(tick);
    }

    const threshold = Math.max(0.05, (baseline / samples) * 4);
    const level = Math.min(1, rms / (threshold * 2));
    for (const c of litCandles()) {
      c.style.setProperty('--lean', `${-level * 50}deg`);
      c.style.setProperty('--size', String(1 - level * 0.45));
    }

    if (rms > threshold) {
      sustained += dt;
      if (sustained > 200) {
        sustained = 0;
        const lit = litCandles();
        if (lit.length) extinguish(pick(lit));
      }
    } else {
      sustained = Math.max(0, sustained - dt);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function stopMic() {
  if (!state.mic) return;
  state.mic.stream.getTracks().forEach((t) => t.stop());
  state.mic.ac.close();
  state.mic = null;
  $('#mic-btn').textContent = '🎤 Blow into your mic';
}

function buildGallery() {
  const gallery = $('#gallery');
  gallery.replaceChildren();
  (state.cfg.gifs || []).forEach((gif, i) => {
    const fig = document.createElement('figure');
    fig.className = 'polaroid';
    fig.style.setProperty('--tilt', `${(i % 2 ? 1 : -1) * (2 + Math.random() * 3)}deg`);
    fig.style.setProperty('--delay', `${0.4 + i * 0.25}s`);

    const video = document.createElement('video');
    video.src = `https://media.giphy.com/media/${gif.id}/giphy.mp4`;
    video.autoplay = video.loop = video.muted = video.playsInline = true;
    video.addEventListener('error', () => {
      const img = document.createElement('img');
      img.src = `https://media.giphy.com/media/${gif.id}/giphy.gif`;
      img.alt = gif.caption || '';
      video.replaceWith(img);
    });

    const cap = document.createElement('figcaption');
    cap.textContent = gif.caption || '';
    fig.append(video, cap);
    gallery.appendChild(fig);
  });
}

function startParty() {
  buildGallery();
  stopAll(audio.song);
  play(audio.song, 1);
  burst(300);
  launchBalloons(18);
  clearInterval(state.confettiTimer);
  state.confettiTimer = setInterval(() => burst(45), 3500);
  if (!audio.song) $('#to-letter').classList.add('pulse');
}

function openLetter(e) {
  clearInterval(state.confettiTimer);
  pieces = [];
  stopAll(audio.letter);
  goTo('letter', e && centerOf(e.currentTarget)).then(() => {
    showPage(0);
    if (audio.letter) {
      audio.letter.muted = state.muted;
      audio.letter.volume = 0;
      audio.letter.play().catch(() => {});
      fade(audio.letter, 0.55, 2500);
    }
    clearInterval(state.heartTimer);
    state.heartTimer = setInterval(floatHearts, 1400);
  });
}

function backToParty(e) {
  clearInterval(state.heartTimer);
  stopAll(audio.song);
  goTo('party', e && centerOf(e.currentTarget)).then(startParty);
}

function relight(e) {
  clearInterval(state.heartTimer);
  clearInterval(state.confettiTimer);
  stopAll();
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

function buildLetter() {
  let pages = (state.cfg.pages || []).map((p) => (Array.isArray(p) ? p : [p])).filter((p) => p.length);
  if (!pages.length) pages = [['Happy birthday! 🎉']];
  const el = $('#book');
  el.replaceChildren();
  book.pages = pages.map((paras, i) => {
    const page = document.createElement('article');
    page.className = 'page';
    if (i === 0) page.appendChild(para(`Dear ${state.name},`, 'greeting'));
    paras.forEach((text) => page.appendChild(para(text)));
    if (i === pages.length - 1 && state.cfg.signoff) page.appendChild(para(state.cfg.signoff, 'signoff'));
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

function toggleSound() {
  state.muted = !state.muted;
  for (const a of Object.values(audio)) if (a) a.muted = state.muted;
  $('#sound-btn').textContent = state.muted ? '🔇' : '🔊';
  $('#sound-btn').setAttribute('aria-label', state.muted ? 'Unmute sound' : 'Mute sound');
}

async function init() {
  try {
    const res = await fetch('config.json', { cache: 'no-cache' });
    if (res.ok) state.cfg = await res.json();
  } catch {}
  state.name = state.cfg.name || state.name;
  document.querySelectorAll('[data-name]').forEach((el) => { el.textContent = state.name; });
  document.title = `Happy Birthday ${state.name}!`;
  loadAudio();
  buildLetter();
}

$('#cake').addEventListener('click', tapBlow);
$('#cake').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapBlow(); } });
$('#tap-btn').addEventListener('click', tapBlow);
$('#mic-btn').addEventListener('click', micBlow);
$('#to-letter').addEventListener('click', openLetter);
$('#replay-song').addEventListener('click', () => { play(audio.song, 1); burst(150); });
$('#back-party').addEventListener('click', backToParty);
$('#relight-btn').addEventListener('click', relight);
$('#prev-page').addEventListener('click', () => showPage(book.index - 1));
$('#next-page').addEventListener('click', () => showPage(book.index + 1));
$('#sound-btn').addEventListener('click', toggleSound);
document.addEventListener('keydown', (e) => {
  if (state.scene !== 'letter') return;
  if (e.key === 'ArrowRight') showPage(book.index + 1);
  if (e.key === 'ArrowLeft') showPage(book.index - 1);
});

decorate();
init();

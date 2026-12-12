// Drawkid – app entry: screens, input mapping and UI wiring.

import {
  PALETTE, SIZES, GROUNDS, GROUND_CYCLE_MS, DEFAULT_TOOL, DEFAULT_COLOR, DEFAULT_SIZE,
  TOOL_SWITCH_DEBOUNCE_MS, TOAST_HIDE_MS, STORAGE_KEY
} from './config.js';
import { TOOLS, TOOL_IDS, Brush, toolWidth } from './tools.js';
import { SHAPES } from './shapes.js';
import { Paper } from './paper.js';
import { Fx } from './fx.js';
import { enterLock, exitLock, installGuards, onFullscreenLost, support } from './lock.js';
import { sfx, unlockAudio, setSoundEnabled, isSoundEnabled } from './sound.js';
import { setupGate } from './gate.js';

const $ = (sel) => document.querySelector(sel);

// ---------- state ----------
const saved = loadSettings();
const state = {
  screen: 'start',
  tool: TOOL_IDS.includes(saved.tool) ? saved.tool : DEFAULT_TOOL,
  colorIndex: Number.isInteger(saved.colorIndex) ? saved.colorIndex % PALETTE.length : DEFAULT_COLOR,
  sizeIndex: Number.isInteger(saved.sizeIndex) ? Math.min(saved.sizeIndex, SIZES.length - 1) : DEFAULT_SIZE,
  lastSwitch: 0,
  pointer: null, // last paper point {x,y}
  gateOpen: false
};
setSoundEnabled(saved.sound !== false);

const color = () => PALETTE[state.colorIndex].hex;
const size = () => SIZES[state.sizeIndex].px;

// ---------- elements ----------
const startScreen = $('#start');
const drawScreen = $('#draw');
const paperEl = $('#paper');
const paper = new Paper($('#paper-canvas'));
const fx = new Fx($('#fx-canvas'));
const brush = new Brush(paper, fx, () => ({ tool: state.tool, color: color(), size: size() }));
const toast = $('#toast');

// ---------- build the rail and palette ----------
const toolsEl = $('#tools');
TOOLS.forEach((t) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tool';
  b.dataset.tool = t.id;
  b.setAttribute('aria-label', t.name);
  b.title = t.name;
  b.innerHTML = t.icon;
  b.addEventListener('click', () => setTool(t.id, true));
  toolsEl.append(b);
});

const sizesEl = $('#sizes');
SIZES.forEach((s, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'size';
  b.setAttribute('aria-label', s.label);
  b.innerHTML = `<span style="width:${s.dot}px;height:${s.dot}px"></span>`;
  b.addEventListener('click', () => setSize(i));
  sizesEl.append(b);
});

const paletteEl = $('#palette');
PALETTE.forEach((c, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'swatch';
  b.style.background = c.hex;
  b.setAttribute('aria-label', c.name);
  b.addEventListener('click', () => setColor(i));
  paletteEl.append(b);
});

// ---------- setters ----------
function setTool(id, force = false) {
  const now = performance.now();
  if (!force && now - state.lastSwitch < TOOL_SWITCH_DEBOUNCE_MS) return false;
  state.lastSwitch = now;
  state.tool = id;
  brush.reset();
  sfx.tool();
  render();
  return true;
}

function nextTool() {
  const i = TOOL_IDS.indexOf(state.tool);
  return setTool(TOOL_IDS[(i + 1) % TOOL_IDS.length]);
}

function setColor(i) {
  state.colorIndex = (i + PALETTE.length) % PALETTE.length;
  if (state.tool === 'eraser') state.tool = 'brush';
  sfx.pop();
  render();
}

function setSize(i) {
  state.sizeIndex = Math.max(0, Math.min(SIZES.length - 1, i));
  sfx.soft();
  render();
}

function render() {
  toolsEl.querySelectorAll('.tool').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === state.tool)));
  sizesEl.querySelectorAll('.size').forEach((b, i) => b.setAttribute('aria-pressed', String(i === state.sizeIndex)));
  paletteEl.querySelectorAll('.swatch').forEach((b, i) => b.setAttribute('aria-pressed', String(i === state.colorIndex)));
  $('#status-tool').textContent = TOOLS.find((t) => t.id === state.tool).name;
  $('#status-size').textContent = SIZES[state.sizeIndex].id.toUpperCase();
  $('#status-dot').style.background = state.tool === 'rainbow'
    ? 'conic-gradient(#FF6B6B, #FFD43B, #3DD598, #4DA3FF, #8C6BFF, #FF6B6B)'
    : state.tool === 'eraser' ? '#FFFFFF' : color();
  updateCursor();
  saveSettings();
}

function updateCursor() {
  const r = state.tool === 'stamp' || state.tool === 'shapes' ? size() * 0.8 + 8 : toolWidth(state.tool, size()) / 2;
  fx.setCursor({
    r,
    color: state.tool === 'rainbow' ? `hsl(${brush.hue} 90% 62%)` : color(),
    mirror: state.tool === 'mirror',
    eraser: state.tool === 'eraser'
  });
}

// ---------- screens ----------
async function start() {
  if (state.screen === 'draw') return;
  unlockAudio();
  await enterLock();
  state.screen = 'draw';
  document.body.dataset.screen = 'draw';
  startScreen.hidden = true;
  drawScreen.hidden = false;
  requestAnimationFrame(() => {
    resize();
    render();
    sfx.chime();
    fx.burst(paper.width / 2, paper.height / 2, 50);
  });
  toast.classList.remove('is-hidden');
  setTimeout(() => toast.classList.add('is-hidden'), TOAST_HIDE_MS);
  startGroundCycle();
}

async function stop() {
  await exitLock();
  showStart();
}

function showStart() {
  state.screen = 'start';
  document.body.dataset.screen = 'start';
  drawScreen.hidden = true;
  startScreen.hidden = false;
  fx.setCursor({ visible: false });
  stopGroundCycle();
  $('#start-btn').focus({ preventScroll: true });
}

function resize() {
  paper.resize();
  fx.resize(paper.width, paper.height, paper.dpr);
}
new ResizeObserver(() => { if (state.screen === 'draw') resize(); }).observe(paperEl);

// ---------- background colour cycle ----------
let groundTimer = 0;
let groundIndex = 0;
function startGroundCycle() {
  stopGroundCycle();
  groundTimer = setInterval(() => {
    groundIndex = (groundIndex + 1) % GROUNDS.length;
    document.documentElement.style.setProperty('--ground', GROUNDS[groundIndex]);
  }, GROUND_CYCLE_MS);
}
function stopGroundCycle() { clearInterval(groundTimer); }

// ---------- pointer ----------
function point(e) {
  const r = paperEl.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
const blocked = (e) => state.gateOpen || e.target.closest('.hold-exit');

paperEl.addEventListener('pointermove', (e) => {
  if (blocked(e)) return;
  const pressed = e.pointerType === 'mouse' || e.buttons > 0 || e.pressure > 0;
  const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of events.length ? events : [e]) {
    const p = point(ev);
    if (pressed) brush.move(state.pointer, p);
    state.pointer = p;
  }
  fx.setCursor({ x: state.pointer.x, y: state.pointer.y, visible: e.pointerType !== 'touch' });
  if (state.tool === 'rainbow') updateCursor();
});

paperEl.addEventListener('pointerdown', (e) => {
  if (blocked(e)) return;
  unlockAudio();
  const p = point(e);
  state.pointer = p;
  brush.tap(p);
  if (state.tool === 'stamp' || state.tool === 'shapes' || state.tool === 'fill') sfx.stamp();
});

paperEl.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse') { state.pointer = null; brush.reset(); }
});

paperEl.addEventListener('pointerleave', () => {
  state.pointer = null;
  brush.reset();
  fx.setCursor({ visible: false });
});

paperEl.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (state.gateOpen) return;
  const now = performance.now();
  if (now - state.lastSwitch < 150) return;
  state.lastSwitch = now;
  setSize(state.sizeIndex + (e.deltaY < 0 ? 1 : -1));
}, { passive: false });

// ---------- keyboard ----------
function cursorOrRandom() {
  if (state.pointer) return state.pointer;
  return { x: 80 + Math.random() * (paper.width - 160), y: 80 + Math.random() * (paper.height - 160) };
}

document.addEventListener('keydown', (e) => {
  if (state.screen === 'start') {
    if (!$('#info').hidden) {
      if (e.key === 'Escape') closeInfo();
      return;
    }
    if (e.key === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
      e.preventDefault();
      start();
    }
    return;
  }

  // drawing screen: swallow everything we can
  e.preventDefault();
  e.stopPropagation();
  if (state.gateOpen) return; // the gate is mouse/touch only, so mashing can't answer it

  const code = e.code;

  if (/^Key[A-Z]$/.test(code)) {
    if (e.repeat) return;
    setColor(code.charCodeAt(3) - 65);
    const p = cursorOrRandom();
    fx.ripple(p.x, p.y, color());
    return;
  }

  const digit = /^(Digit|Numpad)([1-9])$/.exec(code);
  if (digit) {
    if (e.repeat) return;
    const p = cursorOrRandom();
    brush.stampAt(p, SHAPES[Number(digit[2]) - 1], 34 + Math.random() * 22);
    fx.ripple(p.x, p.y, color());
    sfx.stamp();
    return;
  }

  switch (code) {
    case 'Space':
      if (!e.repeat && nextTool()) {
        const p = cursorOrRandom();
        fx.ripple(p.x, p.y, color());
      }
      return;
    case 'ArrowUp':
    case 'ArrowRight':
      if (!e.repeat) setSize(state.sizeIndex + 1);
      return;
    case 'ArrowDown':
    case 'ArrowLeft':
      if (!e.repeat) setSize(state.sizeIndex - 1);
      return;
    case 'Enter':
    case 'NumpadEnter': {
      if (e.repeat) return;
      const p = cursorOrRandom();
      brush.rainbowBurst(p);
      fx.burst(p.x, p.y, 60);
      sfx.chime();
      return;
    }
    default:
      if (!e.repeat) { fx.sprinkle(); sfx.soft(); }
  }
}, true);

document.addEventListener('keyup', (e) => { if (state.screen === 'draw') e.preventDefault(); }, true);

// ---------- start screen ----------
$('#start-btn').addEventListener('click', start);

const info = $('#info');
function openInfo() { info.hidden = false; info.querySelector('[data-close="info"]').focus(); }
function closeInfo() { info.hidden = true; $('#start-btn').focus(); }
document.querySelector('[data-open="info"]').addEventListener('click', openInfo);
info.querySelector('[data-close="info"]').addEventListener('click', closeInfo);
info.addEventListener('click', (e) => { if (e.target === info) closeInfo(); });

const note = $('#browser-note');
if (support.keyboardLock) note.textContent = 'Keyboard lock ready';

// ---------- grown-up gate ----------
const soundBtn = $('#sound-btn');
const syncSoundLabel = () => { soundBtn.textContent = `Sound: ${isSoundEnabled() ? 'on' : 'off'}`; };
syncSoundLabel();

setupGate({
  holdBtn: $('#hold-exit'),
  gate: $('#gate'),
  onOpen: () => { state.gateOpen = true; fx.setCursor({ visible: false }); },
  onClose: () => { state.gateOpen = false; },
  onAction: async (action) => {
    if (action === 'new') {
      paper.clear();
      fx.burst(paper.width / 2, paper.height / 2, 40);
    } else if (action === 'save') {
      savePicture();
    } else if (action === 'sound') {
      setSoundEnabled(!isSoundEnabled());
      syncSoundLabel();
      saveSettings();
    } else if (action === 'exit') {
      stop();
    }
  }
});

async function savePicture() {
  const blob = await paper.toBlob();
  if (!blob) return;
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const name = `drawkid-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.png`;
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// ---------- lock lifecycle ----------
installGuards();
onFullscreenLost(() => {
  // The browser left fullscreen by itself (e.g. Esc held). Drawing is kept;
  // a tap or Enter on the start screen locks again.
  exitLock();
  showStart();
});

// ---------- settings ----------
function loadSettings() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch (_) { return {}; }
}
function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      tool: state.tool, colorIndex: state.colorIndex, sizeIndex: state.sizeIndex, sound: isSoundEnabled()
    }));
  } catch (_) { /* private mode */ }
}

// ---------- offline / install ----------
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

render();

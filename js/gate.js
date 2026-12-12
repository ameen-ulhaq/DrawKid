// Grown-up exit: press-and-hold the corner lock, then answer a sum.

import { HOLD_TO_EXIT_MS, GATE_TIMEOUT_MS } from './config.js';
import { sfx } from './sound.js';

/**
 * @param {{
 *   holdBtn: HTMLElement, gate: HTMLElement,
 *   onOpen: () => void, onClose: () => void,
 *   onAction: (action: string) => void
 * }} o
 */
export function setupGate({ holdBtn, gate, onOpen, onClose, onAction }) {
  const qEl = gate.querySelector('#question');
  const answersEl = gate.querySelector('#answers');
  const stepQ = gate.querySelector('#gate-question');
  const stepMenu = gate.querySelector('#gate-menu');
  let timer = 0;

  // ---- press and hold ----
  let holdStart = 0;
  let holdRaf = 0;

  const setProgress = (p) => holdBtn.style.setProperty('--p', String(p));
  const cancelHold = () => {
    holdStart = 0;
    cancelAnimationFrame(holdRaf);
    setProgress(0);
  };
  const step = () => {
    if (!holdStart) return;
    const p = Math.min(1, (performance.now() - holdStart) / HOLD_TO_EXIT_MS);
    setProgress(p);
    if (p >= 1) { cancelHold(); open(); return; }
    holdRaf = requestAnimationFrame(step);
  };

  holdBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    holdBtn.setPointerCapture?.(e.pointerId);
    holdStart = performance.now();
    holdRaf = requestAnimationFrame(step);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => holdBtn.addEventListener(t, cancelHold));
  holdBtn.addEventListener('click', (e) => e.preventDefault()); // a quick tap does nothing

  // ---- the question ----
  function newQuestion() {
    const a = 2 + Math.floor(Math.random() * 6);
    const b = 2 + Math.floor(Math.random() * 6);
    const answer = a + b;
    const options = new Set([answer]);
    while (options.size < 4) {
      const n = answer + Math.floor(Math.random() * 9) - 4;
      if (n > 1 && n !== answer) options.add(n);
    }
    qEl.textContent = `What is ${a} + ${b}?`;
    answersEl.replaceChildren(
      ...[...options].sort(() => Math.random() - 0.5).map((n) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'answer';
        btn.textContent = String(n);
        btn.addEventListener('click', () => (n === answer ? showMenu() : wrong()));
        return btn;
      })
    );
  }

  function wrong() {
    sfx.wrong();
    answersEl.classList.remove('shake');
    void answersEl.offsetWidth;
    answersEl.classList.add('shake');
    setTimeout(newQuestion, 450);
    restartTimer();
  }

  function showMenu() {
    sfx.unlock();
    stepQ.hidden = true;
    stepMenu.hidden = false;
    stepMenu.querySelector('.menu-btn')?.focus();
    restartTimer();
  }

  function restartTimer() {
    clearTimeout(timer);
    timer = setTimeout(close, GATE_TIMEOUT_MS);
  }

  function open() {
    newQuestion();
    stepQ.hidden = false;
    stepMenu.hidden = true;
    gate.hidden = false;
    onOpen();
    restartTimer();
  }

  function close() {
    clearTimeout(timer);
    gate.hidden = true;
    onClose();
  }

  gate.querySelector('[data-close="gate"]').addEventListener('click', close);
  stepMenu.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'resume' || action === 'exit' || action === 'new') close();
    else restartTimer();
    onAction(action);
  });

  return { open, close, isOpen: () => !gate.hidden };
}

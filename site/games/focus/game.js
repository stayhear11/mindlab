import { shortPuzzleRounds } from '../../shared/difficulty.js';
import { makeQuestion } from './rules.js';
import { describeSymbol, drawSymbol } from './symbol.js';

function formatTime(tenths) {
  const minutes = Math.floor(tenths / 600);
  const seconds = String(Math.floor(tenths / 10) % 60).padStart(2, '0');
  return minutes + ':' + seconds + '.' + tenths % 10;
}

export function setupFocus(screen) {
  const root = screen.querySelector('#focus');
  const board = root.querySelector('.focus-board');
  const target = root.querySelector('.focus-target-symbol');
  const selection = root.querySelector('.focus-selection');
  const meter = root.querySelector('.focus-progress');
  const submit = root.querySelector('.focus-submit');
  const status = root.querySelector('.focus-status');
  const toast = status.querySelector('.focus-toast');
  const clock = screen.querySelector('#focus-clock');
  const title = screen.querySelector('#solo-phase');
  const progress = screen.querySelector('#solo-progress');
  const results = screen.querySelector('#solo-results');
  const summary = screen.querySelector('#solo-summary');
  const bestLabel = screen.querySelector('#solo-best');
  const recordBadge = screen.querySelector('#solo-record-badge');
  const replay = screen.querySelector('#solo-replay');

  const bestTimes = new Map();
  let question, selected, level, index, total;
  let startedAt = null, clockTimer, toastTimer;
  let playable = false, paused = false;

  function elapsed(now = performance.now()) {
    return Math.floor((now - startedAt) / 100);
  }

  function updateClock() {
    clock.value = formatTime(elapsed());
  }

  function showToast(outcome, message) {
    clearTimeout(toastTimer);
    toast.dataset.outcome = outcome;
    toast.textContent = message;
    toastTimer = setTimeout(() => { toast.textContent = ''; }, 1600);
  }

  function showSelection() {
    selection.textContent = selected.size + ' / ' + question.count + '개 선택';
    meter.max = question.count;
    meter.value = selected.size;
  }

  function showRound() {
    question = makeQuestion(index, level);
    selected = new Set();
    progress.textContent = (index + 1) + ' / ' + total;
    target.replaceChildren(drawSymbol(question.target));
    target.setAttribute('aria-label', describeSymbol(question.target));
    board.style.setProperty('--side', question.size);
    board.replaceChildren(...question.cells.map((symbol, index) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.dataset.index = index;
      tile.append(drawSymbol(symbol));
      tile.setAttribute('aria-label', (Math.floor(index / question.size) + 1) + '행 ' + (index % question.size + 1) + '열 ' + describeSymbol(symbol));
      tile.setAttribute('aria-pressed', 'false');
      return tile;
    }));
    showSelection();
  }

  function finish(duration) {
    clearInterval(clockTimer);
    startedAt = null;
    clock.value = formatTime(duration);
    root.hidden = true;
    title.textContent = '포커스 완료';
    const key = 'mindlab:focus:best-time:' + level.toLowerCase() + ':' + total;
    let best = bestTimes.get(key) ?? Infinity;
    try {
      const saved = localStorage.getItem(key);
      const value = Number(saved);
      if (saved !== null && Number.isSafeInteger(value) && value >= 0) best = Math.min(best, value);
      if (duration < best) localStorage.setItem(key, String(duration));
    } catch { /* Keep the session best when storage is unavailable. */ }
    recordBadge.hidden = duration >= best;
    best = Math.min(best, duration);
    bestTimes.set(key, best);
    summary.textContent = formatTime(duration);
    bestLabel.textContent = formatTime(best);
    results.hidden = false;
    results.append(toast);
    replay.focus({ preventScroll: true });
  }

  function acceptingInput() {
    return startedAt !== null && playable && !paused && !document.hidden;
  }

  board.addEventListener('click', event => {
    const tile = event.target.closest('button');
    if (!tile || !acceptingInput()) return;
    const cell = Number(tile.dataset.index);
    if (selected.has(cell)) selected.delete(cell);
    else if (selected.size < question.count) {
      selected.add(cell);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        tile.animate?.([{ transform: 'scale(.92)' }, { transform: 'scale(1)' }], { duration: 150, easing: 'ease-out' });
      }
    }
    tile.setAttribute('aria-pressed', String(selected.has(cell)));
    showSelection();
  });

  submit.addEventListener('click', () => {
    if (!acceptingInput()) return;
    const submittedAt = performance.now();
    if (selected.size !== question.count || [...selected].some(cell => question.cells[cell] !== question.target)) {
      showToast('error', '실패 · 다시 골라 주세요');
      return;
    }
    index++;
    if (index === total) finish(elapsed(submittedAt));
    else {
      showRound();
      title.focus({ preventScroll: true });
    }
    showToast('success', '성공');
  });

  return {
    start(difficulty) {
      clearTimeout(toastTimer);
      toast.textContent = '';
      if (toast.parentElement !== status) status.append(toast);
      index = 0;
      level = difficulty;
      total = shortPuzzleRounds[level];
      title.textContent = '같은 표적을 모두 찾으세요';
      results.hidden = true;
      root.hidden = false;
      clock.hidden = false;
      showRound();
      startedAt = performance.now();
      updateClock();
      clockTimer = setInterval(updateClock, 100);
    },
    stop() {
      clearInterval(clockTimer);
      clearTimeout(toastTimer);
      toast.textContent = '';
      startedAt = null;
      paused = false;
      clock.hidden = true;
      root.hidden = true;
      results.hidden = true;
    },
    active() { return startedAt !== null; },
    setPlayable(ready) { playable = ready; },
    setPaused(value) { paused = value; }
  };
}

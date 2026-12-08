import { shortPuzzleRounds } from '../../shared/difficulty.js';
import { createScoreboard } from '../../shared/puzzle-score.js';

const rounds = [
  [3, 3, 2400], [3, 4, 2500], [4, 4, 2600], [4, 5, 2800],
  [4, 6, 3000], [5, 6, 3200], [5, 7, 3400], [5, 8, 3600],
  [6, 9, 3800], [6, 10, 4000]
];
const hardCounts = [5, 5, 7, 8, 9, 9, 10, 11, 12, 13];
const selectionTime = 10_000;
const resultTime = 2000;

export function setupRecall(screen) {
  const root = screen.querySelector('#recall');
  const title = screen.querySelector('#solo-phase');
  const clock = screen.querySelector('#solo-clock');
  const board = root.querySelector('.recall-board');
  const hint = root.querySelector('.puzzle-hint');
  const confirm = root.querySelector('.recall-confirm');
  const score = createScoreboard(screen, 'recall', shortPuzzleRounds);
  const stages = [...root.querySelector('.recall-stages').children];
  let phase = 'idle';
  let playable = false;
  let paused = false;
  let level, roundCount;
  let round, required, remaining, stageStarted, timer;
  let targets, selected;

  function showStage(current) {
    stages.forEach((stage, index) => {
      if (index === current) stage.setAttribute('aria-current', 'step');
      else stage.removeAttribute('aria-current');
    });
  }

  function renderSelection() {
    for (const [index, tile] of [...board.children].entries()) {
      tile.setAttribute('aria-pressed', String(selected.has(index)));
    }
    hint.textContent = selected.size + ' / ' + required + '칸 선택';
    confirm.disabled = selected.size !== required;
  }

  function tick() {
    clearTimeout(timer);
    if (phase !== 'preview' && phase !== 'select' && phase !== 'feedback') return;
    const now = performance.now();
    if (stageStarted !== null) remaining = Math.max(0, remaining - (now - stageStarted));
    stageStarted = null;
    if (phase === 'select') {
      const seconds = Math.ceil(remaining / 1000);
      clock.value = seconds + '초';
      clock.classList.toggle('urgent', seconds <= 5);
    }
    if (!playable || paused || document.hidden) return;
    if (remaining > 0) {
      stageStarted = now;
      timer = setTimeout(tick, phase === 'select' ? remaining % 1000 || 1000 : remaining);
      return;
    }
    if (phase === 'feedback') {
      advance();
      return;
    }
    if (phase === 'select') {
      gradeSelection();
      return;
    }
    phase = 'select';
    remaining = selectionTime;
    clock.hidden = false;
    showStage(1);
    title.textContent = '같은 위치를 고르세요';
    for (const tile of board.children) {
      tile.classList.remove('lit');
      tile.setAttribute('aria-label', tile.dataset.label);
      tile.disabled = false;
    }
    confirm.hidden = false;
    renderSelection();
    tick();
  }

  function showRound() {
    const [size, baseCount, duration] = rounds[round];
    const count = level === 'Hard' ? hardCounts[round] : baseCount - (level === 'Easy' ? 1 : 0);
    const positions = Array.from({ length: size * size }, (_, index) => index);
    for (let index = 0; index < count; index++) {
      const other = index + Math.floor(Math.random() * (positions.length - index));
      [positions[index], positions[other]] = [positions[other], positions[index]];
    }
    targets = new Set(positions.slice(0, count));
    selected = new Set();
    required = count;
    phase = 'preview';
    clock.hidden = true;
    showStage(0);
    remaining = duration;
    stageStarted = null;
    score.showRound(round + 1);
    title.textContent = '빛나는 칸을 기억하세요';
    hint.textContent = count + '칸';
    confirm.hidden = true;
    board.style.setProperty('--columns', size);
    board.replaceChildren(...Array.from({ length: positions.length }, (_, index) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = targets.has(index) ? 'lit' : '';
      tile.disabled = true;
      tile.dataset.position = index;
      tile.dataset.label = Math.floor(index / size) + 1 + '행 ' + (index % size + 1) + '열';
      tile.setAttribute('aria-label', tile.dataset.label + (targets.has(index) ? ', 빛나는 칸' : ''));
      tile.setAttribute('aria-pressed', 'false');
      return tile;
    }));
    tick();
  }

  function acceptingInput() {
    if (phase !== 'select' || !playable || paused || document.hidden) return false;
    tick();
    return phase === 'select';
  }

  board.addEventListener('click', event => {
    const tile = event.target.closest('button');
    if (!tile || !acceptingInput()) return;
    const index = Number(tile.dataset.position);
    if (selected.has(index)) selected.delete(index);
    else if (selected.size < required) selected.add(index);
    renderSelection();
  });

  confirm.addEventListener('click', () => {
    if (acceptingInput() && selected.size === required) gradeSelection();
  });

  function gradeSelection() {
    phase = 'feedback';
    clock.hidden = true;
    showStage(2);
    let hits = 0;
    for (const [index, tile] of [...board.children].entries()) {
      const chose = selected.has(index);
      const target = targets.has(index);
      tile.disabled = true;
      if (chose && target) {
        tile.className = 'hit';
        tile.setAttribute('aria-label', tile.dataset.label + ', 정답');
        hits++;
      } else if (target) {
        tile.className = 'miss';
        tile.textContent = '○';
        tile.setAttribute('aria-label', tile.dataset.label + ', 놓친 칸');
      } else if (chose) {
        tile.className = 'wrong';
        tile.textContent = '×';
        tile.setAttribute('aria-label', tile.dataset.label + ', 잘못 고른 칸');
      }
      if (chose || target) tile.style.setProperty('--recall-delay', Math.min(index, 18) * 13 + 'ms');
    }
    if (hits === required) score.award();
    title.textContent = hits === required ? '모두 기억했어요' : required + '칸 중 ' + hits + '칸 정답';
    hint.textContent = hits === required ? '' : '○ 놓친 칸 · × 잘못 고른 칸';
    confirm.hidden = true;
    remaining = resultTime;
    stageStarted = null;
    tick();
  }

  function advance() {
    if (++round < roundCount) {
      showRound();
      title.focus({ preventScroll: true });
      return;
    }
    phase = 'finished';
    root.hidden = true;
    title.textContent = '리콜 완료';
    score.finish();
    screen.querySelector('#solo-replay').focus({ preventScroll: true });
  }

  document.addEventListener('visibilitychange', tick);

  return {
    start(difficulty = 'Normal') {
      level = difficulty;
      roundCount = score.reset(level);
      root.hidden = false;
      round = 0;
      showRound();
    },
    stop() {
      clearTimeout(timer);
      paused = false;
      phase = 'idle';
      clock.hidden = true;
      root.hidden = true;
    },
    active() { return phase !== 'idle' && phase !== 'finished'; },
    setPlayable(ready) { playable = ready; tick(); },
    setPaused(value) { paused = value; tick(); }
  };
}

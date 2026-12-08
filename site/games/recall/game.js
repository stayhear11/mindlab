import { shortPuzzleRounds } from '../../shared/difficulty.js';
import { createScoreboard } from '../../shared/puzzle-score.js';

const rounds = [
  [3, 3, 2400], [3, 4, 2500], [4, 4, 2600], [4, 5, 2800],
  [4, 6, 3000], [5, 6, 3200], [5, 7, 3400], [5, 8, 3600],
  [6, 9, 3800], [6, 10, 4000]
];
const hardCounts = [5, 5, 7, 8, 9, 9, 10, 11, 12, 13];

export function setupRecall(screen) {
  const root = screen.querySelector('#recall');
  const title = screen.querySelector('#solo-phase');
  const board = root.querySelector('.recall-board');
  const hint = root.querySelector('.puzzle-hint');
  const confirm = root.querySelector('.recall-confirm');
  const next = root.querySelector('.puzzle-next');
  const score = createScoreboard(screen, 'recall', shortPuzzleRounds);
  const stages = [...root.querySelector('.recall-stages').children];
  let phase = 'idle';
  let playable = false;
  let level, roundCount;
  let round, required, remaining, previewStarted, timer;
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
    if (phase !== 'preview') return;
    const now = performance.now();
    if (previewStarted !== null) remaining = Math.max(0, remaining - (now - previewStarted));
    previewStarted = null;
    if (!playable || document.hidden) return;
    if (remaining > 0) {
      previewStarted = now;
      timer = setTimeout(tick, remaining);
      return;
    }
    phase = 'select';
    showStage(1);
    title.textContent = '같은 위치를 고르세요';
    for (const tile of board.children) {
      tile.classList.remove('lit');
      tile.setAttribute('aria-label', tile.dataset.label);
      tile.disabled = false;
    }
    confirm.hidden = false;
    renderSelection();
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
    showStage(0);
    remaining = duration;
    previewStarted = null;
    score.showRound(round + 1);
    title.textContent = '빛나는 칸을 기억하세요';
    hint.textContent = count + '칸';
    next.hidden = true;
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

  board.addEventListener('click', event => {
    const tile = event.target.closest('button');
    if (phase !== 'select' || !playable || !tile) return;
    const index = Number(tile.dataset.position);
    if (selected.has(index)) selected.delete(index);
    else if (selected.size < required) selected.add(index);
    renderSelection();
  });

  confirm.addEventListener('click', () => {
    if (phase !== 'select' || !playable || selected.size !== required) return;
    phase = 'feedback';
    showStage(2);
    let hits = 0;
    for (const [index, tile] of [...board.children].entries()) {
      const chose = selected.has(index);
      const target = targets.has(index);
      tile.disabled = true;
      if (chose && target) {
        tile.className = 'hit';
        tile.textContent = '✓';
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
    next.textContent = round === roundCount - 1 ? '결과 보기' : '다음 문제';
    next.hidden = false;
    next.focus({ preventScroll: true });
  });

  next.addEventListener('click', () => {
    if (phase !== 'feedback') return;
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
  });

  document.addEventListener('visibilitychange', tick);

  return {
    start(difficulty = 'Normal') {
      level = difficulty;
      roundCount = score.reset(level);
      root.hidden = false;
      round = 0;
      showRound();
    },
    stop() { clearTimeout(timer); phase = 'idle'; root.hidden = true; },
    active() { return phase !== 'idle' && phase !== 'finished'; },
    setPlayable(ready) { playable = ready; tick(); }
  };
}

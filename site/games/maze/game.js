import { createPuzzleRun } from '../../shared/puzzle-run.js';
import { directions, makeMaze, questionCount } from './rules.js';

export function setupMaze(screen) {
  const root = screen.querySelector('#maze');
  const board = root.querySelector('.maze-board');
  const controls = root.querySelector('.maze-controls');
  const status = root.querySelector('.maze-status');
  const reset = root.querySelector('.maze-reset');
  const feedback = root.querySelector('.puzzle-feedback');
  let maze, current, steps, visited;
  let playable = false;

  function paint() {
    const playing = run.answering();
    for (const [index, tile] of [...board.children].entries()) {
      tile.classList.toggle('visited', visited.has(index));
      tile.classList.toggle('current', index === current);
    }
    status.textContent = steps + '번 이동 · ' + (Math.floor(current / maze.width) + 1) + '행 ' + (current % maze.width + 1) + '열';
    for (const button of controls.querySelectorAll('[data-direction]')) {
      const blocked = maze.passages[current][button.dataset.direction] === undefined;
      button.setAttribute('aria-disabled', String(!playing || blocked));
    }
    reset.disabled = !playing || steps === 0;
  }

  function resetPosition() {
    current = maze.start;
    steps = 0;
    visited = new Set([current]);
    paint();
  }

  const run = createPuzzleRun(screen, root, {
    gameId: 'maze', name: '메이즈', total: questionCount,
    render(index, title, level) {
      maze = makeMaze(index, level);
      title.textContent = '출구까지 가장 짧게 이동하세요';
      board.style.setProperty('--columns', maze.width);
      board.style.setProperty('--rows', maze.height);
      board.setAttribute('aria-label', maze.height + '행 ' + maze.width + '열 미로. 출구는 오른쪽 아래');
      board.replaceChildren(...maze.passages.map((links, index) => {
        const tile = document.createElement('span');
        tile.dataset.cell = index;
        for (const dir of directions) tile.classList.toggle('wall-' + dir.name, links[dir.name] === undefined);
        if (index === maze.start) tile.classList.add('maze-start');
        if (index === maze.exit) {
          tile.classList.add('maze-exit');
          tile.textContent = '⚑';
        }
        return tile;
      }));
      feedback.hidden = true;
      resetPosition();
    }
  });

  function move(next) {
    if (!run.answering() || !playable || next === undefined || !Object.values(maze.passages[current]).includes(next)) return;
    current = next;
    visited.add(current);
    steps++;
    if (current === maze.exit) {
      const minimum = maze.shortest.length - 1;
      const optimal = steps === minimum;
      feedback.textContent = optimal
        ? '최단 경로! ' + steps + '번 만에 도착했어요.'
        : steps + '번 만에 도착했어요. 보라색으로 표시한 최단 경로는 ' + minimum + '번이에요.';
      feedback.hidden = false;
      if (!optimal) {
        for (const index of maze.shortest) board.children[index].classList.add('shortest');
      }
      run.complete(optimal);
    }
    paint();
  }

  board.addEventListener('click', event => {
    const tile = event.target.closest('[data-cell]');
    if (tile) move(Number(tile.dataset.cell));
  });
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-direction]');
    if (button && run.answering()) move(maze.passages[current][button.dataset.direction]);
  });
  screen.addEventListener('keydown', event => {
    if (!run.answering() || !playable || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = directions.find(item => item.key === event.key);
    if (!direction) return;
    event.preventDefault();
    move(maze.passages[current][direction.name]);
  });
  reset.addEventListener('click', () => {
    if (!run.answering()) return;
    resetPosition();
    board.focus({ preventScroll: true });
  });

  return { ...run, setPlayable(ready) { playable = ready; } };
}

import { createPuzzleRun } from '../../shared/puzzle-run.js';
import { directions, makeMaze, questionCount } from './rules.js';

export function setupMaze(screen) {
  const root = screen.querySelector('#maze');
  const board = root.querySelector('.maze-board');
  const status = root.querySelector('.maze-status');
  const reset = root.querySelector('.maze-reset');
  const feedback = root.querySelector('.puzzle-feedback');
  const pawn = document.createElement('span');
  pawn.className = 'maze-pawn';
  pawn.setAttribute('aria-hidden', 'true');
  let maze, current, steps, drag;
  let suppressClick = false;

  function paint() {
    const playing = run.answering();
    const neighbors = Object.values(maze.passages[current]);
    for (const [index, tile] of [...board.children].entries()) {
      tile.disabled = !playing || (index !== current && !neighbors.includes(index));
    }
    board.children[current].append(pawn);
    status.textContent = steps + '번 이동 · ' + (Math.floor(current / maze.width) + 1) + '행 ' + (current % maze.width + 1) + '열';
    reset.disabled = !playing || steps === 0;
  }

  function resetPosition() {
    board.classList.remove('maze-arrived');
    reset.hidden = false;
    current = maze.start;
    steps = 0;
    board.querySelectorAll('.maze-line').forEach(line => line.remove());
    paint();
  }

  const run = createPuzzleRun(screen, root, {
    gameId: 'maze', name: '메이즈', total: questionCount,
    roundSeconds: 60,
    onTimeout() {
      feedback.textContent = '시간 초과! 보라색 선이 최단 경로예요.';
      finishRound(false);
      paint();
    },
    render(index, title, level) {
      drag = null;
      maze = makeMaze(index, level);
      title.textContent = '출구까지 가장 짧게 이동하세요';
      board.style.setProperty('--columns', maze.width);
      board.style.setProperty('--rows', maze.height);
      board.setAttribute('aria-label', maze.height + '행 ' + maze.width + '열 미로. 출구는 오른쪽 아래');
      board.replaceChildren(...maze.passages.map((links, index) => {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.setAttribute('aria-label', (Math.floor(index / maze.width) + 1) + '행 ' + (index % maze.width + 1) + '열' +
          (index === maze.exit ? ' 출구' : index === maze.start ? ' 출발점' : ''));
        tile.dataset.cell = index;
        for (const dir of directions) tile.classList.toggle('wall-' + dir.name, links[dir.name] === undefined);
        if (index === maze.start) tile.classList.add('maze-start');
        if (index === maze.exit) {
          tile.classList.add('maze-exit');
          const flag = document.createElement('span');
          flag.className = 'maze-flag';
          flag.setAttribute('aria-hidden', 'true');
          tile.append(flag);
        }
        return tile;
      }));
      feedback.hidden = true;
      resetPosition();
    }
  });

  function drawStep(from, to, trail, delay = 0) {
    const direction = directions.find(dir => maze.passages[from][dir.name] === to);
    for (const [cell, edge] of [[from, direction.name], [to, direction.opposite]]) {
      const tile = board.children[cell];
      const className = trail + ' line-' + edge;
      if (tile.querySelector('.' + trail + '.line-' + edge)) continue;
      const line = document.createElement('span');
      line.className = 'maze-line ' + className;
      line.style.setProperty('--maze-delay', delay + 'ms');
      line.setAttribute('aria-hidden', 'true');
      tile.append(line);
    }
  }

  function finishRound(optimal) {
    feedback.hidden = false;
    if (!optimal) {
      for (const [index, cell] of maze.shortest.slice(1).entries()) {
        drawStep(maze.shortest[index], cell, 'shortest-line', Math.min(index, 24) * 30);
      }
    }
    run.complete(optimal);
    reset.hidden = true;
  }

  function move(next) {
    if (!run.acceptingInput() || !Object.values(maze.passages[current]).includes(next)) return false;
    drawStep(current, next, 'player-line');
    current = next;
    steps++;
    if (current === maze.exit) {
      const minimum = maze.shortest.length - 1;
      const optimal = steps === minimum;
      feedback.textContent = optimal
        ? '최단 경로! ' + steps + '번 만에 도착했어요.'
        : steps + '번 만에 도착했어요. 보라색 선이 최단 경로 ' + minimum + '번이에요.';
      finishRound(optimal);
      board.classList.add('maze-arrived');
    }
    paint();
    return true;
  }

  board.addEventListener('click', event => {
    if (suppressClick && event.detail > 0) return;
    const tile = event.target.closest('[data-cell]');
    if (!tile || tile.disabled) return;
    if (move(Number(tile.dataset.cell)) && event.detail === 0 && run.answering()) {
      board.querySelector('button:enabled:not(:has(.maze-pawn))')?.focus({ preventScroll: true });
    }
  });

  board.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !run.acceptingInput()) return;
    suppressClick = false;
    const tile = event.target.closest('[data-cell]');
    if (!tile || tile.disabled) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, cell: Number(tile.dataset.cell), active: false, following: true };
  });

  function followPointer(event) {
    if (!drag || drag.id !== event.pointerId || !run.acceptingInput()) return;
    const distance = Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
    if (!drag.active) {
      if (distance < 6) return;
      drag.active = true;
      suppressClick = true;
      if (event.type === 'pointermove') board.setPointerCapture(event.pointerId);
      if (drag.cell !== current) drag.following = move(drag.cell);
      if (!run.answering()) return;
    }

    const rect = board.getBoundingClientRect();
    const tileWidth = board.clientWidth / maze.width;
    const tileHeight = board.clientHeight / maze.height;
    const samples = Math.max(1, Math.ceil(distance / (Math.min(tileWidth, tileHeight) / 4)));
    for (let i = 1; i <= samples && run.answering(); i++) {
      const x = drag.x + (event.clientX - drag.x) * i / samples;
      const y = drag.y + (event.clientY - drag.y) * i / samples;
      const column = Math.floor((x - rect.left - board.clientLeft) / tileWidth);
      const row = Math.floor((y - rect.top - board.clientTop) / tileHeight);
      const cell = column >= 0 && column < maze.width && row >= 0 && row < maze.height
        ? row * maze.width + column : -1;
      if (cell === current) drag.following = true;
      else if (drag.following) drag.following = move(cell);
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
  }

  board.addEventListener('pointermove', followPointer);
  board.addEventListener('pointerup', event => {
    followPointer(event);
    if (drag?.id === event.pointerId) drag = null;
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    board.addEventListener(type, event => {
      if (event.type === 'lostpointercapture' && event.target !== board) return;
      if (drag?.id === event.pointerId) drag = null;
    });
  }

  reset.addEventListener('click', () => {
    if (!run.acceptingInput()) return;
    resetPosition();
    board.focus({ preventScroll: true });
  });

  return {
    ...run,
    stop() { drag = null; run.stop(); },
    setPlayable(ready) {
      run.setPlayable(ready);
      if (!ready) drag = null;
    }
  };
}

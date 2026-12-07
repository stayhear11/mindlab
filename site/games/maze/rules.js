import { shuffle } from '../../shared/puzzle-run.js';

export const directions = [
  {name: 'up', key: 'ArrowUp', opposite: 'down', dx: 0, dy: -1},
  {name: 'right', key: 'ArrowRight', opposite: 'left', dx: 1, dy: 0},
  {name: 'down', key: 'ArrowDown', opposite: 'up', dx: 0, dy: 1},
  {name: 'left', key: 'ArrowLeft', opposite: 'right', dx: -1, dy: 0}
];
const rounds = [[5, 4, 3], [5, 5, 4], [6, 5, 4], [7, 5, 5], [7, 6, 6], [8, 6, 7]];
export const questionCount = rounds.length;

function neighbors(cell, width, height) {
  const x = cell % width;
  const y = Math.floor(cell / width);
  return directions
    .map(direction => ({...direction, x: x + direction.dx, y: y + direction.dy}))
    .filter(({x, y}) => x >= 0 && y >= 0 && x < width && y < height)
    .map(({name, opposite, x, y}) => ({name, opposite, index: y * width + x}));
}

export function shortestPath(passages, start, exit) {
  const queue = [start];
  const previous = new Map([[start, null]]);
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i];
    if (cell === exit) break;
    for (const next of Object.values(passages[cell])) {
      if (previous.has(next)) continue;
      previous.set(next, cell);
      queue.push(next);
    }
  }
  if (!previous.has(exit)) return [];
  const path = [];
  for (let cell = exit; cell !== null; cell = previous.get(cell)) path.push(cell);
  return path.reverse();
}

export function makeMaze(index, level = 'Normal') {
  const [baseWidth, baseHeight, extra] = rounds[index];
  const width = baseWidth + (level === 'Hard' ? 3 : level === 'Easy' ? -1 : 0);
  const height = baseHeight + (level === 'Hard' ? 2 : level === 'Easy' ? -1 : 0);
  const passages = Array.from({ length: width * height }, () => ({}));
  const start = 0;
  const exit = passages.length - 1;
  function connect(from, to) {
    passages[from][to.name] = to.index;
    passages[to.index][to.opposite] = from;
  }

  const visited = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const from = stack.at(-1);
    const options = neighbors(from, width, height).filter(to => !visited.has(to.index));
    if (!options.length) { stack.pop(); continue; }
    const to = options[Math.floor(Math.random() * options.length)];
    connect(from, to);
    visited.add(to.index);
    stack.push(to.index);
  }

  const walls = passages.flatMap((links, from) => neighbors(from, width, height)
    .filter(to => to.index > from && links[to.name] === undefined)
    .map(to => ({from, to})));
  for (const {from, to} of shuffle(walls).slice(0, level === 'Hard' ? extra * 2 : level === 'Easy' ? 1 : extra)) connect(from, to);

  return { width, height, start, exit, passages, shortest: shortestPath(passages, start, exit) };
}

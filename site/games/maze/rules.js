import { shuffle } from '../../shared/puzzle-run.js';

export const directions = [
  {name: 'up', opposite: 'down', dx: 0, dy: -1},
  {name: 'right', opposite: 'left', dx: 1, dy: 0},
  {name: 'down', opposite: 'up', dx: 0, dy: 1},
  {name: 'left', opposite: 'right', dx: -1, dy: 0}
];
const settings = {
  Easy: { size: 5, min: 8, max: 12, shortcuts: 1 },
  Normal: { size: 7, min: 14, max: 20, shortcuts: 4 },
  Hard: { size: 9, min: 22, max: 28, shortcuts: 7 }
};
export const questionCount = 6;

function neighbors(cell, width, height) {
  const x = cell % width;
  const y = Math.floor(cell / width);
  return directions
    .map(direction => ({...direction, x: x + direction.dx, y: y + direction.dy}))
    .filter(({x, y}) => x >= 0 && y >= 0 && x < width && y < height)
    .map(({name, opposite, x, y}) => ({name, opposite, index: y * width + x}));
}

export function shortestPath(passages, start, exit, blocked = []) {
  const [from, to] = blocked;
  const queue = [start];
  const previous = new Map([[start, null]]);
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i];
    if (cell === exit) break;
    for (const next of Object.values(passages[cell])) {
      if (previous.has(next) || (cell === from && next === to) || (cell === to && next === from)) continue;
      previous.set(next, cell);
      queue.push(next);
    }
  }
  if (!previous.has(exit)) return [];
  const path = [];
  for (let cell = exit; cell !== null; cell = previous.get(cell)) path.push(cell);
  return path.reverse();
}

function generateMaze(size, shortcuts, random) {
  const width = size;
  const height = size;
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
    const to = options[Math.floor(random() * options.length)];
    connect(from, to);
    visited.add(to.index);
    stack.push(to.index);
  }

  const walls = passages.flatMap((links, from) => neighbors(from, width, height)
    .filter(to => to.index > from && links[to.name] === undefined)
    .map(to => ({from, to})));
  for (const {from, to} of shuffle(walls, random).slice(0, shortcuts)) connect(from, to);

  return { width, height, start, exit, passages, shortest: shortestPath(passages, start, exit) };
}


function meetsDifficulty(maze, { min, max }, level) {
  const { shortest, passages, start, exit, width } = maze;
  const length = shortest.length - 1;
  if (length < min || length > max) return false;
  if (level === 'Easy') return true;

  const hasAlternative = shortest.slice(1).some((cell, index) =>
    shortestPath(passages, start, exit, [shortest[index], cell]).length > 0);
  if (!hasAlternative || level === 'Normal') return hasAlternative;

  const distanceToCorner = cell => width - 1 - cell % width + width - 1 - Math.floor(cell / width);
  return shortest.slice(0, -1).some((cell, index) => Object.values(passages[cell]).some(next =>
    next !== shortest[index + 1] && distanceToCorner(next) < distanceToCorner(cell) &&
    shortestPath(passages, next, exit).length > length - index));
}

function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function makeMaze(index, level = 'Normal') {
  const config = settings[level];
  const shortcuts = config.shortcuts + (level === 'Easy' ? 0 : Math.floor(index / 3));
  for (let attempt = 0; attempt < 40; attempt++) {
    const maze = generateMaze(config.size, shortcuts, Math.random);
    if (meetsDifficulty(maze, config, level)) return maze;
  }

  // Prevalidated seeds keep the difficulty guarantees if random attempts are exhausted.
  const fallback = { Easy: 1, Normal: 2, Hard: 5 };
  return generateMaze(config.size, config.shortcuts, seededRandom(fallback[level]));
}

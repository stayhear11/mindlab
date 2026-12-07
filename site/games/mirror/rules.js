import { shuffle } from '../../shared/puzzle-run.js';

export const questionCount = 10;
const key = cells => [...cells].sort((a, b) => a - b).join(',');

function transform(cells, size, operation) {
  return cells.map(cell => {
    const [x, y] = operation(cell % size, Math.floor(cell / size));
    return y * size + x;
  });
}

export function reflect(cells, size, axis) {
  return transform(cells, size, (x, y) => axis === 'vertical' ? [size - 1 - x, y] : [x, size - 1 - y]);
}

function rotate(cells, size) {
  return transform(cells, size, (x, y) => [size - 1 - y, x]);
}

function variants(source, size) {
  const shapes = [];
  let rotated = source;
  for (let i = 0; i < 4; i++) {
    shapes.push(rotated, reflect(rotated, size, 'vertical'));
    rotated = rotate(rotated, size);
  }
  return shapes;
}

function draw(size, count) {
  const center = Math.floor(size / 2);
  const cells = new Set([center * size + center]);
  while (cells.size < count) {
    const neighbors = new Set();
    for (const cell of cells) {
      const x = cell % size;
      const y = Math.floor(cell / size);
      if (x > 0) neighbors.add(cell - 1);
      if (x + 1 < size) neighbors.add(cell + 1);
      if (y > 0) neighbors.add(cell - size);
      if (y + 1 < size) neighbors.add(cell + size);
    }
    const open = [...neighbors].filter(cell => !cells.has(cell));
    cells.add(open[Math.floor(Math.random() * open.length)]);
  }
  return [...cells];
}

export function makeQuestion(index, level = 'Normal') {
  const size = level === 'Easy' ? 4 : level === 'Hard' ? 6 : index < 4 ? 4 : 5;
  const axis = level === 'Hard' && index >= 3 ? 'both'
    : level === 'Easy' || index < 2 || index % 2 === 0 ? 'vertical' : 'horizontal';
  const count = 4 + Math.floor(index / 2) + (level === 'Hard' ? 3 : 0);
  let source;
  let shapes;
  for (let attempt = 0; attempt < 24; attempt++) {
    source = draw(size, count);
    shapes = variants(source, size);
    if (new Set(shapes.map(key)).size === 8) break;
  }
  if (new Set(shapes.map(key)).size !== 8) {
    source = [0, size, size * 2, size * 2 + 1];
    shapes = variants(source, size);
  }
  const answer = axis === 'both' ? rotate(rotate(source, size), size) : reflect(source, size, axis);
  const alternatives = shuffle(shapes.filter(shape => key(shape) !== key(answer)));
  const traps = axis === 'both'
    ? [reflect(source, size, 'vertical'), reflect(source, size, 'horizontal')]
    : [];
  const extras = alternatives.filter(shape => !traps.some(trap => key(trap) === key(shape)));
  const options = shuffle([answer, ...traps, ...extras.slice(0, 3 - traps.length)]);
  return { size, axis, source, options, answerIndex: options.indexOf(answer) };
}

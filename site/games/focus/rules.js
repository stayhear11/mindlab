import { shuffle } from '../../shared/puzzle-run.js';

const shapes = ['circle', 'square', 'diamond', 'triangle'];
const directions = ['up', 'right', 'down', 'left'];
const fills = [false, true];
const symbolPool = shapes.flatMap(shape =>
  (shape === 'triangle' ? directions : ['up']).flatMap(direction =>
    fills.map(filled => ({ shape, direction, filled }))));

const boards = {
  Easy: [[4, 3], [4, 3], [4, 4], [4, 4], [4, 5]],
  Normal: [[5, 4], [5, 4], [5, 5], [5, 5], [6, 6], [6, 6], [6, 7], [6, 7]],
  Hard: [[6, 6], [6, 6], [6, 7], [6, 7], [7, 7], [7, 8], [7, 8], [7, 8], [7, 9], [7, 9]]
};

const randomItem = items => items[Math.floor(Math.random() * items.length)];

function makeCells(size, count, target, distractor) {
  return shuffle(Array.from({ length: size * size }, (_, index) =>
    index < count ? target : distractor(index - count)));
}

export function makeQuestion(index, level) {
  const [size, count] = boards[level][index];
  if (level === 'Hard') {
    const shape = randomItem(shapes.slice(0, 3));
    const mark = index % 2 === 0 ? 'dot' : 'line';
    const angle = Math.floor(Math.random() * 4);
    const filled = randomItem(fills);
    const target = { shape, filled, mark, angle };
    const lookalikes = [
      { ...target, filled: !filled },
      ...[0, 1, 2, 3].filter(other => other !== angle).map(other => ({ ...target, angle: other }))
    ];
    const cells = makeCells(size, count, target, index => lookalikes[index % lookalikes.length]);
    return { size, count, target, cells };
  }

  if (level === 'Easy') {
    const family = symbolPool.filter(item => item.direction === 'up' && item.filled);
    const target = randomItem(family);
    const distractors = family.filter(item => item !== target);
    return { size, count, target, cells: makeCells(size, count, target, () => randomItem(distractors)) };
  }

  const target = randomItem(symbolPool);
  const distractors = symbolPool.filter(item => item !== target);
  const lookalikes = distractors.filter(item => item.shape === target.shape);
  const closeCount = Math.floor((size * size - count) / 2);
  const cells = makeCells(size, count, target, index => randomItem(index < closeCount ? lookalikes : distractors));
  return { size, count, target, cells };
}

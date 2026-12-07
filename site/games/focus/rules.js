import { shuffle } from '../../shared/puzzle-run.js';

const symbols = [
  ['▲', '채운 위쪽 삼각형'], ['△', '빈 위쪽 삼각형'],
  ['▼', '채운 아래쪽 삼각형'], ['▽', '빈 아래쪽 삼각형'],
  ['◆', '채운 마름모'], ['◇', '빈 마름모'],
  ['■', '채운 사각형'], ['□', '빈 사각형'],
  ['●', '채운 원'], ['○', '빈 원']
];

const rounds = [
  [4, 4, 18], [4, 5, 17], [5, 5, 17], [5, 6, 16],
  [6, 6, 16], [6, 7, 15], [6, 7, 14], [6, 8, 13]
];
const hardRounds = [
  [6, 7, 13], [6, 8, 13], [7, 8, 12], [7, 9, 12],
  [7, 9, 11], [8, 10, 11], [8, 10, 10], [8, 11, 10],
  [8, 11, 9], [8, 12, 9]
];

export function makeQuestion(index, level = 'Normal') {
  const [baseSize, baseCount, baseSeconds] = (level === 'Hard' ? hardRounds : rounds)[index];
  const size = level === 'Easy' ? Math.min(5, baseSize) : baseSize;
  const count = baseCount - (level === 'Easy' ? 1 : 0);
  const seconds = baseSeconds + (level === 'Easy' ? 5 : 0);
  const target = symbols[Math.floor(Math.random() * symbols.length)];
  const paired = symbols[symbols.indexOf(target) ^ 1];
  const distractors = symbols.filter(item => item !== target);
  const lookalikes = distractors.filter(([symbol, label]) => {
    if (symbol === paired[0]) return true;
    if (symbols.indexOf(target) < 4) return label.endsWith('삼각형');
    return label.startsWith(target[1].split(' ')[0]);
  });
  const cells = shuffle(Array.from({ length: size * size }, (_, i) => {
    if (i < count) return target;
    if (level !== 'Hard' && i < count + size) return paired;
    const pool = level === 'Hard' && i < count + Math.floor((size * size - count) * 0.65)
      ? lookalikes : distractors;
    return pool[Math.floor(Math.random() * pool.length)];
  }));
  return { size, count, seconds, target, cells };
}

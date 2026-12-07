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
export const questionCount = rounds.length;

export function makeQuestion(index, level = 'Normal') {
  const [baseSize, baseCount, baseSeconds] = rounds[index];
  const size = level === 'Hard' ? baseSize + 1 : level === 'Easy' ? Math.min(5, baseSize) : baseSize;
  const count = baseCount + (level === 'Hard' ? 2 : level === 'Easy' ? -1 : 0);
  const seconds = baseSeconds + (level === 'Hard' ? -4 : level === 'Easy' ? 5 : 0);
  const target = symbols[Math.floor(Math.random() * symbols.length)];
  const paired = symbols[symbols.indexOf(target) ^ 1];
  const distractors = symbols.filter(item => item !== target);
  const cells = shuffle(Array.from({ length: size * size }, (_, i) => {
    if (i < count) return target;
    if (i < count + size * (level === 'Hard' ? 2 : 1)) return paired;
    return distractors[Math.floor(Math.random() * distractors.length)];
  }));
  return { size, count, seconds, target, cells };
}

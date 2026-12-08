import { shuffle } from '../../shared/puzzle-run.js';

export const questionCount = 10;
const key = cells => [...cells].sort((a, b) => a - b).join(',');

const moves = {
  leftRight: {
    motion: ['scaleX(-1)'],
    icon: '↔', label: '좌우 반전', title: '좌우로 뒤집으면?',
    clue: '행은 그대로, 왼쪽과 오른쪽 열을 바꿔요.',
    map: (x, y, last) => [last - x, y]
  },
  topBottom: {
    motion: ['scaleY(-1)'],
    icon: '↕', label: '상하 반전', title: '상하로 뒤집으면?',
    clue: '열은 그대로, 위쪽과 아래쪽 행을 바꿔요.',
    map: (x, y, last) => [x, last - y]
  },
  clockwise: {
    motion: ['rotate(90deg)'],
    icon: '↻', label: '시계 방향 90°', title: '시계 방향으로 90° 돌리면?',
    clue: '도형의 위쪽이 오른쪽으로 가도록 돌려요.',
    map: (x, y, last) => [last - y, x],
    traps: ['counterclockwise']
  },
  counterclockwise: {
    motion: ['rotate(-90deg)'],
    icon: '↺', label: '반시계 방향 90°', title: '반시계 방향으로 90° 돌리면?',
    clue: '도형의 위쪽이 왼쪽으로 가도록 돌려요.',
    map: (x, y, last) => [y, last - x],
    traps: ['clockwise']
  },
  halfTurn: {
    motion: ['rotate(180deg)'],
    icon: '↻', label: '180° 회전', title: '180° 돌리면?',
    clue: '도형을 반 바퀴 돌리면 위아래와 좌우가 모두 바뀌어요.',
    map: (x, y, last) => [last - x, last - y],
    traps: ['clockwise', 'counterclockwise']
  },
  clockwiseFlip: {
    motion: ['rotate(90deg)', 'scaleX(-1) rotate(90deg)'],
    icon: '↻ → ↔', label: '90° 회전 후 좌우 반전', title: '시계 방향으로 90° 돌린 뒤 좌우로 뒤집으면?',
    clue: '먼저 시계 방향으로 90° 돌린 다음, 왼쪽과 오른쪽을 바꿔요.',
    map: (x, y) => [y, x],
    traps: ['clockwise', 'leftRight']
  },
  counterclockwiseFlip: {
    motion: ['rotate(-90deg)', 'scaleX(-1) rotate(-90deg)'],
    icon: '↺ → ↔', label: '90° 회전 후 좌우 반전', title: '반시계 방향으로 90° 돌린 뒤 좌우로 뒤집으면?',
    clue: '먼저 반시계 방향으로 90° 돌린 다음, 왼쪽과 오른쪽을 바꿔요.',
    map: (x, y, last) => [last - y, last - x],
    traps: ['counterclockwise', 'leftRight']
  }
};

const rounds = {
  Easy: [
    'leftRight', 'topBottom', 'leftRight', 'topBottom', 'leftRight',
    'topBottom', 'leftRight', 'topBottom', 'leftRight', 'topBottom'
  ],
  Normal: [
    'leftRight', 'topBottom', 'clockwise', 'counterclockwise', 'leftRight',
    'counterclockwise', 'clockwise', 'topBottom', 'clockwise', 'counterclockwise'
  ],
  Hard: [
    'leftRight', 'clockwise', 'counterclockwise', 'halfTurn', 'topBottom',
    'counterclockwise', 'clockwiseFlip', 'halfTurn', 'clockwise', 'counterclockwiseFlip'
  ]
};

function variants(source, size) {
  return Object.fromEntries(Object.entries(moves).map(([name, move]) => [name, source.map(cell => {
    const [x, y] = move.map(cell % size, Math.floor(cell / size), size - 1);
    return y * size + x;
  })]));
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
  const name = (rounds[level] ?? rounds.Normal)[index];
  const move = moves[name];
  const count = 4 + Math.floor(index / 2) + (level === 'Hard' ? 3 : 0);
  let source;
  let shapes;
  for (let attempt = 0; attempt < 24; attempt++) {
    source = draw(size, count);
    shapes = variants(source, size);
    if (new Set([source, ...Object.values(shapes)].map(key)).size === 8) break;
  }
  if (new Set([source, ...Object.values(shapes)].map(key)).size !== 8) {
    source = [0, size, size * 2, size * 2 + 1];
    shapes = variants(source, size);
  }
  const answer = shapes[name];
  const traps = (move.traps ?? []).map(trap => shapes[trap]);
  const alternatives = shuffle([source, ...Object.values(shapes)].filter(shape => shape !== answer && !traps.includes(shape)));
  const options = shuffle([answer, ...traps, ...alternatives.slice(0, 3 - traps.length)]);
  return { size, move, source, options, answerIndex: options.indexOf(answer) };
}

import { shuffle } from '../../shared/puzzle-run.js';

const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const list = (length, value) => Array.from({length}, (_, i) => value(i));
const signed = value => value >= 0 ? '+' + value : '−' + Math.abs(value);

function accumulate(first, steps) {
  const values = [first];
  for (const step of steps) values.push(values.at(-1) + step);
  return values;
}

function interleave(first, second) {
  return first.flatMap((value, i) => [value, second[i]]);
}

// Original item families informed by Sun et al. (2019), doi:10.3389/fpsyg.2019.00884,
// and Loe et al. (2018), doi:10.3390/jintelligence6020020.
const families = {
  Easy: [
    () => {
      const first = randomInt(3, 24), step = randomInt(3, 9);
      return { values: list(6, i => first + i * step), hint: step + '씩 더해요.', traps: [first + 6 * step] };
    },
    () => {
      const first = randomInt(58, 96), step = randomInt(4, 10);
      return { values: list(6, i => first - i * step), hint: step + '씩 빼요.', traps: [first - 6 * step] };
    },
    () => {
      const first = randomInt(2, 7);
      return { values: list(6, i => first * 2 ** i), operation: '×2', hint: '앞의 수에 2를 곱해요.', traps: [first * 16 + 2] };
    },
    () => {
      const last = randomInt(2, 8);
      return { values: list(6, i => last * 2 ** (5 - i)), operation: '÷2', hint: '앞의 수를 2로 나눠요.', traps: [2 * last - 2] };
    },
    () => {
      const start = randomInt(2, 8);
      return { values: list(6, i => (start + i) ** 2), hint: start + '부터 연속된 정수를 하나씩 제곱해요.', traps: [(start + 6) ** 2] };
    }
  ],
  Normal: [
    () => {
      const first = randomInt(3, 12), step = randomInt(2, 5), growth = randomInt(2, 4);
      return { values: accumulate(first, list(6, i => step + i * growth)),
        hint: '더하는 수는 ' + step + '부터 시작해 매번 ' + growth + '씩 늘어요.' };
    },
    () => {
      const first = randomInt(8, 18), up = randomInt(5, 12), down = randomInt(2, up - 2);
      return { values: accumulate(first, list(6, i => i % 2 ? -down : up)),
        hint: signed(up) + '와 ' + signed(-down) + '를 번갈아 적용해요.' };
    },
    () => {
      const first = randomInt(2, 7), second = first + randomInt(2, 6);
      const values = [first, second];
      while (values.length < 7) values.push(values.at(-1) + values.at(-2));
      return { values, hint: '세 번째 수부터 앞의 두 수를 더해요.', traps: [2 * values.at(-2)] };
    },
    () => {
      const left = randomInt(3, 14), right = randomInt(38, 49), up = randomInt(2, 6), down = randomInt(3, 8);
      return { lanes: true, values: interleave(list(4, i => left + i * up), list(4, i => right - i * down)),
        hint: '홀수 번째 칸은 ' + up + '씩 늘고 짝수 번째 칸은 ' + down + '씩 줄어요.' };
    },
    () => {
      const first = randomInt(2, 5), extra = randomInt(1, 4);
      const values = [first];
      while (values.length < 7) values.push(values.at(-1) * 2 + extra);
      return { values, hint: '앞의 수를 두 배로 만든 뒤 ' + extra + '만큼 더해요.', traps: [values.at(-2) * 2, (values.at(-2) + extra) * 2] };
    }
  ],
  Hard: [
    () => {
      const first = randomInt(4, 22), step = randomInt(2, 5);
      const steps = list(6, i => step * 2 ** i);
      const values = accumulate(first, steps);
      return { values, hint: '이웃한 두 수의 차가 ' + steps.slice(0, 3).join(', ') + '처럼 두 배씩 커져요. 마지막 수에 ' + steps.at(-1) + '를 더해요.',
        traps: [values.at(-2) + 2 * steps.at(-3), values.at(-2) + steps.at(-2) * 3] };
    },
    () => {
      const first = randomInt(3, 15), step = randomInt(2, 6), growth = randomInt(1, 4), acceleration = randomInt(1, 3);
      const shifts = accumulate(growth, list(5, () => acceleration));
      const steps = accumulate(step, shifts);
      const values = accumulate(first, steps);
      return { values, hint: '먼저 이웃한 수의 차를 구해요. 그 차가 늘어나는 폭은 ' + shifts.slice(0, 3).join(', ')
        + '처럼 매번 ' + acceleration + '씩 커져요. 따라서 다음에 더할 수는 ' + steps.at(-1) + '이에요.',
        traps: [values.at(-2) + steps.at(-2) + shifts.at(-3), values.at(-2) + steps.at(-2) + growth] };
    },
    () => {
      const first = randomInt(8, 19), up = randomInt(4, 8), down = randomInt(2, 6), growth = randomInt(2, 4);
      const steps = list(7, i => i % 2 ? -(down + Math.floor(i / 2)) : up + Math.floor(i / 2) * growth);
      const values = accumulate(first, steps);
      return { values, hint: '덧셈과 뺄셈이 번갈아 나와요. 더하는 수는 ' + up + '부터 ' + growth
        + '씩, 빼는 수는 ' + down + '부터 1씩 커져요. 이번에는 ' + steps.at(-1) + '만큼 더해요.',
        traps: [values.at(-2) + steps.at(-3), values.at(-2) + steps.at(-1) - growth + 1] };
    },
    () => {
      const first = randomInt(6, 14), second = randomInt(30, 45), stride = randomInt(2, 5), growth = randomInt(2, 4);
      const odd = list(5, i => first + i * stride);
      const evenSteps = list(4, i => stride + i * growth);
      const even = accumulate(second, evenSteps);
      return { lanes: true, values: interleave(odd, even), hint: '홀수 번째와 짝수 번째 칸을 따로 보세요. 홀수 쪽은 ' + stride
        + '씩 늘어요. 짝수 쪽의 증가폭은 ' + stride + '부터 ' + growth + '씩 커져서, 다음 짝수 번째 칸에는 ' + evenSteps.at(-1) + '을 더해요.',
        traps: [even.at(-2) + stride, even.at(-2) + evenSteps.at(-2)] };
    },
    () => {
      const start = randomInt(4, 13), step = randomInt(2, 5), offset = randomInt(2, 4);
      const first = list(4, i => start + i * step);
      const second = first.map((value, i) => 2 * value + offset + i);
      return { pairs: true, values: interleave(first, second), hint: '두 칸씩 묶으세요. 각 묶음의 첫 수는 ' + step
        + '씩 늘어요. 둘째 수는 첫 수의 두 배에 ' + offset + '부터 1씩 늘어나는 수를 더해 만들어요.',
        traps: [first.at(-1) * 2 + offset, first.at(-1) * 2 + offset + 2] };
    }
  ]
};

export const questionCount = 10;

export function makeQuestion(index, level = 'Normal') {
  const pool = families[level];
  const {values, hint, traps = [], lanes, pairs, operation} = pool[index % pool.length]();
  const answer = values.at(-1);
  const terms = values.slice(0, -1);
  const last = terms.at(-1), previous = terms.at(-2);
  const delta = last - previous, priorDelta = previous - terms.at(-3);
  const guesses = [...traps, last + delta, last + priorDelta, last + 2 * delta,
    answer - 1, answer + 1, answer - 2, answer + 2, answer - 3, answer + 3];
  const optionCount = level === 'Hard' ? 6 : 4;
  const options = shuffle([...new Set([answer, ...guesses])].slice(0, optionCount));
  const diagram = lanes ? ['홀수 자리', '짝수 자리'].map((label, parity) =>
    label + '  ' + values.filter((_, i) => i % 2 === parity).join(' → '))
    : pairs ? values.filter((_, i) => i % 2 === 0).map((value, i) => value + ' → ' + values[2 * i + 1])
    : [operation ? '연산' : '이웃한 수의 차', ...values.slice(1).map((value, i) => operation ?? signed(value - values[i]))];
  return { terms, explanation: hint, options, answer, diagram };
}

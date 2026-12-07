const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const signed = number => number >= 0 ? '+' + number : '−' + Math.abs(number);

function generate(first, step) {
  const terms = [first];
  for (let index = 1; index <= 5; index++) terms.push(step(terms[index - 1], index, terms));
  return terms;
}

const rules = [
  () => {
    const step = randomInt(2, 9);
    return [generate(randomInt(1, 16), value => value + step), '앞의 수에 ' + step + '씩 더해요.', step];
  },
  () => {
    const step = randomInt(3, 10);
    return [generate(randomInt(55, 85), value => value - step), '앞의 수에서 ' + step + '씩 빼요.', step];
  },
  () => {
    const factor = randomInt(2, 3);
    return [generate(randomInt(2, 4), value => value * factor), '매번 앞의 수를 ' + factor + '배 해요.', factor];
  },
  () => {
    const change = randomInt(1, 4);
    const first = randomInt(2, 6);
    return [generate(randomInt(2, 9), (value, i) => value + first + (i - 1) * change), '더하는 수가 ' + first + '부터 매번 ' + change + '씩 커져요.', change];
  },
  () => {
    const start = randomInt(2, 9);
    return [generate(start ** 2, (_, i) => (start + i) ** 2), start + '부터 연속된 정수를 하나씩 제곱해요.', start];
  },
  () => {
    const up = randomInt(4, 11);
    const down = randomInt(1, up - 2);
    return [generate(randomInt(3, 20), (value, i) => i % 2 ? value + up : value - down), signed(up) + ', ' + signed(-down) + ' 순서로 번갈아 계산해요.', down];
  },
  () => {
    const start = randomInt(2, 7);
    const second = start + randomInt(1, 5);
    return [generate(start, (value, i, terms) => i === 1 ? second : value + terms[i - 2]), '세 번째부터 바로 앞의 두 수를 더해요.', second];
  },
  () => {
    const extra = randomInt(1, 6);
    return [generate(randomInt(2, 8), value => value * 2 + extra), '앞의 수를 두 배로 만든 뒤 ' + extra + '만큼 더해요.', extra];
  },
  () => {
    const first = randomInt(6, 18);
    const second = randomInt(30, 50);
    const down = randomInt(2, 5);
    const up = randomInt(2, 6);
    return [generate(first, (_, i) => i % 2 ? second + ((i - 1) / 2) * up : first - i / 2 * down), '홀수 번째 칸은 ' + down + '씩 줄고 짝수 번째 칸은 ' + up + '씩 늘어요.', up];
  },
  () => {
    const anchor = randomInt(12, 25);
    const gap = randomInt(2, 6);
    return [generate(anchor, (_, i) => anchor + (i % 2 ? -1 : 1) * i * gap), '첫 수(' + anchor + ')에서 빼기와 더하기를 번갈아 하고, 차이는 매번 ' + gap + '씩 커져요.', gap];
  }
];

const hardRules = [
  () => {
    const seed = randomInt(2, 7);
    const factor = randomInt(2, 3);
    return [generate(seed, (value, i) => value + factor * i * i), '연속된 제곱수에 ' + factor + '배를 한 값을 차례로 더해요.', factor];
  },
  () => {
    const seed = randomInt(2, 5);
    const delta = randomInt(2, 6);
    return [generate(seed, (value, i) => i % 2 ? value * 2 + i : value - delta + i), '한 번은 두 배를 하고 한 번은 ' + delta + '만큼 빼요. 두 경우 모두 몇 번째 이동인지도 더해요.', delta];
  },
  () => {
    const seed = randomInt(3, 8);
    const add = randomInt(2, 5);
    return [generate(seed, (value, i, terms) => i === 1 ? seed + add : value + terms[i - 2] + i), '세 번째 수부터 앞의 두 수의 합에 몇 번째 이동인지 더해요.', add];
  }
];

export const questionCount = rules.length;

export function makeQuestion(index, level = 'Normal') {
  const rule = level === 'Easy' ? rules[index % 5]
    : level === 'Hard' ? [...rules.slice(5), ...hardRules][index % 8]
    : rules[index];
  const [terms, explanation, offset] = rule();
  const answer = terms.pop();
  const previous = terms.at(-1);
  const difference = previous - terms.at(-2);
  const candidates = [previous + difference, answer + offset, answer - offset, answer - 1, answer + 1, answer + 2];
  const options = [...new Set([answer, ...candidates])].slice(0, 4);
  for (let i = options.length - 1; i > 0; i--) {
    const other = randomInt(0, i);
    [options[i], options[other]] = [options[other], options[i]];
  }
  return { terms, explanation, options, answer };
}

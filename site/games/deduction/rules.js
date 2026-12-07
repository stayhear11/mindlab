import { shuffle } from '../../shared/puzzle-run.js';

const names = ['하루', '소라', '유나', '준호', '다온', '민재', '보라', '시온'];

function permutations(names) {
  if (!names.length) return [[]];
  return names.flatMap((name, i) =>
    permutations(names.filter((_, j) => i !== j)).map(rest => [name, ...rest]));
}

export function makeQuestion(index, level = 'Normal') {
  const count = level === 'Easy' ? 3 : level === 'Hard' ? (index < 4 ? 6 : 7) : index < 2 ? 3 : 4;
  const options = shuffle(names).slice(0, count);
  const answer = shuffle(options);
  const clues = [];
  const precedenceClues = [];
  for (const [i, name] of answer.entries()) {
    const hasFinalConsonant = (name.charCodeAt(name.length - 1) - 0xac00) % 28 !== 0;
    const subject = name + (hasFinalConsonant ? '은' : '는');
    for (const [j, other] of answer.entries()) {
      if (i === j) continue;
      if (j > i) {
        (level === 'Hard' ? precedenceClues : clues).push({
          text: subject + ' ' + other + '보다 앞에 있어요.',
          matches: order => order.indexOf(name) < order.indexOf(other)
        });
      }
      if (level !== 'Easy' && level !== 'Hard' && index >= 2 && j === i + 1) {
        clues.push({
          text: subject + ' ' + other + ' 바로 앞에 있어요.',
          matches: order => order.indexOf(name) + 1 === order.indexOf(other)
        });
      }
      if (level === 'Hard' && j - i >= 2) {
        const distance = j - i;
        clues.push({
          text: name + ' · ' + other + ', 두 사람 사이에 ' + (distance - 1) + '명이 있어요.',
          matches: order => Math.abs(order.indexOf(name) - order.indexOf(other)) === distance
        });
      }
      if (level !== 'Easy' && index >= 4 && j > i) {
        const nearby = j === i + 1;
        clues.push({
          text: name + ' · ' + other + (nearby ? ' 두 사람은 이웃해요.' : ' 두 사람은 서로 붙어 있지 않아요.'),
          matches: order => (Math.abs(order.indexOf(name) - order.indexOf(other)) === 1) === nearby
        });
      }
    }
    if (level === 'Hard' || (level !== 'Easy' && index >= 3)) {
      const excluded = (i + 1) % count;
      clues.push({
        text: name + '의 자리는 ' + (excluded + 1) + '번째가 아니에요.',
        matches: order => order[excluded] !== name
      });
    }
  }

  const all = permutations(options);
  let remaining = all;
  const selected = [];
  for (const clue of [...shuffle(clues), ...shuffle(precedenceClues)]) {
    const next = remaining.filter(clue.matches);
    if (next.length === remaining.length) continue;
    selected.push(clue);
    remaining = next;
    if (remaining.length === 1) break;
  }
  for (let i = selected.length - 1; i >= 0; i--) {
    const others = selected.filter((_, j) => i !== j);
    if (all.filter(order => others.every(clue => clue.matches(order))).length === 1) selected.splice(i, 1);
  }
  return { options, answer, clues: selected };
}

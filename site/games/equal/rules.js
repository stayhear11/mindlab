export const symbols = [...'0123456789+×÷-^='];
const isDigit = value => value >= '0' && value <= '9';
const precedence = { '+': 1, '-': 1, '×': 2, '÷': 2, '^': 3 };

function operate(operator, [a, b], [c, d]) {
  let numerator, denominator;
  switch (operator) {
    case '+': numerator = a * d + b * c; denominator = b * d; break;
    case '-': numerator = a * d - b * c; denominator = b * d; break;
    case '×': numerator = a * c; denominator = b * d; break;
    case '÷': numerator = a * d; denominator = b * c; break;
    case '^':
      if (d !== 1n || c < 0n || (a === 0n && c === 0n)) return null;
      numerator = a ** c;
      denominator = b ** c;
      break;
  }
  if (denominator === 0n) return null;
  return denominator < 0n ? [-numerator, -denominator] : [numerator, denominator];
}

function evaluate(expression) {
  const terms = expression.match(/\d+|[+×÷^\-]/g);
  if (!terms || terms.length % 2 === 0) return null;
  const values = [];
  const operators = [];
  function reduce() {
    const right = values.pop();
    const result = operate(operators.pop(), values.pop(), right);
    if (result) values.push(result);
    return Boolean(result);
  }
  for (const [index, term] of terms.entries()) {
    if (index % 2 === 0) {
      if (!isDigit(term[0]) || (term.length > 1 && term.startsWith('0'))) return null;
      values.push([BigInt(term), 1n]);
      continue;
    }
    if (!(term in precedence)) return null;
    while (operators.length && precedence[operators.at(-1)] >= precedence[term]) {
      if (!reduce()) return null;
    }
    operators.push(term);
  }
  while (operators.length) {
    if (!reduce()) return null;
  }
  return values[0];
}

export function isEquation(tiles) {
  if (tiles.length < 6 || tiles.length > 9 || tiles.some(tile => !symbols.includes(tile))) return false;
  if (new Set(tiles).size !== tiles.length) return false;
  const [left, right] = tiles.join('').split('=');
  if (!left || !right) return false;
  const a = evaluate(left);
  const b = evaluate(right);
  return Boolean(a && b && a[0] * b[1] === b[0] * a[1]);
}

function shuffle(values) {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

export function createSecret(length, level = 'Normal') {
  const equations = new Set();
  for (let attempt = 0; attempt < 650 && equations.size < 28; attempt++) {
    const digits = shuffle(symbols.slice(0, 10));
    const operators = shuffle(level === 'Easy' ? ['+', '-', '×'] : symbols.slice(10, -1));
    const operatorCount = 1 + Math.floor(Math.random() * Math.min(3, (length - 2) >> 1));
    const expressionLength = length - (Math.random() < 0.5 ? 2 : 3);
    const digitCount = expressionLength - operatorCount;
    if (digitCount <= operatorCount) continue;
    const cuts = new Set(shuffle(Array.from({ length: digitCount - 1 }, (_, index) => index)).slice(0, operatorCount));
    const expression = digits.slice(0, digitCount).map((digit, index) =>
      digit + (cuts.has(index) ? operators.pop() : '')).join('');
    if (/\^\d{3}/.test(expression) || (level === 'Hard' && operatorCount < 2)) continue;
    const result = evaluate(expression);
    if (!result || result[0] < 0n || result[0] % result[1] !== 0n) continue;
    const value = result[0] / result[1];
    const equation = Math.random() < 0.5 ? expression + '=' + value : value + '=' + expression;
    if (equation.length === length && isEquation([...equation])) equations.add(equation);
  }
  const fallback = { 6: '7+8=15', 7: '3×19=57', 8: '2+4×9=38', 9: '10+26=4×9' };
  // Fallbacks use the same rules and tile counts as generated equations.
  return [...(shuffle(equations)[0] ?? fallback[length])];
}

export function grade(guess, secret) {
  const present = new Set(secret);
  return guess.map((tile, index) =>
    tile === secret[index] ? 'correct' : present.has(tile) ? 'present' : 'absent');
}

export function createOpponent(length) {
  const found = Array(length).fill(null);
  const remaining = shuffle(symbols);
  const excluded = Array.from({ length }, () => new Set());
  const present = new Set();
  return {
    guess() {
      const candidates = [...present, ...remaining];
      const used = new Set(found.filter(Boolean));
      return found.map((tile, index) => {
        if (tile) return tile;
        const fits = symbol => !excluded[index].has(symbol);
        const choice = candidates.find(symbol => !used.has(symbol) && fits(symbol))
          ?? candidates.find(fits);
        used.add(choice);
        return choice;
      });
    },
    observe(guess, colors) {
      guess.forEach((tile, index) => {
        const unseen = remaining.indexOf(tile);
        if (unseen !== -1) remaining.splice(unseen, 1);
        if (colors[index] === 'correct') found[index] = tile;
        else excluded[index].add(tile);
        if (colors[index] !== 'absent') present.add(tile);
      });
      for (const tile of found) present.delete(tile);
    },
  };
}

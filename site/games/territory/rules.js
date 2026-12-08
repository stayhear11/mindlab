export const side = 9;
export const roundSeconds = 25;
export const shapes = [
  [[0, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [0, 1], [1, 0], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [2, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 1]],
  [[0, 1], [0, 2], [1, 0], [1, 1]]
].map(initial => {
  const rotations = [];
  let cells = initial;
  for (let angle = 0; angle < 4; angle++) {
    const top = Math.min(...cells.map(([row]) => row));
    const left = Math.min(...cells.map(([, col]) => col));
    cells = cells.map(([row, col]) => [row - top, col - left])
      .sort(([r1, c1], [r2, c2]) => r1 - r2 || c1 - c2);
    if (!rotations.some(rotation => String(rotation) === String(cells))) rotations.push(cells);
    cells = cells.map(([row, col]) => [col, -row]);
  }
  return rotations;
});

const adjacency = Array.from({ length: side ** 2 }, (_, i) => {
  const row = Math.floor(i / side);
  const col = i % side;
  return [
    row > 0 ? i - side : -1, row + 1 < side ? i + side : -1,
    col > 0 ? i - 1 : -1, col + 1 < side ? i + 1 : -1
  ].filter(cell => cell >= 0);
});

const placements = shapes.map(rotations => rotations.map(shape =>
  adjacency.map((_, anchor) => {
    const row = Math.floor(anchor / side);
    const col = anchor % side;
    if (shape.some(([r, c]) => r + row >= side || c + col >= side)) return null;
    const cells = shape.map(([r, c]) => anchor + r * side + c);
    const border = [...new Set(cells.flatMap(cell => adjacency[cell]))].filter(cell => !cells.includes(cell));
    return { anchor: cells[0], cells, border };
  }).filter(Boolean)
));

export function drawTile(random = Math.random) {
  return Math.floor(random() * shapes.length);
}

export function legalMoves(board, offer, player) {
  return offer.flatMap((tile, slot) => placements[tile].flatMap((options, rotation) =>
    options.filter(({ cells, border }) =>
      cells.every(cell => board[cell] === 0) && border.some(cell => board[cell] === player)
    ).map(({ anchor, cells }) => ({ slot, rotation, anchor, cells }))
  ));
}

export function place(board, move, player) {
  const after = board.slice();
  for (const cell of move.cells) after[cell] = player;
  return after;
}

function distance(board, player) {
  const distances = new Int8Array(board.length).fill(100);
  const queue = [];
  board.forEach((owner, cell) => {
    if (owner === player) {
      queue.push(cell);
      distances[cell] = 0;
    }
  });
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i];
    for (const neighbor of adjacency[cell]) {
      if (!board[neighbor] && distances[neighbor] === 100) {
        distances[neighbor] = distances[cell] + 1;
        queue.push(neighbor);
      }
    }
  }
  return distances;
}

function territoryValue(board) {
  const ai = distance(board, 2);
  const human = distance(board, 1);
  let score = 0;
  board.forEach((owner, cell) => {
    if (owner) {
      score += owner === 2 ? 1 : -1;
    } else {
      const margin = human[cell] - ai[cell];
      score += Math.max(-4, Math.min(4, margin)) * 0.105;
      if (ai[cell] === 1) score += 0.1;
      if (human[cell] === 1) score -= 0.1;
    }
  });
  return score;
}

function rankedMoves(board, offer, player, limit) {
  const direction = player === 2 ? 1 : -1;
  return legalMoves(board, offer, player).map(move => {
    const after = place(board, move, player);
    return { move, after, value: territoryValue(after) };
  }).sort((a, b) => direction * (b.value - a.value)).slice(0, limit);
}

function replaceTile(offer, move, replacement) {
  return offer.map((tile, slot) => slot === move.slot ? replacement : tile);
}

export function aiMove(level, board, offer, random = Math.random) {
  const moves = legalMoves(board, offer, 2);
  if (!moves.length) return null;
  if (level === 'Easy') {
    const size = Math.max(...moves.map(move => move.cells.length));
    const biggest = moves.filter(move => move.cells.length === size);
    return biggest[Math.floor(random() * biggest.length)];
  }

  const hard = level === 'Hard';
  const candidates = rankedMoves(board, offer, 2, hard ? 7 : 5);
  // Sample public tile types independently of the actual future draws.
  const replacements = hard ? [drawTile(random), drawTile(random), drawTile(random)] : [drawTile(random)];
  let best = -Infinity;
  let chosen = candidates[0].move;
  for (const candidate of candidates) {
    let value = 0;
    for (const replacement of replacements) {
      const nextOffer = replaceTile(offer, candidate.move, replacement);
      const replies = rankedMoves(candidate.after, nextOffer, 1, hard ? 2 : 1);
      if (!replies.length) {
        value += candidate.value;
      } else if (!hard) {
        value += replies[0].value;
      } else {
        value += Math.min(...replies.map(reply => {
          const afterReply = replaceTile(nextOffer, reply.move, replacement);
          const answer = rankedMoves(reply.after, afterReply, 2, 1)[0];
          return answer?.value ?? reply.value;
        }));
      }
    }
    const score = value / replacements.length + 0.15 * candidate.value;
    if (score > best) {
      best = score;
      chosen = candidate.move;
    }
  }
  return chosen;
}

export const deck = [1, 1, 2, 2, 3, 3, 4];
export const initialChips = 30;
export const roundSeconds = 15;
const clamp = (number, max) => Math.min(max, Math.max(0, Math.round(number)));

export function aiBid(level, { value, next, remainingValues, chips, playerChips, lead, history }, random = Math.random) {
  if (!chips) return 0;
  if (level === 'Easy') return clamp(2 * value - 1 + random() * 4 - 2, chips);

  // The final auction has no opportunity cost.
  if (!remainingValues.length) {
    if (lead > value || lead < -value) return 0;
    return Math.min(chips, playerChips + 1);
  }
  const pointsLeft = remainingValues.reduce((sum, points) => sum + points, 0);
  const fairPrice = chips * value / (value + pointsLeft);
  const reserve = next > value ? 0.74 : 1.06;
  if (level === 'Normal') {
    const amount = clamp(fairPrice * reserve + random() * 4 - 1.5, chips);
    return Math.min(amount, playerChips + 1);
  }

  if (Math.abs(lead) > value + pointsLeft) return 0;
  const weights = Array(playerChips + 1).fill(0);
  const expected = playerChips * value / (value + pointsLeft);
  for (let bid = 0; bid <= playerChips; bid++) {
    weights[bid] = 0.1 + 2 / (1 + Math.abs(bid - expected)) ** 2;
    for (const entry of history) {
      const predicted = Math.min(playerChips, entry.player * value / entry.value);
      weights[bid] += 1.6 / (1 + Math.abs(predicted - bid)) ** 2;
    }
  }

  function evaluate(myBid, theirBid) {
    const difference = lead + Math.sign(myBid - theirBid) * value;
    const mine = chips - myBid;
    const theirs = playerChips - theirBid;
    if (difference > pointsLeft) return 1;
    if (difference < -pointsLeft) return -1;
    if (remainingValues.length === 1) {
      // With one card left both can commit all their chips. A budget
      // advantage guarantees the card, and matching the budget guarantees a tie.
      const outcome = Math.sign(mine - theirs);
      return Math.sign(difference + outcome * next);
    }
    const futureShare = (mine - theirs) / (mine + theirs + 4);
    return Math.tanh((difference + futureShare * pointsLeft * 0.87) / (pointsLeft * 0.45));
  }

  let best = -Infinity;
  let winner = 0;
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  for (let bid = 0; bid <= Math.min(chips, playerChips + 1); bid++) {
    const rating = weights.reduce((sum, weight, opponent) => sum + weight * evaluate(bid, opponent), 0) / totalWeight;
    const score = rating - bid * 0.0004 + random() * 0.015;
    if (score > best) {
      best = score;
      winner = bid;
    }
  }
  return winner;
}

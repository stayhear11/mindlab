import { shuffle } from '../../shared/puzzle-run.js';
import { createDuelClock } from '../../shared/duel-clock.js';
import { aiBid, deck, initialChips, roundSeconds } from './rules.js';

export function setupBid(screen) {
  const root = screen.querySelector('#bid');
  const query = selector => root.querySelector(selector);
  const title = screen.querySelector('#solo-phase');
  const clock = createDuelClock(screen.querySelector('#solo-clock'));
  const amount = query('.bid-amount');
  const controls = query('.bid-controls');
  const cards = query('.bid-cards');
  const currentCard = cards.firstElementChild;
  const reveal = query('.bid-reveal');
  const bidCounts = [query('.bid-player-bid'), query('.bid-ai-bid')];
  const bidChips = [...reveal.querySelectorAll('.bid-reveal-chips')];
  const scoreSides = [query('.bid-score-player'), query('.bid-score-ai')];
  const feedback = query('.duel-feedback');
  const replay = query('.duel-replay');
  const record = query('.bid-record');
  const balance = query('.bid-balance');
  const playerPoints = query('.bid-player-points');
  const aiPoints = query('.bid-ai-points');
  const aiChips = query('.bid-ai-chips');
  const chipGrid = query('.bid-chip-grid');
  const trays = query('.bid-chip-trays');
  const stakeGrid = query('.bid-stake-grid');
  const chipSlots = Array.from({ length: initialChips }, () => document.createElement('span'));
  const stakeSlots = chipSlots.map(() => document.createElement('span'));
  chipGrid.append(...chipSlots);
  stakeGrid.append(...stakeSlots);
  let level, order, history, chips, scores, committed, phase = 'idle';
  let flyingCard, flight;

  function clearReveal() {
    flight?.cancel();
    flight = null;
    flyingCard?.remove();
    flyingCard = null;
    reveal.hidden = true;
    trays.hidden = false;
    currentCard.hidden = false;
    currentCard.classList.remove('bid-card-spent');
    scoreSides.forEach(side => side.classList.remove('bid-score-awarded'));
  }

  function showBids(player, opponent) {
    [player, opponent].forEach((count, side) => {
      bidCounts[side].textContent = count + '개';
      bidChips[side].replaceChildren(...Array.from({ length: count }, (_, index) => {
        const chip = document.createElement('span');
        chip.style.setProperty('--chip-delay', Math.min(index, 12) * 24 + 'ms');
        return chip;
      }));
    });
    reveal.hidden = false;
  }

  function animateCard(destination, value, settle) {
    const area = root.getBoundingClientRect();
    const from = currentCard.getBoundingClientRect();
    if (!from.width || !currentCard.animate) {
      settle();
      return;
    }
    flyingCard = document.createElement('span');
    flyingCard.className = 'bid-flying-card';
    flyingCard.setAttribute('aria-hidden', 'true');
    flyingCard.textContent = value + '점';
    flyingCard.style.left = from.left - area.left + from.width / 2 + 'px';
    flyingCard.style.top = from.top - area.top + from.height / 2 + 'px';
    root.append(flyingCard);
    currentCard.classList.add('bid-card-spent');
    const to = destination?.querySelector('strong').getBoundingClientRect();
    const x = to ? to.left + to.width / 2 - from.left - from.width / 2 : 0;
    const y = to ? to.top + to.height / 2 - from.top - from.height / 2 : 24;
    const end = `translate(${x}px, ${y}px) scale(.28)`;
    flight = flyingCard.animate(to ? [
      { transform: 'scale(1)' },
      { transform: end, opacity: .85, offset: .86 },
      { transform: end, opacity: 0 }
    ] : [
      { transform: 'scale(1)' },
      { transform: 'rotate(-8deg) scale(1.07)', offset: .38 },
      { transform: end + ' rotate(20deg)', opacity: 0 }
    ], { duration: 540, easing: 'ease-in-out', fill: 'forwards' });
    flight.onfinish = settle;
  }

  function updateScores() {
    playerPoints.textContent = scores[0];
    aiPoints.textContent = scores[1];
    aiChips.textContent = `칩 ${chips[1]}개`;
    balance.textContent = chips[0] + '개';
    chipSlots.forEach((slot, index) => slot.classList.toggle('has-chip', index < chips[0]));
  }

  function resetRecord() {
    query('.bid-history-panel').open = false;
    record.replaceChildren();
    for (let i = 1; i <= deck.length; i++) {
      const row = record.insertRow();
      row.innerHTML = `<th scope="row">${i}</th><td>–</td><td>–</td><td>–</td><td>–</td>`;
      row.className = 'bid-pending';
    }
  }

  function updateAmount() {
    const count = +amount.value;
    const previous = stakeSlots.filter(slot => slot.classList.contains('has-chip')).length;
    if (count !== previous && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (let index = Math.max(Math.min(count, previous), Math.max(count, previous) - 12); index < Math.max(count, previous); index++) {
        const wallet = chipSlots[chips[0] - 1 - index];
        const stake = stakeSlots[index];
        if (!wallet) continue;
        const [from, to] = count > previous ? [wallet, stake] : [stake, wallet];
        const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
        to.getAnimations().forEach(animation => animation.cancel());
        to.animate?.([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(.8)` },
          { transform: 'none' }], { duration: 230, easing: 'ease-out' });
      }
    }
    stakeSlots.forEach((slot, index) => slot.classList.toggle('has-chip', index < count));
    chipSlots.forEach((slot, index) => slot.classList.toggle('has-chip', index < chips[0] - count));
    query('.bid-selection').value = count + '개';
    for (const button of controls.querySelectorAll('[data-step]')) {
      button.disabled = +button.dataset.step < 0 ? +amount.value === 0 : +amount.value === chips[0];
    }
  }

  function round() {
    clearReveal();
    cards.hidden = false;
    const index = history.length;
    const value = order[index];
    const upcoming = order[index + 1];
    const remainingValues = [...deck];
    for (const shown of [...history.map(entry => entry.value), value]) {
      remainingValues.splice(remainingValues.indexOf(shown), 1);
    }
    committed = aiBid(level, {
      value, next: upcoming, remainingValues, chips: chips[1], playerChips: chips[0],
      lead: scores[1] - scores[0], history
    });
    phase = 'bidding';
    title.textContent = `입찰 ${index + 1} / ${order.length}`;
    record.rows[index].setAttribute('aria-current', 'step');
    query('.bid-current').textContent = value + '점';
    const lastRound = upcoming === undefined;
    query('.bid-current-label').textContent = lastRound ? '마지막 카드' : '이번 카드';
    query('.bid-next-card').hidden = lastRound;
    query('.bid-upcoming').textContent = lastRound ? '' : upcoming + '점';
    amount.max = chips[0];
    amount.value = 0;
    amount.disabled = chips[0] === 0;
    stakeSlots.forEach(slot => slot.classList.remove('has-chip'));
    updateAmount();
    feedback.hidden = true;
    controls.hidden = false;
    clock.start(roundSeconds * 1000, () => resolve(0, true));
  }

  function resolve(player, expired = false) {
    if (phase !== 'bidding') return;
    const value = order[history.length];
    history.push({ player, opponent: committed, value });
    phase = 'settling';
    clock.stop();
    chips[0] -= player;
    chips[1] -= committed;
    const winner = Math.sign(player - committed);
    updateScores();
    controls.hidden = true;
    // Keep the remaining chip count visible while making room for both bids.
    trays.hidden = true;
    showBids(player, committed);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      settleRound(player, expired, value, winner);
    } else {
      const destination = winner ? scoreSides[winner > 0 ? 0 : 1] : null;
      clock.start(760, () => animateCard(destination, value,
        () => settleRound(player, expired, value, winner)), false);
    }
  }

  function settleRound(player, expired, value, winner) {
    if (phase !== 'settling') return;
    phase = 'reveal';
    flyingCard?.remove();
    flyingCard = flight = null;
    currentCard.hidden = true;
    cards.hidden = history.length === order.length;
    if (winner) {
      const side = winner > 0 ? 0 : 1;
      scores[side] += value;
      scoreSides[side].classList.add('bid-score-awarded');
    }
    updateScores();
    feedback.hidden = false;
    const result = winner > 0 ? `내가 ${value}점을 가져왔어요.` :
      winner < 0 ? `AI가 ${value}점을 가져갔어요.` : '무승부. 카드를 버렸어요.';
    feedback.textContent = `${expired ? '시간 초과 · ' : ''}나 ${player}개 · AI ${committed}개. ${result}`;
    const row = record.rows[history.length - 1];
    row.className = winner > 0 ? 'bid-player-win' : winner < 0 ? 'bid-ai-win' : '';
    row.removeAttribute('aria-current');
    row.cells[1].textContent = value + '점';
    row.cells[2].textContent = player + '개';
    row.cells[3].textContent = committed + '개';
    row.cells[4].textContent = winner > 0 ? '나' : winner < 0 ? 'AI' : '무승부';
    clock.start(3000, () => {
      if (history.length === order.length) finish();
      else {
        round();
        query('.bid-submit').focus({ preventScroll: true });
      }
    }, false);
  }

  function finish() {
    phase = 'finished';
    clearReveal();
    cards.hidden = true;
    replay.hidden = false;
    const direction = Math.sign(scores[0] - scores[1]);
    title.textContent = direction > 0 ? '승리' : direction < 0 ? '패배' : '무승부';
    const candidates = history.map((entry, index) => ({ ...entry, round: index + 1 }))
      .filter(entry => direction ? Math.sign(entry.player - entry.opponent) === direction : entry.player !== entry.opponent)
      .sort((a, b) => b.value - a.value || Math.abs(a.player - a.opponent) - Math.abs(b.player - b.opponent));
    const turningPoint = candidates[0];
    feedback.textContent = turningPoint ?
      `${turningPoint.round}라운드에서 ${turningPoint.player > turningPoint.opponent ? '내가' : 'AI가'} 칩 ${Math.abs(turningPoint.player - turningPoint.opponent)}개 차이로 ${turningPoint.value}점을 가져갔어요.` :
      '모든 라운드의 입찰액이 같았어요.';
    replay.focus({ preventScroll: true });
  }

  amount.addEventListener('input', updateAmount);
  for (const button of controls.querySelectorAll('[data-step]')) {
    button.addEventListener('click', () => {
      amount.value = +amount.value + +button.dataset.step;
      updateAmount();
    });
  }
  query('.bid-submit').addEventListener('click', () => {
    clock.update();
    resolve(+amount.value);
  });
  return {
    start(difficulty) {
      level = difficulty;
      order = shuffle(deck);
      history = [];
      chips = [initialChips, initialChips];
      scores = [0, 0];
      resetRecord();
      replay.hidden = true;
      root.hidden = cards.hidden = false;
      updateScores();
      round();
    },
    stop() {
      clock.stop();
      clearReveal();
      root.hidden = true;
      phase = 'idle';
    },
    setPlayable: clock.setPlayable,
    setPaused: clock.setPaused,
    active: () => phase === 'bidding' || phase === 'settling' || phase === 'reveal'
  };
}

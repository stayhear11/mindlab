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
  const feedback = query('.duel-feedback');
  const next = query('.bid-next');
  const replay = query('.duel-replay');
  const record = query('.bid-record');
  const balance = query('.bid-balance');
  const playerPoints = query('.bid-player-points');
  const aiPoints = query('.bid-ai-points');
  const aiChips = query('.bid-ai-chips');
  const chipGrid = query('.bid-chip-grid');
  const chipSlots = Array.from({ length: initialChips }, () => document.createElement('span'));
  chipGrid.append(...chipSlots);
  let level, order, history, chips, scores, committed, phase = 'idle';

  function updateScores() {
    playerPoints.textContent = scores[0];
    aiPoints.textContent = scores[1];
    aiChips.textContent = `칩 ${chips[1]}개`;
    balance.textContent = chips[0] + '개';
    chipSlots.forEach((slot, index) => slot.classList.toggle('has-chip', index < chips[0]));
  }

  function resetRecord() {
    record.replaceChildren();
    for (let i = 1; i <= deck.length; i++) {
      const row = record.insertRow();
      row.innerHTML = `<th scope="row">${i}</th><td>–</td><td>–</td><td>–</td><td>–</td>`;
      row.className = 'bid-pending';
    }
  }

  function updateAmount() {
    query('.bid-selection').value = amount.value + '개';
    for (const button of controls.querySelectorAll('[data-step]')) {
      button.disabled = +button.dataset.step < 0 ? +amount.value === 0 : +amount.value === chips[0];
    }
  }

  function round() {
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
    updateAmount();
    next.hidden = true;
    feedback.hidden = true;
    controls.hidden = false;
    clock.start(roundSeconds * 1000, () => resolve(0, true));
  }

  function resolve(player, expired = false) {
    if (phase !== 'bidding') return;
    const value = order[history.length];
    history.push({ player, opponent: committed, value });
    phase = 'reveal';
    clock.stop();
    chips[0] -= player;
    chips[1] -= committed;
    const winner = Math.sign(player - committed);
    if (winner) scores[winner > 0 ? 0 : 1] += value;
    updateScores();
    controls.hidden = true;
    feedback.hidden = false;
    const result = winner > 0 ? `내가 ${value}점을 가져왔어요.` :
      winner < 0 ? `AI가 ${value}점을 가져갔어요.` : '같은 입찰액이라 카드를 버렸어요.';
    feedback.textContent = `${expired ? '시간 초과 · ' : ''}나 ${player}개 · AI ${committed}개. ${result}`;
    const row = record.rows[history.length - 1];
    row.className = winner > 0 ? 'bid-player-win' : winner < 0 ? 'bid-ai-win' : '';
    row.removeAttribute('aria-current');
    row.cells[1].textContent = value + '점';
    row.cells[2].textContent = player + '개';
    row.cells[3].textContent = committed + '개';
    row.cells[4].textContent = winner > 0 ? '나' : winner < 0 ? 'AI' : '무승부';
    next.hidden = false;
    next.textContent = history.length === order.length ? '결과 보기' : '다음 입찰';
    next.focus({ preventScroll: true });
  }

  function finish() {
    phase = 'finished';
    cards.hidden = next.hidden = true;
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
  next.addEventListener('click', () => {
    if (phase !== 'reveal') return;
    if (history.length === order.length) finish();
    else {
      round();
      query('.bid-submit').focus({ preventScroll: true });
    }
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
      root.hidden = true;
      phase = 'idle';
    },
    setPlayable: clock.setPlayable,
    setPaused: clock.setPaused,
    active: () => phase === 'bidding' || phase === 'reveal'
  };
}

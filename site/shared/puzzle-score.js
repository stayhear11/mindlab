export function createScoreboard(screen, gameId, rounds) {
  const progress = screen.querySelector('#solo-progress');
  const scoreLabel = screen.querySelector('#solo-score');
  const results = screen.querySelector('#solo-results');
  const summary = screen.querySelector('#solo-summary');
  const bestLabel = screen.querySelector('#solo-best');
  const prefix = 'mindlab:' + gameId + ':best';
  let key = prefix;
  let score = 0, total;
  const bestByLevel = new Map();
  let best;

  function loadBest() {
    try {
      const saved = Number(localStorage.getItem(key));
      if (Number.isInteger(saved) && saved >= 0 && saved <= total) best = Math.max(best, saved);
    } catch { /* Keep the session best if storage is unavailable. */ }
  }

  return {
    reset(level = 'Normal') {
      total = typeof rounds === 'number' ? rounds : rounds[level];
      key = level === 'Normal' ? prefix : prefix + ':' + level.toLowerCase();
      // Different round totals need comparable high scores. Preserve the old records.
      if (typeof rounds !== 'number' && level !== 'Normal') key += ':' + total;
      best = bestByLevel.get(key) ?? 0;
      loadBest();
      score = 0;
      scoreLabel.textContent = '0점';
      results.hidden = true;
      return total;
    },
    showRound(number) { progress.textContent = number + ' / ' + total; },
    award() { scoreLabel.textContent = ++score + '점'; },
    finish() {
      summary.textContent = '총 ' + total + '문제 중 ' + score + '문제 정답';
      loadBest();
      if (score > best) {
        best = score;
        try { localStorage.setItem(key, String(best)); } catch { /* Keep the session best in memory. */ }
      }
      bestByLevel.set(key, best);
      bestLabel.textContent = '최고 기록 ' + best + ' / ' + total;
      results.hidden = false;
    }
  };
}

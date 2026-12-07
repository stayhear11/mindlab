export function createScoreboard(screen, gameId, total) {
  const progress = screen.querySelector('#solo-progress');
  const scoreLabel = screen.querySelector('#solo-score');
  const results = screen.querySelector('#solo-results');
  const summary = screen.querySelector('#solo-summary');
  const bestLabel = screen.querySelector('#solo-best');
  const key = 'mindlab:' + gameId + ':best';
  let score = 0;
  let best = 0;

  function loadBest() {
    try {
      const saved = Number(localStorage.getItem(key));
      if (Number.isInteger(saved) && saved >= 0 && saved <= total) best = Math.max(best, saved);
    } catch { /* Keep the session best if storage is unavailable. */ }
  }

  return {
    reset() {
      loadBest();
      score = 0;
      scoreLabel.textContent = '0점';
      results.hidden = true;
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
      bestLabel.textContent = '최고 기록 ' + best + ' / ' + total;
      results.hidden = false;
    }
  };
}

import { createScoreboard } from './puzzle-score.js';

export function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [result[i], result[other]] = [result[other], result[i]];
  }
  return result;
}

export function createPuzzleRun(screen, root, { gameId, name, total, render }) {
  const title = screen.querySelector('#solo-phase');
  const next = root.querySelector('.puzzle-next');
  const score = createScoreboard(screen, gameId, total);
  let index, level;
  let phase = 'idle';

  function showRound() {
    phase = 'answering';
    next.hidden = true;
    score.showRound(index + 1);
    render(index, title, level);
  }

  next.addEventListener('click', () => {
    if (phase !== 'feedback') return;
    if (++index < total) {
      showRound();
      title.focus({ preventScroll: true });
      return;
    }
    phase = 'finished';
    root.hidden = true;
    title.textContent = name + ' 완료';
    score.finish();
    screen.querySelector('#solo-replay').focus({ preventScroll: true });
  });

  return {
    start(difficulty = 'Normal') {
      level = difficulty;
      score.reset(level);
      root.hidden = false;
      index = 0;
      showRound();
    },
    stop() { phase = 'idle'; root.hidden = true; },
    active() { return phase === 'answering' || phase === 'feedback'; },
    answering() { return phase === 'answering'; },
    complete(correct) {
      phase = 'feedback';
      if (correct) score.award();
      next.textContent = index + 1 === total ? '결과 보기' : '다음 문제';
      next.hidden = false;
      next.focus({ preventScroll: true });
    }
  };
}

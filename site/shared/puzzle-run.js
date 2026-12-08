import { createScoreboard } from './puzzle-score.js';

export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const other = Math.floor(random() * (i + 1));
    [result[i], result[other]] = [result[other], result[i]];
  }
  return result;
}

export function createPuzzleRun(screen, root, { gameId, name, total, render, roundSeconds, onTimeout }) {
  const title = screen.querySelector('#solo-phase');
  const next = root.querySelector('.puzzle-next');
  const score = createScoreboard(screen, gameId, total);
  let index, level, roundCount;
  let phase = 'idle';
  const clock = roundSeconds ? screen.querySelector('#solo-clock') : null;
  let remaining, timer, since = null;
  let playable = false, paused = false;

  function tick() {
    clearTimeout(timer);
    if (phase !== 'answering') return;
    const now = performance.now();
    if (since !== null) remaining = Math.max(0, remaining - (now - since));
    since = null;
    const seconds = Math.ceil(remaining / 1000);
    clock.value = seconds + '초';
    clock.classList.toggle('urgent', seconds <= 5);
    if (!playable || paused || document.hidden) return;
    if (remaining === 0) {
      onTimeout();
      return;
    }
    since = now;
    timer = setTimeout(tick, remaining % 1000 || 1000);
  }

  if (clock) document.addEventListener('visibilitychange', tick);

  function showRound() {
    phase = 'answering';
    next.hidden = true;
    score.showRound(index + 1);
    render(index, title, level);
    if (clock) {
      remaining = roundSeconds * 1000;
      since = null;
      clock.hidden = false;
      tick();
    }
  }

  next.addEventListener('click', () => {
    if (phase !== 'feedback') return;
    if (++index < roundCount) {
      showRound();
      title.focus({ preventScroll: true });
      return;
    }
    phase = 'finished';
    if (clock) clock.hidden = true;
    root.hidden = true;
    title.textContent = name + ' 완료';
    score.finish();
    screen.querySelector('#solo-replay').focus({ preventScroll: true });
  });

  return {
    start(difficulty = 'Normal') {
      level = difficulty;
      roundCount = score.reset(level);
      root.hidden = false;
      index = 0;
      showRound();
    },
    stop() {
      phase = 'idle';
      root.hidden = true;
      if (clock) {
        clearTimeout(timer);
        since = null;
        paused = false;
        clock.hidden = true;
      }
    },
    setPlayable(ready) {
      if (!clock) return;
      playable = ready;
      tick();
    },
    setPaused(value) {
      if (!clock) return;
      paused = value;
      tick();
    },
    acceptingInput() {
      if (clock) {
        if (!playable || paused || document.hidden) return false;
        tick();
      }
      return phase === 'answering';
    },
    active() { return phase === 'answering' || phase === 'feedback'; },
    answering() { return phase === 'answering'; },
    complete(correct) {
      phase = 'feedback';
      if (clock) clearTimeout(timer);
      if (correct) score.award();
      next.textContent = index + 1 === roundCount ? '결과 보기' : '다음 문제';
      next.hidden = false;
      next.focus({ preventScroll: true });
    }
  };
}

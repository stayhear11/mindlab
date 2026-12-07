import { shortPuzzleRounds } from '../../shared/difficulty.js';
import { createPuzzleRun } from '../../shared/puzzle-run.js';
import { makeQuestion } from './rules.js';

export function setupFocus(screen) {
  const root = screen.querySelector('#focus');
  const board = root.querySelector('.focus-board');
  const target = root.querySelector('.focus-target strong');
  const clock = root.querySelector('.focus-clock');
  const selection = root.querySelector('.focus-selection');
  const submit = root.querySelector('.focus-submit');
  const feedback = root.querySelector('.puzzle-feedback');
  let question, selected, timer;
  let remaining = 0;
  let startedAt = null;
  let playable = false;

  function showSelection() {
    selection.textContent = selected.size + ' / ' + question.count + '개 선택';
    submit.disabled = selected.size !== question.count;
  }

  function grade(expired) {
    clearTimeout(timer);
    startedAt = null;
    let hits = 0;
    for (const [index, tile] of [...board.children].entries()) {
      const chose = selected.has(index);
      const match = question.cells[index] === question.target;
      tile.disabled = true;
      if (chose && match) { hits++; tile.classList.add('hit'); }
      else if (chose) tile.classList.add('wrong');
      else if (match) tile.classList.add('focus-missed');
    }
    const correct = hits === question.count;
    feedback.textContent = expired
      ? '시간이 끝났어요. ' + question.count + '개 중 ' + hits + '개를 찾았어요.'
      : correct ? '표적을 모두 찾았어요!' : question.count + '개 중 ' + hits + '개 정답. 점선이 놓친 표적이에요.';
    feedback.hidden = false;
    submit.hidden = true;
    run.complete(correct);
  }

  function tick() {
    clearTimeout(timer);
    if (!run.answering()) return;
    const now = performance.now();
    if (startedAt !== null) remaining = Math.max(0, remaining - (now - startedAt));
    startedAt = null;
    const seconds = Math.ceil(remaining / 1000);
    if (clock.value !== seconds + '초') clock.value = seconds + '초';
    clock.classList.toggle('urgent', seconds <= 5);
    if (!playable || document.hidden) return;
    if (!remaining) {
      grade(true);
      return;
    }
    startedAt = now;
    timer = setTimeout(tick, remaining % 1000 || 1000);
  }

  const run = createPuzzleRun(screen, root, {
    gameId: 'focus', name: '포커스', total: shortPuzzleRounds,
    render(index, title, level) {
      question = makeQuestion(index, level);
      selected = new Set();
      title.textContent = '같은 표적을 모두 찾으세요';
      target.textContent = question.target[0];
      target.setAttribute('aria-label', question.target[1]);
      feedback.hidden = true;
      submit.hidden = false;
      board.style.setProperty('--side', question.size);
      board.replaceChildren(...question.cells.map(([symbol, label], index) => {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.dataset.index = index;
        tile.textContent = symbol;
        tile.setAttribute('aria-label', (Math.floor(index / question.size) + 1) + '행 ' + (index % question.size + 1) + '열 ' + label);
        tile.setAttribute('aria-pressed', 'false');
        return tile;
      }));
      showSelection();
      remaining = question.seconds * 1000;
      startedAt = null;
      tick();
    }
  });

  board.addEventListener('click', event => {
    const tile = event.target.closest('button');
    if (!tile || !run.answering() || !playable) return;
    tick();
    if (!run.answering()) return;
    const index = Number(tile.dataset.index);
    if (selected.has(index)) selected.delete(index);
    else if (selected.size < question.count) selected.add(index);
    tile.setAttribute('aria-pressed', String(selected.has(index)));
    showSelection();
  });
  submit.addEventListener('click', () => {
    if (!run.answering() || !playable || selected.size !== question.count) return;
    tick();
    if (run.answering()) grade(false);
  });
  document.addEventListener('visibilitychange', tick);

  return {
    ...run,
    setPlayable(ready) { playable = ready; tick(); },
    stop() {
      clearTimeout(timer);
      startedAt = null;
      run.stop();
    }
  };
}

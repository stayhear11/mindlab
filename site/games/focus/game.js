import { shortPuzzleRounds } from '../../shared/difficulty.js';
import { createPuzzleRun } from '../../shared/puzzle-run.js';
import { makeQuestion, roundSeconds } from './rules.js';

export function setupFocus(screen) {
  const root = screen.querySelector('#focus');
  const board = root.querySelector('.focus-board');
  const target = root.querySelector('.focus-target strong');
  const selection = root.querySelector('.focus-selection');
  const submit = root.querySelector('.focus-submit');
  const feedback = root.querySelector('.puzzle-feedback');
  let question, selected;

  function showSelection() {
    selection.textContent = selected.size + ' / ' + question.count + '개 선택';
  }

  function grade(expired) {
    let hits = 0;
    for (const [index, tile] of [...board.children].entries()) {
      const chose = selected.has(index);
      const match = question.cells[index] === question.target;
      tile.disabled = true;
      if (match && chose) hits++;
      tile.classList.toggle('focus-answer', match);
      tile.classList.toggle('focus-missed', match && !chose);
      tile.classList.toggle('focus-wrong', chose && !match);
      const label = match ? (chose ? '정답' : '놓친 정답') : chose ? '오답' : '';
      if (label) tile.setAttribute('aria-label', tile.getAttribute('aria-label') + ', ' + label);
    }
    const correct = !expired && hits === question.count;
    feedback.textContent = correct ? '성공! 표적을 모두 찾았어요.'
      : (expired ? '시간 초과로 실패. ' : '실패. ') + question.count + '개 중 ' + hits +
        '개를 찾았어요. 초록 테두리는 정답, 초록 점선은 놓친 정답, 빨간 테두리는 오답이에요.';
    feedback.hidden = false;
    submit.hidden = true;
    run.complete(correct);
  }

  const run = createPuzzleRun(screen, root, {
    gameId: 'focus', name: '포커스', total: shortPuzzleRounds,
    roundSeconds,
    onTimeout: () => grade(true),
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
    }
  });

  board.addEventListener('click', event => {
    const tile = event.target.closest('button');
    if (!tile || !run.acceptingInput()) return;
    const index = Number(tile.dataset.index);
    if (selected.has(index)) selected.delete(index);
    else if (selected.size < question.count) selected.add(index);
    tile.setAttribute('aria-pressed', String(selected.has(index)));
    showSelection();
  });
  submit.addEventListener('click', () => {
    if (!run.acceptingInput()) return;
    const missing = question.count - selected.size;
    if (missing > 0) {
      selection.textContent = missing + '개 더 선택한 뒤 제출하세요.';
      return;
    }
    grade(false);
  });

  return run;
}

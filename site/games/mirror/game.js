import { createPuzzleRun } from '../../shared/puzzle-run.js';
import { makeQuestion, questionCount } from './rules.js';

function renderShape(grid, cells, size) {
  const filled = new Set(cells);
  grid.style.setProperty('--side', size);
  grid.replaceChildren(...Array.from({ length: size * size }, (_, index) => {
    const tile = document.createElement('span');
    tile.classList.toggle('filled', filled.has(index));
    return tile;
  }));
  grid.setAttribute('aria-hidden', 'true');
}

function describe(cells, size) {
  return [...cells].sort((a, b) => a - b)
    .map(index => (Math.floor(index / size) + 1) + '행 ' + (index % size + 1) + '열').join(', ');
}

export function setupMirror(screen) {
  const root = screen.querySelector('#mirror');
  const source = root.querySelector('.mirror-original .mirror-grid');
  const axis = root.querySelector('.mirror-axis');
  const choices = root.querySelector('.mirror-choices');
  const feedback = root.querySelector('.puzzle-feedback');
  let question;

  const run = createPuzzleRun(screen, root, {
    gameId: 'mirror', name: '미러', total: questionCount,
    render(index, title) {
      question = makeQuestion(index);
      const { size, axis: direction, options } = question;
      title.textContent = direction === 'vertical' ? '좌우로 뒤집으면?' : '상하로 뒤집으면?';
      renderShape(source, question.source, size);
      source.parentElement.setAttribute('aria-label', '원래 도형. 색칠된 칸 ' + describe(question.source, size));
      axis.dataset.axis = direction;
      axis.textContent = direction === 'vertical' ? '좌우 반전' : '상하 반전';
      choices.replaceChildren(...options.map((cells, index) => {
        const button = document.createElement('button');
        const grid = document.createElement('span');
        button.type = 'button';
        button.dataset.index = index;
        button.setAttribute('aria-label', (index + 1) + '번 보기. 색칠된 칸 ' + describe(cells, size));
        grid.className = 'mirror-grid';
        renderShape(grid, cells, size);
        button.append(grid);
        return button;
      }));
      feedback.hidden = true;
    }
  });

  choices.addEventListener('click', event => {
    const choice = event.target.closest('button');
    if (!run.answering() || !choice) return;
    const correct = Number(choice.dataset.index) === question.answerIndex;
    for (const [index, option] of [...choices.children].entries()) {
      option.disabled = true;
      if (index === question.answerIndex || option === choice) {
        const hit = index === question.answerIndex;
        option.classList.add(hit ? 'hit' : 'wrong');
        option.setAttribute('aria-label', option.getAttribute('aria-label') + (hit ? ', 정답' : ', 오답'));
      }
    }
    feedback.textContent = (correct ? '정답! ' : '정답 도형을 표시했어요. ')
      + (question.axis === 'vertical' ? '행은 그대로, 왼쪽과 오른쪽 열을 바꿔요.' : '열은 그대로, 위쪽과 아래쪽 행을 바꿔요.');
    feedback.hidden = false;
    run.complete(correct);
  });

  return run;
}

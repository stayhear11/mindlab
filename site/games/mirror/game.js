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
  const icon = root.querySelector('.mirror-move-icon');
  const label = root.querySelector('.mirror-move-label');
  const choices = root.querySelector('.mirror-choices');
  const feedback = root.querySelector('.puzzle-feedback');
  const caption = root.querySelector('.mirror-original figcaption');
  let transform;
  let question;

  const run = createPuzzleRun(screen, root, {
    gameId: 'mirror', name: '미러', total: questionCount,
    roundSeconds: 15,
    onTimeout: () => grade(null),
    render(index, title, level) {
      question = makeQuestion(index, level);
      const { size, move, options } = question;
      transform?.cancel();
      caption.textContent = '원래 도형';
      title.textContent = move.title;
      renderShape(source, question.source, size);
      source.parentElement.setAttribute('aria-label', '원래 도형. 색칠된 칸 ' + describe(question.source, size));
      icon.textContent = move.icon;
      label.textContent = move.motion.length > 1 ? '① 90° 회전 → ② 좌우 반전' : move.label;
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

  function grade(choice) {
    const correct = choice !== null && Number(choice.dataset.index) === question.answerIndex;
    for (const [index, option] of [...choices.children].entries()) {
      option.disabled = true;
      if (index === question.answerIndex || option === choice) {
        const hit = index === question.answerIndex;
        option.classList.add(hit ? 'hit' : 'wrong');
        option.setAttribute('aria-label', option.getAttribute('aria-label') + (hit ? ', 정답' : ', 오답'));
      }
    }
    feedback.textContent = (choice === null ? '시간 초과. 정답 도형을 표시했어요. ' : correct ? '정답! ' : '정답 도형을 표시했어요. ')
      + question.move.clue;
    feedback.hidden = false;
    const answer = question.options[question.answerIndex];
    caption.textContent = '변환한 도형';
    source.parentElement.setAttribute('aria-label', '변환한 도형. 색칠된 칸 ' + describe(answer, question.size));
    if (source.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      transform = source.animate(['none', ...question.move.motion].map(value => ({ transform: value })),
        { duration: 330 * question.move.motion.length, easing: 'ease-in-out', fill: 'forwards' });
    } else {
      renderShape(source, answer, question.size);
    }
    run.complete(correct);
  }

  choices.addEventListener('click', event => {
    const choice = event.target.closest('button');
    if (choice && run.acceptingInput()) grade(choice);
  });

  return run;
}

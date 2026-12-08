import { createPuzzleRun } from '../../shared/puzzle-run.js';
import { makeQuestion, questionCount } from './rules.js';

export function setupSequence(screen) {
  const root = screen.querySelector('#sequence');
  const row = root.querySelector('.sequence-row');
  const options = root.querySelector('.sequence-options');
  const pattern = root.querySelector('.sequence-pattern');
  const feedback = root.querySelector('.sequence-feedback');
  let question;

  function renderTerms(last) {
    row.replaceChildren(...[...question.terms, last].map(value => {
      const term = document.createElement('li');
      term.textContent = value;
      return term;
    }));
  }

  function showQuestion(index, title, level) {
    question = makeQuestion(index, level);
    title.textContent = '다음에 올 수는?';
    row.style.setProperty('--sequence-columns', question.terms.length + 1);
    options.style.setProperty('--sequence-columns', question.options.length);
    renderTerms('?');
    feedback.hidden = true;
    pattern.hidden = true;
    options.replaceChildren(...question.options.map(value => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiet';
      button.textContent = value;
      button.dataset.value = value;
      return button;
    }));
  }

  const run = createPuzzleRun(screen, root, {
    gameId: 'sequence', name: '시퀀스', total: questionCount,
    roundSeconds: 30,
    render: showQuestion,
    onTimeout: () => revealAnswer()
  });

  function revealAnswer(button) {
    const correct = Boolean(button) && Number(button.dataset.value) === question.answer;
    for (const option of options.children) {
      option.disabled = true;
      if (Number(option.dataset.value) === question.answer) option.classList.add('hit');
      else if (option === button) option.classList.add('wrong');
    }
    const end = row.lastElementChild;
    end.textContent = question.answer;
    end.classList.add('hit');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const from = options.querySelector('.hit').getBoundingClientRect();
      const to = end.getBoundingClientRect();
      end.animate?.([{ transform: `translate(${from.x + (from.width - to.width)/2 - to.x}px, ${from.y - to.y}px) scale(.72)` },
        { transform: 'none' }], { duration: 280, easing: 'ease-out' });
    }
    pattern.replaceChildren(...question.diagram.map((text, step) => {
      const chip = document.createElement('span');
      chip.textContent = text;
      chip.style.setProperty('--sequence-delay', Math.min(step, 8) * 32 + 'ms');
      return chip;
    }));
    pattern.hidden = false;
    const outcome = correct ? '정답! ' : button
      ? '고른 수는 ' + button.dataset.value + ', 정답은 ' + question.answer + '이에요. '
      : '시간 초과! 정답은 ' + question.answer + '이에요. ';
    feedback.textContent = outcome + question.explanation;
    feedback.hidden = false;
    run.complete(correct);
  }

  options.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button && run.acceptingInput()) revealAnswer(button);
  });

  return run;
}

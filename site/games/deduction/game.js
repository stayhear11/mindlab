import { shortPuzzleRounds } from '../../shared/difficulty.js';
import { createPuzzleRun } from '../../shared/puzzle-run.js';
import { makeQuestion } from './rules.js';

export function setupDeduction(screen) {
  const root = screen.querySelector('#deduction');
  const clueList = root.querySelector('.deduction-clues');
  const slots = root.querySelector('.deduction-slots');
  const choices = root.querySelector('.deduction-choices');
  const submit = root.querySelector('.deduction-submit');
  const feedback = root.querySelector('.puzzle-feedback');
  let question, order;

  function renderOrder() {
    for (const [index, button] of [...slots.children].entries()) {
      button.textContent = order[index] ?? index + 1;
      button.disabled = !run.answering() || !order[index];
      button.classList.toggle('filled', Boolean(order[index]));
      button.setAttribute('aria-label', (index + 1) + '번째 ' + (order[index] ?? '빈칸'));
    }
    for (const button of choices.children) {
      button.disabled = !run.answering() || order.includes(button.textContent);
    }
    submit.disabled = order.length !== question.options.length;
  }

  const run = createPuzzleRun(screen, root, {
    gameId: 'deduction', name: '디덕션', total: shortPuzzleRounds,
    roundSeconds: 45,
    onTimeout: () => grade(true),
    render(index, title, level) {
      question = makeQuestion(index, level);
      order = [];
      title.textContent = '단서에 맞게 줄을 세우세요';
      clueList.replaceChildren(...question.clues.map(clue => {
        const item = document.createElement('li');
        item.textContent = clue.text;
        return item;
      }));
      slots.style.setProperty('--people', question.options.length);
      choices.style.setProperty('--people', question.options.length);
      slots.replaceChildren(...question.options.map((_, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.index = index;
        return button;
      }));
      choices.replaceChildren(...question.options.map(name => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'quiet';
        button.textContent = name;
        return button;
      }));
      feedback.hidden = true;
      submit.hidden = false;
      renderOrder();
    }
  });

  choices.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled || !run.acceptingInput()) return;
    order.push(button.textContent);
    renderOrder();
    const focus = [...choices.children].find(choice => !choice.disabled) ?? submit;
    if (document.activeElement !== focus) focus.focus({ preventScroll: true });
  });
  slots.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled || !run.acceptingInput()) return;
    const [person] = order.splice(Number(button.dataset.index), 1);
    renderOrder();
    [...choices.children].find(choice => choice.textContent === person).focus({ preventScroll: true });
  });
  function grade(expired) {
    const correct = !expired && question.answer.every((name, index) => name === order[index]);
    const message = expired ? '시간 초과. 정답 순서 · ' : correct ? '정답! ' : '정답 순서 · ';
    feedback.textContent = message + question.answer.join(' → ');
    feedback.hidden = false;
    submit.hidden = true;
    run.complete(correct);
    renderOrder();
    for (const [index, slot] of [...slots.children].entries()) {
      if (order[index]) slot.classList.add(order[index] === question.answer[index] ? 'hit' : 'wrong');
    }
  }

  submit.addEventListener('click', () => {
    if (order.length === question.options.length && run.acceptingInput()) grade(false);
  });

  return run;
}

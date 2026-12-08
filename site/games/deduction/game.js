import { shortPuzzleRounds } from '../../shared/difficulty.js';
import { createPuzzleRun } from '../../shared/puzzle-run.js';
import { makeQuestion } from './rules.js';

const portraitColors = { 하루: 28, 소라: 205, 유나: 323, 준호: 161, 다온: 264, 민재: 53, 보라: 285, 시온: 188 };

function drawPerson(button, name) {
  const portrait = document.createElement('span');
  portrait.className = 'deduction-portrait';
  portrait.setAttribute('aria-hidden', 'true');
  portrait.style.setProperty('--portrait-hue', portraitColors[name]);
  const label = document.createElement('span');
  label.textContent = name;
  button.append(portrait, label);
}

export function setupDeduction(screen) {
  const root = screen.querySelector('#deduction');
  const clueList = root.querySelector('.deduction-clues');
  const slots = root.querySelector('.deduction-slots');
  const choices = root.querySelector('.deduction-choices');
  const submit = root.querySelector('.deduction-submit');
  const feedback = root.querySelector('.puzzle-feedback');
  const prevClue = root.querySelector('.deduction-prev-clue');
  const nextClue = root.querySelector('.deduction-next-clue');
  const clueCount = root.querySelector('.deduction-clue-count');
  let question, order, clueIndex;

  function showClue(index) {
    clueIndex = index;
    [...clueList.children].forEach((item, i) => item.classList.toggle('active-clue', i === index));
    clueCount.value = (index + 1) + ' / ' + clueList.children.length;
    prevClue.disabled = index === 0;
    nextClue.disabled = index === clueList.children.length - 1;
  }
  prevClue.addEventListener('click', () => showClue(clueIndex - 1));
  nextClue.addEventListener('click', () => showClue(clueIndex + 1));

  function changeOrder(change, incoming) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      change();
      renderOrder();
      return;
    }
    const start = new Map([...slots.children, incoming].filter(Boolean)
      .filter(button => button.dataset.person).map(button => [button.dataset.person, button.getBoundingClientRect()]));
    change();
    renderOrder();
    for (const button of slots.children) {
      const from = start.get(button.dataset.person);
      if (!from) continue;
      const to = button.getBoundingClientRect();
      if (from.x === to.x && from.y === to.y) continue;
      button.getAnimations().forEach(animation => animation.cancel());
      button.animate?.([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` },
        { transform: 'none' }], { duration: 220, easing: 'ease-out' });
    }
  }

  function renderOrder() {
    for (const [index, button] of [...slots.children].entries()) {
      const name = order[index] ?? '';
      if (button.dataset.person !== name) {
        button.dataset.person = name;
        button.replaceChildren();
        if (name) drawPerson(button, name);
        else button.textContent = index + 1;
      }
      button.disabled = !run.answering() || !name;
      button.classList.toggle('filled', Boolean(name));
      button.setAttribute('aria-label', (index + 1) + '번째 ' + (name || '빈칸'));
    }
    for (const button of choices.children) {
      button.disabled = !run.answering() || order.includes(button.dataset.person);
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
      const names = new RegExp('(' + question.options.join('|') + ')', 'g');
      clueList.replaceChildren(...question.clues.map(clue => {
        const item = document.createElement('li');
        item.append(...clue.text.split(names).map(part => {
          if (!question.options.includes(part)) return part;
          const label = document.createElement('strong');
          label.textContent = part;
          label.style.setProperty('--portrait-hue', portraitColors[part]);
          return label;
        }));
        return item;
      }));
      showClue(0);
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
        button.dataset.person = name;
        drawPerson(button, name);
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
    changeOrder(() => order.push(button.dataset.person), button);
    const focus = [...choices.children].find(choice => !choice.disabled) ?? submit;
    if (document.activeElement !== focus) focus.focus({ preventScroll: true });
  });
  slots.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled || !run.acceptingInput()) return;
    const person = button.dataset.person;
    changeOrder(() => order.splice(Number(button.dataset.index), 1));
    [...choices.children].find(choice => choice.dataset.person === person).focus({ preventScroll: true });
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

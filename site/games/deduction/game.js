import { shortPuzzleRounds } from '../../shared/difficulty.js';
import { createPuzzleRun } from '../../shared/puzzle-run.js';
import { makeQuestion } from './rules.js';

const portraitColors = { 하루: 28, 소라: 205, 유나: 323, 준호: 161, 다온: 264, 민재: 53, 보라: 285, 시온: 188 };

function drawPerson(button, name) {
  const content = document.createElement('span');
  content.className = 'deduction-person';
  const portrait = document.createElement('span');
  portrait.className = 'deduction-portrait';
  portrait.setAttribute('aria-hidden', 'true');
  portrait.style.setProperty('--portrait-hue', portraitColors[name]);
  const label = document.createElement('span');
  label.textContent = name;
  content.append(portrait, label);
  button.append(content);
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
  let drag, suppressClick = false;

  function showClue(index) {
    clueIndex = index;
    [...clueList.children].forEach((item, i) => item.classList.toggle('active-clue', i === index));
    clueCount.value = (index + 1) + ' / ' + clueList.children.length;
    prevClue.disabled = index === 0;
    nextClue.disabled = index === clueList.children.length - 1;
  }
  prevClue.addEventListener('click', () => showClue(clueIndex - 1));
  nextClue.addEventListener('click', () => showClue(clueIndex + 1));

  function changeOrder(change, incoming, droppedPerson) {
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
      if (button.dataset.person === droppedPerson) continue;
      const from = start.get(button.dataset.person);
      if (!from) continue;
      const to = button.getBoundingClientRect();
      if (from.x === to.x && from.y === to.y) continue;
      button.firstElementChild.animate?.([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` },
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
    submit.disabled = !run.answering() || !order.every(Boolean);
  }

  const run = createPuzzleRun(screen, root, {
    gameId: 'deduction', name: '디덕션', total: shortPuzzleRounds,
    roundSeconds: 45,
    onTimeout: () => grade(true),
    render(index, title, level) {
      question = makeQuestion(index, level);
      order = question.options.map(() => '');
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
    if ((suppressClick && event.detail) || !button || button.disabled || !run.acceptingInput()) return;
    changeOrder(() => { order[order.indexOf('')] = button.dataset.person; }, button);
    const focus = [...choices.children].find(choice => !choice.disabled) ?? submit;
    if (document.activeElement !== focus) focus.focus({ preventScroll: true });
  });
  slots.addEventListener('click', event => {
    const button = event.target.closest('button');
    if ((suppressClick && event.detail) || !button || button.disabled || !run.acceptingInput()) return;
    const person = button.dataset.person;
    changeOrder(() => {
      order.splice(Number(button.dataset.index), 1);
      order.push('');
    });
    [...choices.children].find(choice => choice.dataset.person === person).focus({ preventScroll: true });
  });

  function clearDrag() {
    if (!drag) return;
    const { button, id, ghost, target } = drag;
    drag = null;
    ghost?.remove();
    target?.classList.remove('deduction-drop-target');
    button.classList.remove('deduction-dragging');
    if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
  }

  function dropTarget(event) {
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const slot = hit?.closest('.deduction-slots button');
    if (slot && slots.contains(slot) && slot !== drag.button) return slot;
    if (drag.index !== undefined && hit?.closest('.deduction-choices') === choices) return choices;
    return null;
  }

  root.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    suppressClick = false;
    const button = event.target.closest('.deduction-choices button, .deduction-slots button');
    if (!button || button.disabled || !run.acceptingInput()) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, button,
      person: button.dataset.person, index: button.dataset.index === undefined ? undefined : Number(button.dataset.index) };
    button.setPointerCapture(event.pointerId);
  });

  root.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.ghost) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
      suppressClick = true;
      drag.ghost = document.createElement('div');
      drag.ghost.className = 'deduction-drag-card';
      drag.ghost.setAttribute('aria-hidden', 'true');
      drag.ghost.style.width = drag.button.offsetWidth + 'px';
      drawPerson(drag.ghost, drag.person);
      document.body.append(drag.ghost);
      drag.button.classList.add('deduction-dragging');
    }
    const target = dropTarget(event);
    if (target !== drag.target) {
      drag.target?.classList.remove('deduction-drop-target');
      drag.target = target;
      target?.classList.add('deduction-drop-target');
    }
    drag.ghost.style.left = event.clientX + 'px';
    drag.ghost.style.top = event.clientY + 'px';
  });

  root.addEventListener('pointerup', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const target = drag.ghost && dropTarget(event);
    const { index, person } = drag;
    clearDrag();
    if (!target || !run.acceptingInput()) return;
    changeOrder(() => {
      if (target === choices) order[index] = '';
      else {
        const destination = Number(target.dataset.index);
        if (index !== undefined) order[index] = order[destination];
        order[destination] = person;
      }
    }, null, person);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    root.addEventListener(type, event => { if (drag?.id === event.pointerId) clearDrag(); });
  }

  function grade(expired) {
    clearDrag();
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
    if (order.every(Boolean) && run.acceptingInput()) grade(false);
  });

  return {
    ...run,
    stop() { clearDrag(); run.stop(); },
    setPaused(paused) { if (paused) clearDrag(); run.setPaused(paused); },
    setPlayable(ready) { if (!ready) clearDrag(); run.setPlayable(ready); }
  };
}

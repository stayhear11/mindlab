import { createScoreboard } from '../../shared/puzzle-score.js';
import { makeQuestion, questionCount } from './rules.js';

export function setupSequence(screen) {
  const root = screen.querySelector('#sequence');
  const title = screen.querySelector('#solo-phase');
  const row = root.querySelector('.sequence-row');
  const options = root.querySelector('.sequence-options');
  const pattern = root.querySelector('.sequence-pattern');
  const feedback = root.querySelector('.sequence-feedback');
  const next = root.querySelector('.puzzle-next');
  const score = createScoreboard(screen, 'sequence', questionCount);
  let phase = 'idle';
  let index, question, level;

  function renderTerms(last) {
    row.replaceChildren(...[...question.terms, last].map(value => {
      const term = document.createElement('li');
      term.textContent = value;
      return term;
    }));
  }

  function showQuestion() {
    phase = 'answering';
    question = makeQuestion(index, level);
    score.showRound(index + 1);
    title.textContent = '다음에 올 수는?';
    row.style.setProperty('--sequence-columns', question.terms.length + 1);
    options.style.setProperty('--sequence-columns', question.options.length);
    renderTerms('?');
    feedback.hidden = true;
    pattern.hidden = true;
    next.hidden = true;
    options.replaceChildren(...question.options.map(value => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiet';
      button.textContent = value;
      button.dataset.value = value;
      return button;
    }));
  }

  options.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (phase !== 'answering' || !button) return;
    phase = 'feedback';
    const correct = Number(button.dataset.value) === question.answer;
    if (correct) score.award();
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
    feedback.textContent = (correct ? '정답! ' : '고른 수는 ' + button.dataset.value + ', 정답은 ' + question.answer + '이에요. ') + question.explanation;
    feedback.hidden = false;
    next.textContent = index === questionCount - 1 ? '결과 보기' : '다음 문제';
    next.hidden = false;
    next.focus({ preventScroll: true });
  });

  next.addEventListener('click', () => {
    if (phase !== 'feedback') return;
    if (++index < questionCount) {
      showQuestion();
      title.focus({ preventScroll: true });
      return;
    }
    phase = 'finished';
    root.hidden = true;
    title.textContent = '시퀀스 완료';
    score.finish();
    screen.querySelector('#solo-replay').focus({ preventScroll: true });
  });

  return {
    start(difficulty = 'Normal') {
      level = difficulty;
      score.reset(level);
      root.hidden = false;
      index = 0;
      showQuestion();
    },
    stop() { phase = 'idle'; root.hidden = true; },
    active() { return phase !== 'idle' && phase !== 'finished'; }
  };
}

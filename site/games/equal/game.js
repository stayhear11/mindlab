import { countdownTime } from '../../shared/difficulty.js';
import { symbols, isEquation, createSecret, createOpponent, grade } from './rules.js';

const settings = {
  Easy: { lengths: [6, 7], guessTime: 120_000 },
  Normal: { lengths: [7, 8], guessTime: 90_000 },
  Hard: { lengths: [9], guessTime: 60_000 }
};
const composeTime = 120_000;
const revealTime = 3_000;
const labels = { correct: '자리 일치', present: '기호 일치', absent: '없음' };
const symbolNames = { '+': '더하기', '×': '곱하기', '÷': '나누기', '-': '빼기', '^': '거듭제곱', '=': '등호' };

export function setupEqual(onOpeningChange) {
  const byId = id => document.getElementById(id);
  const board = byId('board');
  const palette = byId('palette');
  const submit = byId('submit');
  const clear = byId('clear');
  const editor = byId('editor');
  const feedback = byId('feedback');
  const phaseLabel = byId('phase');
  const again = byId('again');
  const instruction = byId('instruction');
  const clock = byId('clock');
  const bar = byId('time-bar');
  const countdown = byId('equal-countdown');
  const countdownValue = byId('equal-countdown-value');
  const aiSubmission = byId('ai-submission');
  const aiSubmissionTiles = byId('ai-submission-tiles');

  let phase = 'idle';
  let playable = false;
  let length, tiles, secret, opponent, playerSecret, playerMove, aiMove;
  let level = 'Normal';
  let roundTime;
  let round, deadline, aiDue, timer, selected, drag, suppressClick, submittedAt;
  let nextRoundAt, nextRoundTimer;
  let openingRemaining, openingEnd;

  function setClock(milliseconds) {
    const seconds = Math.ceil(milliseconds / 1000);
    clock.value = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    clock.classList.toggle('urgent', seconds <= 10);
    bar.style.width = (milliseconds / roundTime * 100) + '%';
  }

  function tileButton() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tile';
    return button;
  }

  for (const value of symbols) {
    const button = tileButton();
    button.dataset.symbol = value;
    button.classList.toggle('equal-sign', value === '=');
    button.classList.toggle('operator', !/^\d$/.test(value));
    button.textContent = value;
    button.setAttribute('aria-label', symbolNames[value] ?? value);
    palette.append(button);
  }

  function renderTiles() {
    tiles.forEach((value, index) => {
      const button = board.children[index];
      if (button.textContent !== (value || '·')) {
        button.textContent = value || '·';
        if (value && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          button.animate?.([{ transform: 'scale(.86)' }, { transform: 'scale(1)' }], { duration: 155, easing: 'ease-out' });
        }
      }
      button.classList.toggle('filled', Boolean(value));
      button.classList.toggle('equal-sign', value === '=');
      button.setAttribute('aria-label', (index + 1) + '번 칸, ' + (symbolNames[value] ?? value ?? '빈칸'));
      button.setAttribute('aria-pressed', String(selected === index));
    });
    for (const button of palette.children) {
      const value = button.dataset.symbol;
      const disabled = phase === 'compose' && tiles.includes(value);
      if (disabled && document.activeElement === button) {
        board.children[tiles.indexOf(value)].focus({ preventScroll: true });
      }
      button.disabled = disabled;
      button.setAttribute('aria-pressed', String(selected === value));
    }
    submit.disabled = phase === 'compose' ? !isEquation(tiles) : !tiles.every(Boolean);
    editor.classList.toggle('equation-ready', phase === 'compose' && !submit.disabled);
    clear.disabled = !tiles.some(Boolean);
  }

  function resetBoard() {
    tiles = Array(length).fill(null);
    board.style.setProperty('--count', length);
    board.replaceChildren(...tiles.map((_, index) => {
      const button = tileButton();
      button.classList.add('slot');
      button.dataset.slot = index;
      return button;
    }));
    selected = null;
  }

  function startPhase(which) {
    clearTimeout(nextRoundTimer);
    const wasOpening = phase === 'opening';
    phase = which;
    if (wasOpening) onOpeningChange?.();
    roundTime = which === 'compose' ? composeTime : settings[level].guessTime;
    if (which === 'guess') resetBoard();
    playerMove = null;
    aiMove = null;
    submittedAt = null;
    const now = Date.now();
    deadline = now + roundTime;
    aiDue = now + 2400 + Math.random() * 3600;
    byId('round').textContent = level + ' · ' + length + '칸 · ' + (phase === 'compose' ? '준비' : round + '라운드');
    phaseLabel.textContent = phase === 'compose' ? '내 등식 만들기' : 'AI의 등식 추측하기';
    instruction.textContent = phase === 'compose'
      ? '=를 포함해 모든 칸에 서로 다른 타일을 놓고 등식을 완성하세요.'
      : '같은 타일을 여러 번 쓸 수 있어요.';
    countdown.hidden = true;
    instruction.hidden = false;
    editor.inert = false;
    editor.hidden = false;
    feedback.hidden = true;
    clock.hidden = false;
    bar.parentElement.hidden = false;
    setClock(roundTime);
    renderTiles();
    clearInterval(timer);
    timer = setInterval(tick, 125);
  }

  function updateOpening() {
    const now = Date.now();
    if (!playable || document.hidden) {
      if (openingEnd !== null) openingRemaining = Math.max(0, openingEnd - now);
      openingEnd = null;
      return;
    }
    openingEnd ??= now + openingRemaining;
    const remaining = openingEnd - now;
    if (remaining <= 0) {
      startPhase('compose');
      return;
    }
    countdown.hidden = false;
    const value = String(Math.ceil(remaining / 1000));
    if (countdownValue.textContent !== value) countdownValue.textContent = value;
  }

  function tick() {
    if (phase === 'opening') {
      updateOpening();
      return;
    }
    if (phase === 'reveal') {
      if (!playable || document.hidden || Date.now() < nextRoundAt) return;
      round++;
      startPhase('guess');
      if (document.activeElement === document.body) phaseLabel.focus({ preventScroll: true });
      return;
    }
    if (phase !== 'compose' && phase !== 'guess') return;
    const now = Date.now();
    if (!aiMove && now >= aiDue) aiMove = phase === 'compose' ? secret : opponent.guess();
    if (playerMove && aiMove) {
      if (phase === 'compose') {
        if (!playable) return;
        playerSecret = playerMove;
        startPhase('guess');
        phaseLabel.focus();
      } else reveal();
      return;
    }
    if (now >= deadline) {
      setClock(0);
      if (phase === 'guess' && aiMove) showAiSubmission(grade(aiMove, playerSecret));
      finish('패배', '제한 시간 안에 제출하지 못했어요.');
      return;
    }
    setClock(deadline - (submittedAt ?? now));
  }

  function scoreRow(guess, colors, solved = false, animated = false) {
    const row = document.createElement('div');
    row.className = 'tiles score-row';
    if (solved) row.classList.add('solved-row');
    if (animated) row.classList.add('equal-reveal-row');
    row.style.setProperty('--count', length);
    for (const [index, tile] of guess.entries()) {
      const cell = document.createElement('span');
      const color = colors?.[index];
      cell.className = 'tile ' + (color ?? 'filled');
      cell.textContent = tile;
      cell.style.setProperty('--tile-delay', index * 55 + 'ms');
      if (solved) {
        cell.style.setProperty('--tile-hue', Math.round(index * 285 / (guess.length - 1)));
      }
      if (color) cell.setAttribute('aria-label', tile + ', ' + labels[color]);
      row.append(cell);
    }
    return row;
  }

  function appendHistory(mine, theirs) {
    const entry = document.createElement('article');
    const heading = document.createElement('h3');
    heading.textContent = round + '라운드';
    entry.append(heading);
    for (const [name, guess, colors] of [['나', playerMove, mine], ['AI', aiMove, theirs]]) {
      const label = document.createElement('p');
      label.textContent = name;
      entry.append(label, scoreRow(guess, colors));
    }
    byId('history').hidden = false;
    byId('rounds').prepend(entry);
  }

  function showAiSubmission(colors) {
    byId('ai-submission-title').textContent = round + '라운드 · AI 제출 결과';
    aiSubmissionTiles.replaceChildren(scoreRow(aiMove, colors, false, true));
    byId('equal-legend').hidden = false;
    aiSubmission.hidden = false;
  }

  function showFeedback() {
    endDrag();
    clearInterval(timer);
    editor.hidden = true;
    feedback.hidden = false;
    clock.hidden = true;
    bar.parentElement.hidden = true;
    byId('result').replaceChildren();
  }

  function reveal() {
    const mine = grade(playerMove, secret);
    const theirs = grade(aiMove, playerSecret);
    opponent.observe(aiMove, theirs);
    appendHistory(mine, theirs);
    showAiSubmission(theirs);
    const count = colors => colors.filter(color => color === 'correct').length;
    const wins = count(mine) === length;
    const loses = count(theirs) === length;
    if (wins || loses) {
      if (wins && loses) finish('무승부', '같은 라운드에 둘 다 등식을 맞혔어요.', true);
      else if (wins) finish('승리', 'AI의 등식을 모두 맞혔어요.', true);
      else finish('패배', 'AI가 먼저 내 등식을 맞혔어요.');
      return;
    }
    phase = 'reveal';
    showFeedback();
    phaseLabel.textContent = '채점 결과';
    instruction.textContent = '자리 일치 · 나 ' + count(mine) + '/' + length + '칸 · AI ' + count(theirs) + '/' + length + '칸. 3초 후 다음 추측을 시작해요.';
    const label = document.createElement('p');
    label.textContent = '내 추측';
    byId('result').append(label, scoreRow(playerMove, mine, false, true));
    again.hidden = true;
    nextRoundAt = Date.now() + revealTime;
    nextRoundTimer = setTimeout(tick, revealTime);
  }

  function finish(title, message, solved = false) {
    phase = 'finished';
    showFeedback();
    phaseLabel.textContent = title;
    instruction.textContent = message;
    const label = document.createElement('p');
    label.textContent = solved ? '모든 칸을 맞혔어요' : 'AI의 등식';
    const colors = solved ? secret.map(() => 'correct') : undefined;
    byId('result').append(label, scoreRow(secret, colors, solved));
    again.hidden = false;
    again.focus();
  }

  function place(source, target) {
    if (!playable || playerMove || (phase !== 'compose' && phase !== 'guess')) return;
    if (typeof source === 'number') {
      if (target === null) tiles[source] = null;
      else [tiles[source], tiles[target]] = [tiles[target], tiles[source]];
    } else if (target !== null && (phase !== 'compose' || !tiles.includes(source))) {
      tiles[target] = source;
    }
    selected = null;
    renderTiles();
  }

  function sourceOf(button) {
    return button.dataset.slot === undefined ? button.dataset.symbol : Number(button.dataset.slot);
  }

  editor.addEventListener('click', event => {
    const button = event.target.closest('.tile');
    if (!button || (suppressClick && event.detail > 0)) return;
    const source = sourceOf(button);
    if (typeof source === 'string') {
      if (typeof selected === 'number') place(source, selected);
      else {
        const empty = tiles.indexOf(null);
        if (empty >= 0) place(source, empty);
        else { selected = source; renderTiles(); }
      }
    } else if (selected === source) place(source, null);
    else if (selected !== null) place(selected, source);
    else { selected = source; renderTiles(); }
  });
  board.addEventListener('keydown', event => {
    if (event.key === 'Backspace' || event.key === 'Delete') {
      const slot = event.target.closest('[data-slot]');
      if (slot) { event.preventDefault(); place(Number(slot.dataset.slot), null); }
    }
  });

  function endDrag() {
    drag?.ghost?.remove();
    drag?.target?.classList.remove('drop-target');
    drag?.button.classList.remove('dragging');
    palette.classList.remove('drop-target');
    drag = null;
  }

  editor.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    suppressClick = false;
    const button = event.target.closest('.tile');
    if (!button || button.disabled || (button.classList.contains('slot') && !button.classList.contains('filled'))) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, button, source: sourceOf(button) };
    // Capture on the tile so a stationary touch keeps its ordinary click behavior.
    button.setPointerCapture(event.pointerId);
  });

  editor.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.ghost) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
      suppressClick = true;
      drag.ghost = document.createElement('span');
      drag.ghost.className = 'tile ghost';
      drag.ghost.textContent = drag.button.textContent;
      drag.button.classList.add('dragging');
      document.body.append(drag.ghost);
    }
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    drag.target?.classList.remove('drop-target');
    drag.target = hit?.closest('.slot');
    drag.target?.classList.add('drop-target');
    palette.classList.toggle('drop-target', typeof drag.source === 'number' && Boolean(hit?.closest('#palette')));
    drag.ghost.style.left = event.clientX + 'px';
    drag.ghost.style.top = event.clientY + 'px';
  });

  editor.addEventListener('pointerup', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const hit = drag.ghost && document.elementFromPoint(event.clientX, event.clientY);
    const slot = hit?.closest('.slot');
    const source = drag.source;
    endDrag();
    if (slot) place(source, Number(slot.dataset.slot));
    else if (hit?.closest('#palette') && typeof source === 'number') place(source, null);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    editor.addEventListener(type, event => { if (drag?.id === event.pointerId) endDrag(); });
  }

  clear.addEventListener('click', () => { tiles.fill(null); selected = null; renderTiles(); });
  submit.addEventListener('click', () => {
    const now = Date.now();
    if (now >= deadline) { tick(); return; }
    if (!playable || submit.disabled || playerMove) return;
    endDrag();
    playerMove = [...tiles];
    submittedAt = now;
    if (phase === 'compose') {
      byId('player-equation-tiles').replaceChildren(scoreRow(playerMove));
      byId('equal-sidebar').hidden = false;
    }
    editor.hidden = true;
    instruction.textContent = '제출 완료 · AI의 제출을 기다리는 중';
    phaseLabel.focus();
    tick();
  });
  document.addEventListener('visibilitychange', () => { if (phase === 'opening' || !document.hidden) tick(); });
  again.addEventListener('click', () => { start(); phaseLabel.focus(); });

  function start(difficulty = level) {
    level = difficulty;
    const { lengths } = settings[level];
    length = lengths[Math.floor(Math.random() * lengths.length)];
    secret = createSecret(length, level);
    opponent = createOpponent(length);
    round = 1;
    byId('equal-sidebar').hidden = true;
    byId('player-equation-tiles').replaceChildren();
    byId('rounds').replaceChildren();
    byId('history').hidden = true;
    byId('history').open = false;
    byId('equal-legend').hidden = true;
    aiSubmission.hidden = true;
    aiSubmissionTiles.replaceChildren();

    clearInterval(timer);
    clearTimeout(nextRoundTimer);
    phase = 'opening';
    onOpeningChange?.();
    openingRemaining = countdownTime;
    openingEnd = null;
    byId('round').textContent = level + ' · ' + length + '칸 · 준비';
    byId('equal-countdown-level').textContent = level;
    phaseLabel.textContent = '곧 시작해요';
    countdown.hidden = true;
    countdownValue.textContent = '';
    instruction.hidden = true;
    editor.inert = true;
    editor.hidden = false;
    resetBoard();
    renderTiles();
    feedback.hidden = true;
    clock.hidden = true;
    bar.parentElement.hidden = true;
    updateOpening();
    timer = setInterval(tick, 125);
  }

  return {
    start,
    setPlayable(ready) {
      playable = ready;
      if (!ready) endDrag();
      if (ready || phase === 'opening') tick();
    },
    stop() {
      endDrag();
      clearInterval(timer);
      clearTimeout(nextRoundTimer);
      phase = 'idle';
    },
    isOpening() { return phase === 'opening'; },
    active() { return phase !== 'idle' && phase !== 'finished'; },
  };
}

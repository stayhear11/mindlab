import { createDuelClock } from '../../shared/duel-clock.js';
import { aiMove, drawTile, legalMoves, place, roundSeconds, shapes, side } from './rules.js';

export function setupTerritory(screen) {
  const root = screen.querySelector('#territory');
  const query = selector => root.querySelector(selector);
  const title = screen.querySelector('#solo-phase');
  const clock = createDuelClock(screen.querySelector('#solo-clock'));
  const market = query('.territory-offer');
  const rotate = query('.territory-rotate');
  const confirm = query('.territory-place');
  const replay = query('.duel-replay');
  const status = query('.duel-feedback');
  const boardElement = query('.territory-board');
  const cells = Array.from({ length: side ** 2 }, (_, index) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.addEventListener('click', () => {
      clock.update();
      if (phase !== 'player') return;
      preview = options.find(move => move.anchor === index);
      renderBoard();
    });
    boardElement.append(cell);
    return cell;
  });

  let board, offer, difficulty, selection, rotation, moves, options, preview, placedCells, passes;
  let phase = 'idle';

  function renderBoard() {
    const anchors = new Set(options.map(move => move.anchor));
    cells.forEach((cell, index) => {
      const owner = board[index];
      const column = index % side;
      const allowed = anchors.has(index);
      cell.dataset.owner = owner;
      cell.classList.toggle('edge-top', owner > 0 && board[index - side] !== owner);
      cell.classList.toggle('edge-bottom', owner > 0 && board[index + side] !== owner);
      cell.classList.toggle('edge-left', owner > 0 && (column === 0 || board[index - 1] !== owner));
      cell.classList.toggle('edge-right', owner > 0 && (column === side - 1 || board[index + 1] !== owner));
      cell.classList.toggle('valid', allowed);
      cell.classList.toggle('preview', preview?.cells.includes(index) ?? false);
      cell.classList.toggle('just-claimed', placedCells.includes(index));
      if (placedCells.includes(index)) cell.style.setProperty('--claim-delay', placedCells.indexOf(index) * 42 + 'ms');
      cell.disabled = phase !== 'player' || !allowed;
      cell.setAttribute('aria-label', `${Math.floor(index / side) + 1}행 ${index % side + 1}열${owner ? owner === 1 ? ', 내 땅' : ', AI 땅' : ''}`);
    });
    confirm.disabled = !preview || phase !== 'player';
  }

  const score = player => board.filter(owner => owner === player).length;

  function renderControls() {
    const myTurn = phase === 'player';
    query('.territory-player-score').textContent = score(1) + '칸';
    query('.territory-ai-score').textContent = score(2) + '칸';
    rotate.disabled = !myTurn || shapes[offer[selection]].length === 1;
    Array.from(market.children).forEach((button, slot) => {
      const selected = slot === selection;
      const shape = shapes[offer[slot]][selected ? rotation : 0];
      button.disabled = !myTurn;
      button.setAttribute('aria-pressed', String(selected && myTurn));
      button.setAttribute('aria-label', `타일 ${slot + 1}번, ${shape.length}칸`);
      button.replaceChildren(...shape.map(([row, col]) => {
        const tile = document.createElement('i');
        tile.style.gridArea = `${row + 1} / ${col + 1}`;
        return tile;
      }));
    });
    renderBoard();
  }

  function selectTile(slot, angle) {
    selection = slot;
    rotation = angle;
    preview = undefined;
    options = moves.filter(move => move.slot === slot && move.rotation === angle);
    status.textContent = options.length ? '표시된 위치를 눌러 미리 보세요.' : '이 방향에 놓을 자리가 없어요.';
    renderControls();
  }

  for (let slot = 0; slot < 3; slot++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => {
      clock.update();
      if (phase === 'player') selectTile(slot, 0);
    });
    market.append(button);
  }
  rotate.addEventListener('click', () => {
    clock.update();
    if (phase !== 'player') return;
    selectTile(selection, (rotation + 1) % shapes[offer[selection]].length);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      market.children[selection].animate?.([{ transform: 'rotate(-12deg) scale(.94)' }, { transform: 'none' }],
        { duration: 210, easing: 'ease-out' });
    }
  });
  confirm.addEventListener('click', () => {
    clock.update();
    if (phase === 'player' && preview) completeTurn(1, preview);
  });

  function completeTurn(player, move, expired = false) {
    placedCells = move?.cells ?? [];
    if (move) {
      board = place(board, move, player);
      offer[move.slot] = drawTile();
      passes = 0;
    } else {
      passes++;
    }
    if (passes === 2 || !board.includes(0)) {
      phase = 'finished';
      clock.stop();
      const difference = score(1) - score(2);
      title.textContent = difference > 0 ? '승리' : difference < 0 ? '패배' : '무승부';
      status.textContent = board.includes(0) ? '양쪽이 연속으로 패스했어요.' : '모든 칸을 채웠어요.';
      options = [];
      preview = undefined;
      renderControls();
      replay.hidden = false;
      replay.focus({ preventScroll: true });
      return;
    }

    const notice = move ? (player === 2 ? `AI가 ${move.cells.length}칸을 차지했어요.` : '') :
      expired ? '시간이 지나 패스했어요.' : player === 1 ? '내가 놓을 자리가 없어 패스했어요.' : 'AI가 놓을 자리가 없어 패스했어요.';
    startTurn(3 - player, notice);
  }

  function startTurn(player, notice = '') {
    phase = player === 1 ? 'player' : 'ai';
    title.textContent = player === 1 ? '내 차례' : 'AI 차례';
    preview = undefined;
    options = [];
    rotation = 0;
    selection = 0;
    if (player === 2) {
      status.textContent = notice || 'AI가 타일을 고르고 있어요.';
      renderControls();
      clock.start(520, () => completeTurn(2, aiMove(difficulty, board, offer)), false);
      return;
    }

    moves = legalMoves(board, offer, 1);
    if (!moves.length) {
      phase = 'passing';
      status.textContent = '놓을 자리가 없어요.';
      renderControls();
      clock.start(550, () => completeTurn(1, null), false);
      return;
    }
    selectTile(moves[0].slot, moves[0].rotation);
    if (notice) status.textContent = notice;
    clock.start(roundSeconds * 1000, () => completeTurn(1, null, true));
  }

  return {
    start(level) {
      difficulty = level;
      board = Array(side ** 2).fill(0);
      board[0] = 1;
      board[board.length - 1] = 2;
      offer = Array.from({ length: 3 }, () => drawTile());
      placedCells = [];
      passes = 0;
      root.hidden = false;
      replay.hidden = true;
      startTurn(1);
    },
    stop() {
      clock.stop();
      root.hidden = true;
      phase = 'idle';
    },
    setPlayable: clock.setPlayable,
    setPaused: clock.setPaused,
    active: () => phase !== 'idle' && phase !== 'finished'
  };
}

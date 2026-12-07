import { requireGameOrientation } from './shared/game-orientation.js';
import { setupPwa } from './shared/pwa.js';
import { setupEqual } from './games/equal/game.js';

const home = document.querySelector('#home');
const equal = document.querySelector('#equal');
const dialog = document.querySelector('#dialog');
const dialogCancel = document.querySelector('#dialog-cancel');
const dialogOk = document.querySelector('#dialog-ok');

function popup(title, message, confirmLabel = '확인') {
  document.querySelector('#dialog-title').textContent = title;
  document.querySelector('#dialog-copy').textContent = message;
  dialogCancel.hidden = confirmLabel === '확인';
  dialogOk.textContent = confirmLabel;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise(resolve => dialog.addEventListener('close', () =>
    resolve(dialog.returnValue === 'ok'), { once: true }));
}

const game = setupEqual();
const equalLayout = document.querySelector('#equal-layout');
const startScreen = document.querySelector('#equal-start-screen');
const startButton = document.querySelector('#equal-start');
const phaseLabel = document.querySelector('#phase');
const orientationNotice = document.querySelector('#orientation-notice');
const howTo = document.querySelector('#how-to');
let releaseOrientation;
let matchStarted = false;

function play() {
  home.hidden = true;
  equal.hidden = false;
  document.body.classList.add('in-game');
  window.scrollTo(0, 0);
  matchStarted = false;
  releaseOrientation = requireGameOrientation('landscape', ready => {
    equalLayout.hidden = !ready || !matchStarted;
    startScreen.hidden = !ready || matchStarted;
    howTo.hidden = !ready;
    orientationNotice.hidden = ready;
    game.setPlayable(ready);
    if (!ready) {
      if (!dialog.open) document.querySelector('#orientation-title').focus({ preventScroll: true });
      return;
    }
    if (!dialog.open) (matchStarted ? phaseLabel : startButton).focus({ preventScroll: true });
  });
}

const games = [
  ['이퀄', 'Equal', '=', '숫자와 연산기호를 배치해 등식 완성', 'violet'],
  ['리콜', 'Recall', '◉', '기억력 테스트', 'yellow'],
  ['시퀀스', 'Sequence', '⋯', '규칙 및 패턴 찾기', 'blue'],
  ['디덕션', 'Deduction', '◇', '논리 추리', 'pink'],
  ['미러', 'Mirror', '◐', '도형 및 공간지각 퍼즐', 'mint'],
  ['포커스', 'Focus', '⊙', '집중력 및 관찰력 테스트', 'peach'],
  ['메이즈', 'Maze', '⊞', '최적 경로 찾기', 'blue'],
];
for (const [name, english, icon, description, color] of games) {
  const button = document.createElement('button');
  button.className = 'game-card';
  button.innerHTML = `
    <span class="game-icon ${color}" aria-hidden="true">${icon}</span>
    <span class="card-text"><strong>${name}</strong><small>${english}</small><span>${description}</span></span>
    <span class="chevron" aria-hidden="true"></span>`;
  button.addEventListener('click', english === 'Equal' ? play : () => popup(name, '미구현'));
  document.querySelector('#games').append(button);
}
document.querySelector('#play').addEventListener('click', play);
startButton.addEventListener('click', () => {
  if (equal.hidden || startScreen.hidden) return;
  matchStarted = true;
  startScreen.hidden = true;
  equalLayout.hidden = false;
  game.start();
  phaseLabel.focus({ preventScroll: true });
});
document.querySelector('#back').addEventListener('click', async () => {
  if (game.active() && !await popup('대결에서 나갈까요?', '현재 대결이 종료됩니다.', '나가기')) return;
  game.stop();
  releaseOrientation();
  document.body.classList.remove('in-game');
  equal.hidden = true;
  home.hidden = false;
  document.querySelector('#play').focus();
  applyPwaUpdate();
});
howTo.addEventListener('click', () => popup('이퀄 게임 방법', [
  '1. 모든 칸을 채워 좌변과 우변이 같은 등식을 만드세요. 처음에는 같은 타일을 두 번 쓸 수 없고 =가 꼭 필요합니다. ^는 거듭제곱입니다.',
  '2. 타일을 끌어 놓아 배치하거나 교체하세요. 타일을 아래 타일함으로 끌면 뺄 수 있습니다. 탭으로도 조작할 수 있습니다.',
  '3. 추측에서는 같은 타일을 여러 번 쓸 수 있습니다. 두 쪽이 제출하면 초록은 자리 일치, 노랑은 기호 일치, 빨강은 없음으로 채점합니다.',
  '4. 등식 만들기와 매 추측의 제한 시간은 각각 1분 30초입니다. 먼저 모든 칸을 맞히면 승리하고, 같은 라운드에 맞히면 무승부입니다.',
].join('\n\n')));

const intro = document.querySelector('#intro');
intro.addEventListener('animationend', event => {
  if (event.target === intro) intro.remove();
});
setTimeout(() => intro.remove(), 3000);
const applyPwaUpdate = setupPwa(popup, () => !home.hidden && !dialog.open);
dialog.addEventListener('close', applyPwaUpdate);

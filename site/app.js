import { difficulties, countdownTime, shortPuzzleRounds } from './shared/difficulty.js';
import { requireGameOrientation } from './shared/game-orientation.js';
import { setupPwa } from './shared/pwa.js';
import { catalogArt } from './shared/catalog-art.js';
import { setupEqual } from './games/equal/game.js';
import { setupRecall } from './games/recall/game.js';
import { setupSequence } from './games/sequence/game.js';
import { setupDeduction } from './games/deduction/game.js';
import { setupMirror } from './games/mirror/game.js';
import { setupFocus } from './games/focus/game.js';
import { setupBid } from './games/bid/game.js';
import { setupTerritory } from './games/territory/game.js';
import { setupMaze } from './games/maze/game.js';

const home = document.querySelector('#home');
const equal = document.querySelector('#equal');
const solo = document.querySelector('#solo');
const dialog = document.querySelector('#dialog');
const dialogCancel = document.querySelector('#dialog-cancel');
const dialogOk = document.querySelector('#dialog-ok');
const standalone = matchMedia('(display-mode: standalone)');
const isInstalled = () => standalone.matches || navigator.standalone === true;
let closeWatcher;

function disarmCloseWatcher() {
  closeWatcher?.destroy();
  closeWatcher = null;
}

function armCloseWatcher() {
  if (closeWatcher || exiting || dialog.open || !isInstalled() || !('CloseWatcher' in window)) return;
  closeWatcher = new CloseWatcher();
  closeWatcher.addEventListener('close', () => {
    closeWatcher = null;
    handleBackRequest();
  }, { once: true });
}

function popup(title, message, confirmLabel = '확인', cancelLabel = '취소') {
  document.querySelector('#dialog-title').textContent = title;
  document.querySelector('#dialog-copy').textContent = message;
  dialogCancel.hidden = confirmLabel === '확인';
  dialogOk.textContent = confirmLabel;
  dialogCancel.textContent = cancelLabel;
  dialog.returnValue = '';
  disarmCloseWatcher();
  dialog.showModal();
  const game = session?.entry.game;
  game?.setPaused?.(true);
  syncCountdown();
  return new Promise(resolve => dialog.addEventListener('close', () => {
    game?.setPaused?.(false);
    resolve(dialog.returnValue === 'ok');
    // Apply pending navigation decisions before resuming Back and update handling.
    queueMicrotask(() => {
      armCloseWatcher();
      applyPwaUpdate();
    });
  }, { once: true }));
}

const select = id => document.getElementById(id);
const equalScreen = {
  root: equal, layout: select('equal-layout'), startScreen: select('equal-start-screen'),
  picker: select('equal-start-screen').querySelector('.difficulty-picker'), back: select('back'), help: select('how-to'),
  phase: select('phase'), orientationNotice: select('orientation-notice'),
  orientationTitle: select('orientation-title')
};
const soloScreen = {
  root: solo, layout: select('solo-layout'), startScreen: select('solo-start-screen'),
  picker: select('solo-start-screen').querySelector('.difficulty-picker'), back: select('solo-back'), help: select('solo-help'),
  phase: select('solo-phase'), orientationNotice: select('solo-orientation'),
  orientationTitle: select('solo-orientation-title')
};

const shortRoundHelp = difficulties.map(level => level + ' ' + shortPuzzleRounds[level] + '라운드').join(' · ');

const games = [
  {
    name: '이퀄', english: 'Equal', icon: '=', description: '숫자와 연산기호를 배치해 등식 완성', color: 'violet',
    featuredDescription: '색 단서로 AI의 등식을 먼저 맞히세요.',
    intro: ['숨겨진 등식을 먼저 맞혀요', '서로 다른 숫자와 연산 기호를 배치해 양쪽 값이 같은 내 등식을 만드세요.', '내 등식을 만드는 데 120초, AI 등식 추측마다 60초가 주어져요. 초록은 자리까지 일치, 노랑은 기호만 일치, 빨강은 없는 기호예요.'],
    screen: equalScreen, game: setupEqual(syncGameHelp), orientation: 'landscape', versus: true,
    help: [
      '1. 모든 칸을 채워 좌변과 우변이 같은 등식을 만드세요. 처음에는 같은 타일을 두 번 쓸 수 없고 =가 꼭 필요합니다. ^는 거듭제곱입니다.',
      '2. 타일을 끌어 놓아 배치하거나 교체하세요. 타일을 아래 타일함으로 끌면 뺄 수 있습니다. 탭으로도 조작할 수 있습니다.',
      '3. 추측에서는 같은 타일을 여러 번 쓸 수 있습니다. 두 쪽이 제출하면 초록은 자리 일치, 노랑은 기호 일치, 빨강은 없음으로 채점합니다.',
      '4. 등식 만들기는 120초, 매 추측은 모든 난이도에서 60초입니다. 먼저 모든 칸을 맞히면 승리하고, 같은 라운드에 맞히면 무승부입니다.'
    ]
  },
  {
    name: '리콜', english: 'Recall', icon: '◉', description: '잠깐 빛난 칸의 위치 기억하기', color: 'yellow',
    featuredDescription: '잠깐 빛난 칸을 기억해 모두 고르세요.',
    intro: ['빛이 꺼져도 자리는 기억해요', '격자에서 잠깐 빛나는 칸의 위치를 기억하세요. 불이 꺼지면 10초 안에 같은 칸을 순서에 상관없이 고르세요.', '확인을 누르거나 시간이 다 되면 선택한 칸을 채점해요. 빛난 칸을 모두 맞히면 1점을 얻습니다.'],
    screen: soloScreen, game: setupRecall(solo), orientation: 'portrait',
    help: [
      '빛나는 칸의 위치를 기억하세요. 불이 꺼지면 10초 안에 같은 위치를 순서에 상관없이 선택하세요.',
      '표시된 칸 수만큼 고르고 확인을 누르세요. 시간이 다 되면 그때까지 고른 칸을 채점해요.',
      '한 문제의 모든 위치를 맞히면 1점이에요. ' + shortRoundHelp
    ]
  },
  {
    name: '시퀀스', english: 'Sequence', icon: '⋯', description: '숫자 배열의 규칙을 찾아 다음 수 고르기', color: 'blue',
    featuredDescription: '배열의 규칙을 찾아 다음 수를 고르세요.',
    intro: ['다음 숫자에는 이유가 있어요', '왼쪽부터 배열된 숫자들의 규칙을 찾아 물음표에 들어갈 수를 보기에서 고르세요.', '예를 들어 2, 5, 8 다음에는 11이 와요. 답을 고르면 규칙을 확인할 수 있고, 문제마다 30초씩 총 10문제를 풉니다.'],
    screen: soloScreen, game: setupSequence(solo), orientation: 'landscape',
    help: [
      '왼쪽부터 수를 보고 물음표에 들어갈 다음 수를 고르세요. Hard는 보기가 6개입니다.',
      '문제마다 30초가 주어져요. 보기를 누르거나 시간이 끝나면 정답과 규칙을 보여줘요.'
    ]
  },
  {
    name: '디덕션', english: 'Deduction', icon: '◇', description: '단서를 읽고 사람들의 순서 추리하기', color: 'pink',
    featuredDescription: '단서를 읽고 사람들을 순서대로 배치하세요.',
    intro: ['단서를 이어 순서를 밝혀요', '단서를 모두 만족하도록 사람들을 맨 앞부터 차례대로 배치하세요. ‘민아가 준호보다 앞’이면 두 사람 사이에 다른 사람이 있어도 돼요.', '이름을 누르면 첫 빈칸에 들어가고, 카드를 끌어서 원하는 칸에 놓거나 자리를 바꿀 수 있어요. 45초 안에 배치하고 확인을 누르세요.'],
    screen: soloScreen, game: setupDeduction(solo), orientation: 'portrait',
    help: [
      '단서를 읽고 사람들을 맨 앞부터 차례대로 배치하세요. 이름을 누르면 첫 빈칸에 들어갑니다.',
      '인물 카드를 원하는 칸으로 끌어 놓으세요. 배치한 두 카드는 끌어서 자리를 바꿀 수 있어요.',
      '배치한 이름을 누르면 빼고, 뒤에 있던 이름은 앞으로 당겨져요.',
      '문제당 45초 안에 모든 칸을 채우고 확인을 누르세요. ' + shortRoundHelp
    ]
  },
  {
    name: '미러', english: 'Mirror', icon: '◐', description: '뒤집거나 돌린 도형 찾기', color: 'mint',
    featuredDescription: '뒤집거나 돌린 도형과 같은 모양을 고르세요.',
    intro: ['뒤집고 돌린 모습을 그려봐요', '왼쪽 도형을 가운데 지시대로 뒤집거나 돌린 뒤, 오른쪽에서 결과와 같은 도형을 고르세요.', '좌우 반전은 왼쪽과 오른쪽을 바꿔요. 난이도가 올라가면 회전도 나오며, 한 문제에 15초씩 총 10문제를 풉니다.'],
    screen: soloScreen, game: setupMirror(solo), orientation: 'landscape',
    help: [
      '왼쪽 원래 도형을 가운데 지시대로 뒤집거나 돌린 뒤, 오른쪽에서 결과를 고르세요.',
      '좌우 반전은 같은 행에서 왼쪽과 오른쪽을 바꿔요. 상하 반전은 같은 열에서 위와 아래를 바꿔요.',
      'Normal부터 시계·반시계 방향 90° 회전이 나옵니다. Hard에는 180° 회전과 90° 회전 후 좌우 반전도 나옵니다.',
      '보기를 고르면 바로 채점합니다. 난이도에 관계없이 문제당 15초이며 총 10문제입니다.'
    ]
  },
  {
    name: '포커스', english: 'Focus', icon: '⊙', description: '비슷한 기호 사이에서 표적 찾기', color: 'peach',
    featuredDescription: '같은 기호를 모두 찾아 완주 기록을 줄이세요.',
    intro: ['같은 기호를 찾아 기록을 줄여요', '표적과 모양, 방향, 채움, 내부 표시가 모두 같은 기호를 골라 제출하세요.', '틀리면 같은 판에서 다시 고르고, 맞히면 다음 라운드로 넘어가요. 마지막 라운드까지 걸린 시간이 기록됩니다.'],
    screen: soloScreen, game: setupFocus(solo), orientation: 'portrait',
    help: [
      '표적과 모양, 방향, 채움, 내부 표시가 같은 기호를 모두 고르고 제출하세요.',
      '틀리면 같은 판에서 다시 고르고, 맞히면 바로 다음 라운드로 넘어갑니다. 선택한 칸을 다시 눌러 취소할 수 있어요.',
      '라운드별 제한 시간은 없어요. 마지막 라운드까지 걸린 시간을 난이도별로 기록합니다. ' + shortRoundHelp
    ]
  },
  {
    name: '메이즈', english: 'Maze', icon: '⊞', description: '출구까지 최단 경로 찾기', color: 'blue',
    featuredDescription: '말을 움직여 가장 짧은 길로 깃발에 닿으세요.',
    intro: ['깃발까지 가장 짧게 가요', '왼쪽 위에서 출발해 옆 칸을 누르거나 말을 끌어 통로를 따라 깃발까지 가세요.', '최단 경로로 도착하면 1점이에요. 미로 6개를 각각 60초 안에 풀어 보세요. 출발점으로 돌아가도 남은 시간은 그대로예요.'],
    screen: soloScreen, game: setupMaze(solo), orientation: 'landscape',
    help: [
      '왼쪽 위에서 깃발까지 이동하세요. 옆 타일을 누르거나 말을 끌어 열린 통로를 따라 이동하세요.',
      '가장 적은 이동 횟수로 도착하면 1점이에요. 더 많이 이동했다면 최단 경로를 보라색 선으로 보여줘요.',
      'Easy 5×5, Normal 7×7, Hard 9×9 미로를 6개씩 풀어요. 미로당 60초가 주어지며, 출발점으로 돌아가도 타이머는 계속 가요.'
    ]
  },
  {
    name: '비드', english: 'Bid', icon: '◆', description: '칩을 나눠 써서 승점 카드 가져오기', color: 'yellow',
    featuredDescription: '칩을 걸어 AI보다 많은 승점을 모으세요.',
    intro: ['어느 카드에 칩을 걸까요?', '나와 AI는 칩 30개씩으로 시작해요. 이번 카드와 다음 카드의 승점을 보고 15초 안에 걸 칩 수를 정하세요.', '더 많이 낸 쪽이 승점을 얻고, 동률이면 카드를 버려요. 두 쪽 모두 낸 칩을 잃고, 7라운드 뒤 승점이 높은 쪽이 이깁니다.'],
    screen: soloScreen, game: setupBid(solo), orientation: 'portrait', versus: true,
    help: [
      '나와 AI는 칩 30개씩으로 시작해요. 이번 점수와 다음 점수를 보고 15초 안에 입찰하세요.',
      '더 많은 칩을 낸 쪽이 승점을 얻고, 같은 수를 내면 카드를 버려요. 두 쪽 모두 낸 칩을 잃습니다.',
      '시간이 지나면 칩 0개를 입찰해요. 7라운드 뒤 승점이 많은 쪽이 이겨요.'
    ]
  },
  {
    name: '땅따먹기', english: 'Territory', icon: '▦', description: '타일로 길목을 막고 더 많은 땅 차지하기', color: 'mint',
    featuredDescription: '타일을 이어 붙여 AI보다 넓은 땅을 차지하세요.',
    intro: ['길목을 선점하고 땅을 넓혀요', '공용 타일을 고르고 돌려서 내 땅과 한 변 이상 맞닿는 곳에 놓으세요. 이미 놓인 타일과 겹칠 수 없어요.', '내 차례에는 25초가 주어져요. 보드가 가득 차거나 두 쪽이 연달아 패스했을 때 더 많은 칸을 차지한 쪽이 이깁니다.'],
    screen: soloScreen, game: setupTerritory(solo), orientation: 'landscape', versus: true,
    help: [
      '공용 타일 3개 중 하나를 골라 내 땅과 한 변이 닿게 놓으세요. 다른 타일과 겹칠 수 없어요.',
      '타일을 돌려 표시된 위치에 미리 놓아 보고, 놓기 버튼으로 확정하세요. 쓴 타일은 새 타일로 바뀝니다.',
      '내 턴에는 25초가 주어져요. 시간이 지나거나 놓을 자리가 없으면 패스합니다.',
      '보드가 가득 차거나 두 쪽이 연속으로 패스하면 차지한 칸이 많은 쪽이 이겨요.'
    ]
  }
];

let session;

function openGame(entry, opener, { fromHistory = false } = {}) {
  if (!entry.game) {
    popup(entry.name, '미구현');
    return;
  }
  if (!fromHistory) {
    exiting = false;
    armBack(navigator.userActivation?.hasBeenActive === true);
    armCloseWatcher();
    history.pushState({
      ...history.state,
      [backKey]: { hasPreviousPage, game: entry.english },
    }, '', '#game=' + entry.english.toLowerCase());
  }
  const {screen, game, orientation} = entry;
  const [introTitle, introCopy, introDetails] = entry.intro;
  screen.startScreen.querySelector('.game-intro-title').textContent = introTitle;
  screen.startScreen.querySelector('.game-intro-copy').textContent = introCopy;
  screen.startScreen.querySelector('.game-intro-details').textContent = introDetails;
  screen.help.hidden = true;
  const current = {entry, opener, started: false, ready: false};
  session = current;
  if (screen === soloScreen) {
    select('solo-results').hidden = true;
    solo.dataset.game = entry.english.toLowerCase();
    solo.dataset.orientation = orientation;
    select('solo-title').textContent = entry.name;
    select('solo-result-title').textContent = entry.name + ' 완료';
    select('solo-result-metric').textContent = entry.english === 'Focus' ? '완주 시간' : '맞힌 문제';
    select('solo-icon').textContent = entry.icon;
    screen.orientationTitle.textContent = orientation === 'portrait'
      ? '휴대폰을 세로로 세워 주세요'
      : '휴대폰을 가로로 돌려 주세요';
  }
  home.hidden = true;
  screen.root.hidden = false;
  document.body.classList.add('in-game');
  window.scrollTo(0, 0);
  current.release = requireGameOrientation(orientation, ready => {
    current.ready = ready;
    screen.layout.hidden = !ready || !current.started || Boolean(current.countdown);
    syncCountdown();
    screen.startScreen.hidden = !ready || current.started;
    screen.orientationNotice.hidden = ready;
    game.setPlayable?.(ready);
    syncGameHelp();
    const playTarget = screen === soloScreen && !select('solo-results').hidden
      ? select('solo-choose-level')
      : screen.phase;
    const target = ready ? (current.started ? playTarget : screen.picker.children[1]) : screen.orientationTitle;
    if (!dialog.open && !current.countdown) target.focus({ preventScroll: true });
  });
}

const gameButtons = new Map();
for (const entry of games) {
  const {name, english, description, color, orientation, versus} = entry;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'game-card';
  button.innerHTML = `
    <span class="game-icon catalog-art ${color}" aria-hidden="true">${catalogArt(english)}</span>
    <span class="card-text">
      <span class="card-heading">
        <span class="card-title"><strong>${name}</strong><small lang="en">${english}</small></span>
        <span class="game-badges">
          <span class="game-orientation ${orientation}">${orientation === 'landscape' ? '가로' : '세로'}</span>
          ${versus ? '<span class="game-orientation game-versus" aria-label="AI와 대결">VS</span>' : ''}
        </span>
      </span>
      <span class="card-description">${description}</span>
    </span>`;
  button.addEventListener('click', () => openGame(entry, button));
  gameButtons.set(english, { entry, button });
  select('games').append(button);
}

const featuredGame = select('featured-game');
const hero = home.querySelector('.hero');
const featuredArt = hero.querySelector('.catalog-art');
const featuredKey = 'mindlab:featured-game';
let featuredEntry;

function pickFeaturedGame() {
  let previous = featuredEntry?.english;
  if (!previous) {
    try { previous = localStorage.getItem(featuredKey); } catch { /* The current session still tracks the last game. */ }
  }
  const candidates = games.filter(entry => entry.game && entry.english !== previous);
  featuredEntry = candidates[Math.floor(Math.random() * candidates.length)];
  const { english, name, featuredDescription, color, versus } = featuredEntry;
  try { localStorage.setItem(featuredKey, english); } catch { /* The card works without storage. */ }
  hero.querySelector('.hero-label').textContent = versus ? 'AI 대결' : '혼자 풀기';
  select('featured-title').textContent = name;
  hero.querySelector('.hero-description').textContent = featuredDescription;
  featuredArt.innerHTML = catalogArt(english);
  featuredArt.className = 'game-icon catalog-art ' + color;
  hero.hidden = false;
}

featuredGame.addEventListener('click', () => openGame(featuredEntry, featuredGame));

const gameFilters = home.querySelectorAll('[data-filter]');
for (const filterButton of gameFilters) {
  filterButton.addEventListener('click', () => {
    const filter = filterButton.dataset.filter;
    for (const option of gameFilters) option.setAttribute('aria-pressed', String(option === filterButton));
    for (const { entry, button } of gameButtons.values()) {
      const mode = entry.versus ? 'versus' : 'solo';
      button.hidden = filter !== 'all' && filter !== mode && filter !== entry.orientation;
    }
  });
}

async function goBackFromGame({ focusCatalog = false } = {}) {
  if (!session || dialog.open) return;
  const current = session;
  const {game, screen} = current.entry;
  const confirmed = !game.active() || await popup('뒤로 돌아가겠어요?',
    '진행 중인 게임이 종료됩니다.', '돌아가기', '계속 플레이');
  const atGameEntry = history.state?.[backKey]?.game === current.entry.english;
  if (!confirmed) {
    if (!atGameEntry) history.forward();
    return;
  }
  clearTimeout(current.countdown?.timer);
  select('solo-countdown').hidden = true;
  game.stop();
  current.release();
  document.body.classList.remove('in-game');
  screen.root.hidden = true;
  home.hidden = false;
  session = null;
  pickFeaturedGame();
  const opener = focusCatalog || current.opener.hidden ? select('catalog-title') : current.opener;
  opener.focus();
  if (atGameEntry) history.back();
  else applyPwaUpdate();
}

// Keep the exit confirmation entry separate from player-initiated game navigation.
const backKey = 'mindlabBack';
const initialRoute = history.state?.[backKey];
const linkedGame = location.hash.match(/^#game=([a-z]+)$/)?.[1];
const hasPreviousPage = initialRoute?.hasPreviousPage ?? history.length > 1;
const exitFeedback = select('exit-feedback');
let exiting = false;

function armBack(fromInteraction = false) {
  const route = history.state?.[backKey];
  if (route) {
    if (fromInteraction && !route.entered) {
      history.replaceState({ ...history.state, [backKey]: { ...route, entered: true } }, '');
    }
    return;
  }

  const url = new URL(location.href);
  if (url.hash.startsWith('#game=')) url.hash = '';
  history.pushState({ ...history.state, [backKey]: { hasPreviousPage, entered: fromInteraction } }, '', url);
}

// In a Samsung Internet installation, arm history during normal menu interaction.
const samsungInstalled = isInstalled() && /SamsungBrowser\//i.test(navigator.userAgent);
if (!samsungInstalled || linkedGame) armBack();

home.addEventListener('click', event => {
  if (!event.isTrusted || dialog.open) return;
  exiting = false;
  exitFeedback.hidden = true;
  armBack(true);
  armCloseWatcher();
}, { capture: true });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) exitFeedback.hidden = true;
});

async function confirmExit() {
  if (exiting || dialog.open) return;
  if (!await popup('마인드랩을 종료할까요?', '', '종료')) return;
  exiting = true;
  const hasGuard = Boolean(history.state?.[backKey]);
  if (hasPreviousPage && !isInstalled()) {
    history.go(hasGuard ? -2 : -1);
  } else {
    if (hasGuard) history.back();
    window.close();
    if (!document.hidden) {
      exitFeedback.textContent = '뒤로가기를 한 번 더 하면 앱이 닫혀요.';
      exitFeedback.hidden = false;
    }
  }
}

window.addEventListener('popstate', () => {
  if (exiting) return;
  const route = history.state?.[backKey];
  if (route?.game) {
    restoreGame(route.game);
  } else if (session) {
    if (dialog.open) {
      dialog.close('cancel');
      history.forward();
    } else {
      goBackFromGame();
    }
  } else if (route) {
    applyPwaUpdate();
  } else {
    history.forward();
    handleBackRequest();
  }
});

function restoreGame(name) {
  const target = gameButtons.get(name);
  if (target && !session && !dialog.open) {
    openGame(target.entry, target.button, { fromHistory: true });
  }
}

function handleBackRequest() {
  if (dialog.open) {
    dialog.close('cancel');
  } else if (session) {
    goBackFromGame();
  } else {
    confirmExit();
  }
}

function syncGameHelp() {
  if (!session) return;
  const { entry, ready, started, countdown } = session;
  entry.screen.help.hidden = !ready || !started || Boolean(countdown) || Boolean(entry.game.isOpening?.());
}

function syncCountdown() {
  const current = session;
  const pending = current?.countdown;
  if (!pending) return;
  clearTimeout(pending.timer);
  const now = performance.now();
  if (pending.since !== null) pending.remaining = Math.max(0, pending.remaining - (now - pending.since));
  pending.since = null;
  const overlay = select('solo-countdown');
  overlay.hidden = !current.ready || document.hidden || dialog.open;
  if (overlay.hidden) return;
  if (!pending.remaining) {
    current.countdown = null;
    overlay.hidden = true;
    soloScreen.layout.hidden = false;
    current.entry.game.start(current.level);
    syncGameHelp();
    soloScreen.phase.focus({ preventScroll: true });
    return;
  }
  pending.since = now;
  select('solo-countdown-value').textContent = Math.ceil(pending.remaining / 1000);
  pending.timer = setTimeout(syncCountdown, pending.remaining % 1000 || 1000);
}

function begin(level) {
  const {screen, game} = session.entry;
  session.started = true;
  session.level = level;
  screen.startScreen.hidden = true;
  if (screen === equalScreen) {
    screen.layout.hidden = false;
    game.start(level);
    screen.phase.focus({ preventScroll: true });
    return;
  }
  screen.layout.hidden = true;
  select('solo-countdown-level').textContent = level;
  select('solo-difficulty').textContent = level;
  select('solo-result-level').textContent = level;
  session.countdown = {remaining: countdownTime, since: null};
  syncGameHelp();
  syncCountdown();
}

document.addEventListener('visibilitychange', syncCountdown);
dialog.addEventListener('close', syncCountdown);
for (const screen of [equalScreen, soloScreen]) {
  for (const level of difficulties) {
    const button = document.createElement('button');
    button.className = 'primary';
    button.type = 'button';
    button.textContent = level;
    button.addEventListener('click', () => {
      if (!session?.ready || session.started || session.entry.screen !== screen) return;
      begin(level);
    });
    screen.picker.append(button);
  }
  screen.back.addEventListener('click', goBackFromGame);
  screen.help.addEventListener('click', () => {
    const {name, help} = session.entry;
    popup(name + ' 게임 방법', help.join('\n\n'));
  });
}

select('solo-choose-level').addEventListener('click', () => {
  if (!session?.ready || select('solo-results').hidden || session.entry.screen !== soloScreen) return;
  session.entry.game.stop();
  select('solo-results').hidden = true;
  session.started = false;
  soloScreen.layout.hidden = true;
  soloScreen.startScreen.hidden = false;
  syncGameHelp();
  window.scrollTo(0, 0);
  soloScreen.picker.querySelector('button')?.focus({ preventScroll: true });
});
select('solo-other-games').addEventListener('click', () => goBackFromGame({ focusCatalog: true }));

for (const replay of solo.querySelectorAll('#solo-replay, .duel-replay')) {
  replay.addEventListener('click', () => begin(session.level));
}

// Installed Android PWAs can receive a close request before any history traversal.
armCloseWatcher();
window.addEventListener('pageshow', armCloseWatcher);
window.addEventListener('pageshow', event => {
  if (event.persisted && !home.hidden) pickFeaturedGame();
});
standalone.addEventListener('change', () => {
  if (isInstalled()) armCloseWatcher();
  else disarmCloseWatcher();
});

const intro = select('intro');
const applyPwaUpdate = setupPwa(popup, () =>
  (intro.hidden || !intro.isConnected) && !home.hidden &&
  !exiting && !dialog.open && !history.state?.[backKey]?.game);

function showLaunchIntro() {
  if (!isInstalled()) return;
  const key = 'mindlab:intro-shown';
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    // Skip the intro when its once-per-window state cannot be kept.
    return;
  }
  const navigationType = performance.getEntriesByType('navigation')[0]?.type;
  if (navigationType === 'reload' || navigationType === 'back_forward') return;
  function finishIntro() {
    if (!intro.isConnected) return;
    clearTimeout(fallback);
    intro.remove();
    applyPwaUpdate();
  }
  const fallback = setTimeout(finishIntro, 3000);
  intro.addEventListener('animationend', event => {
    if (event.target === intro) finishIntro();
  });
  intro.hidden = false;
}
showLaunchIntro();

if (initialRoute?.game) {
  restoreGame(initialRoute.game);
} else if (linkedGame) {
  const entry = games.find(game => game.english.toLowerCase() === linkedGame);
  if (entry) openGame(entry, gameButtons.get(entry.english).button);
}
if (!home.hidden) pickFeaturedGame();

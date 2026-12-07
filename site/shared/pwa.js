export function setupPwa(popup, canReload) {
  const install = document.querySelector('#install');
  const standalone = window.matchMedia('(display-mode: standalone)');
  let prompt;
  const showInstall = () => { install.hidden = standalone.matches || navigator.standalone === true; };
  showInstall();
  standalone.addEventListener('change', showInstall);
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    prompt = event;
  });
  window.addEventListener('appinstalled', () => {
    prompt = null;
    install.hidden = true;
  });
  install.addEventListener('click', async () => {
    if (prompt) {
      const deferred = prompt;
      prompt = null;
      await deferred.prompt();
      return;
    }
    popup('마인드랩 설치', 'Android Chrome에서는 브라우저 메뉴의 앱 설치 또는 홈 화면에 추가를 선택하세요. iPhone Safari에서는 공유 메뉴의 홈 화면에 추가를 선택하세요.');
  });
  const version = document.querySelector('#version');
  fetch(new URL('../version.json', import.meta.url))
    .then(response => {
      if (!response.ok) throw new Error('version unavailable');
      return response.json();
    })
    .then(release => { version.textContent = `v${release.version}`; })
    .catch(() => { version.textContent = '버전 확인 불가'; });

  let reloadPending = false;
  function applyUpdate() {
    if (!reloadPending || document.hidden || !canReload()) return;
    reloadPending = false;
    location.reload();
  }

  if ('serviceWorker' in navigator) {
    const serviceWorker = navigator.serviceWorker;
    let controller = serviceWorker.controller;
    serviceWorker.addEventListener('controllerchange', () => {
      const next = serviceWorker.controller;
      if (controller && next && controller !== next) reloadPending = true;
      controller = next;
      applyUpdate();
    });

    serviceWorker.register(new URL('../sw.js', import.meta.url), { updateViaCache: 'none' })
      .then(registration => {
        const checkForUpdate = () => {
          applyUpdate();
          registration.update().catch(() => {});
        };
        window.addEventListener('pageshow', checkForUpdate);
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) checkForUpdate();
        });
        checkForUpdate();
      })
      .catch(error => { console.warn('PWA registration failed', error); });
  }

  return applyUpdate;
}

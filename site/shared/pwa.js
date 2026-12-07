export async function setupPwa(popup) {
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
  const update = document.querySelector('#update');
  try {
    const response = await fetch(new URL('../version.json', import.meta.url));
    if (!response.ok) throw new Error('version unavailable');
    version.textContent = `v${(await response.json()).version}`;
  } catch { version.textContent = '버전 확인 불가'; }
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register(new URL('../sw.js', import.meta.url), { updateViaCache: 'none' });
      let applying = false;
      const showUpdate = () => { update.hidden = !registration.waiting; };
      showUpdate();
      registration.addEventListener('updatefound', () => {
        registration.installing?.addEventListener('statechange', showUpdate);
      });
      update.addEventListener('click', () => {
        if (!registration.waiting) return;
        applying = true;
        update.disabled = true;
        registration.waiting.postMessage('SKIP_WAITING');
      });
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (applying) location.reload();
      });
      window.addEventListener('pageshow', () => registration.update().catch(() => {}));
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) registration.update().catch(() => {});
      });
    } catch (error) { console.warn('PWA registration failed', error); }
  }
}

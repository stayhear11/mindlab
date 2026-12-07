const version = document.querySelector('#version');
const update = document.querySelector('#update');
try {
  const response = await fetch('./version.json');
  if (!response.ok) throw new Error('version unavailable');
  version.textContent = `v${(await response.json()).version}`;
} catch { version.textContent = '버전 확인 불가'; }
if ('serviceWorker' in navigator) {
  try {
    const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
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

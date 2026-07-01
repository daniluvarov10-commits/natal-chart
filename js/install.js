let deferredPrompt = null;

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true;
}

function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
}

function isAndroid() {
  return /Android/.test(navigator.userAgent);
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

function initInstallBanner() {
  const banner = document.getElementById('install-banner');
  const btnInstall = document.getElementById('btn-install');
  const btnClose = document.getElementById('btn-install-close');
  const btnHelp = document.getElementById('btn-install-help');
  const modal = document.getElementById('install-modal');

  if (!banner || isStandalone()) return;

  const dismissed = localStorage.getItem('install-dismissed');
  if (dismissed && Date.now() - parseInt(dismissed, 10) < 7 * 86400000) return;

  const showBanner = () => {
    banner.classList.remove('hidden');
    document.body.classList.add('has-install-banner');
  };

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    showBanner();
  });

  if (isIOS()) {
    setTimeout(showBanner, 1500);
  }

  btnInstall?.addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      banner.classList.add('hidden');
      document.body.classList.remove('has-install-banner');
    } else {
      modal?.classList.remove('hidden');
    }
  });

  btnHelp?.addEventListener('click', () => modal?.classList.remove('hidden'));

  btnClose?.addEventListener('click', () => {
    banner.classList.add('hidden');
    document.body.classList.remove('has-install-banner');
    localStorage.setItem('install-dismissed', String(Date.now()));
  });

  document.getElementById('modal-close')?.addEventListener('click', () => {
    modal?.classList.add('hidden');
  });

  modal?.addEventListener('click', e => {
    if (e.target === modal) modal.classList.add('hidden');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  registerServiceWorker();
  initInstallBanner();
});

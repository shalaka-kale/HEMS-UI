/**
 * pwa.js
 * ─────────────────────────────────────────────────────────
 * Progressive Web App glue: handles the "Add to Home Screen"
 * install prompt and registers the service worker.
 *
 * How the install prompt works:
 *   Browsers fire a 'beforeinstallprompt' event when the PWA
 *   criteria are met (manifest, HTTPS, service worker).
 *   We intercept it, hide the native prompt, and show our own
 *   custom banner instead. When the user clicks Install, we
 *   trigger the deferred native prompt.
 *
 * Service worker (sw.js):
 *   Caches the app shell so it loads offline and registers
 *   the app as a PWA in the browser.
 */

let deferredInstallPrompt = null;
const installPrompt = document.getElementById('install-prompt');
const installText = installPrompt.querySelector('span');
const installBtn = document.getElementById('install-btn');
const installDismiss = document.getElementById('install-dismiss');

function showInstallPrompt(message, enableInstall = false) {
  installText.textContent = message;
  installBtn.textContent = 'Install';
  installBtn.disabled = false;
  installPrompt.style.display = 'flex';
}

function hideInstallPrompt() {
  installPrompt.style.display = 'none';
}

// Intercept the browser's native install prompt
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  showInstallPrompt('📲 Add HEMS to Home Screen', true);
});

window.addEventListener('load', () => {
  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname) || location.protocol === 'file:';
  if (isLocal) {
    setTimeout(() => {
      if (!deferredInstallPrompt) {
        showInstallPrompt('📲 Install prompt unavailable in this browser/session. Click for info.');
      }
    }, 1000);
  }
});

// User clicked "Install"
installBtn.addEventListener('click', () => {
  if (!deferredInstallPrompt) {
    alert('Install is unavailable because the browser has not triggered the PWA install prompt in this session. Try refreshing on localhost or using Chrome/Edge with a supported PWA install flow.');
    return;
  }
  deferredInstallPrompt.prompt();
  deferredInstallPrompt.userChoice.then(() => {
    hideInstallPrompt();
    deferredInstallPrompt = null;
  });
});

// User dismissed the prompt
installDismiss.addEventListener('click', hideInstallPrompt);

// Register service worker for offline support + PWA status
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(err => {
    console.warn('[HEMS] Service worker registration failed:', err);
  });
}

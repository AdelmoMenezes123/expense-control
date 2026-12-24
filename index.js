window.addEventListener('load', () => {
  registerSW();
});

async function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  try {
    // Quando um service worker novo assume esta página (por exemplo, substituindo
    // a versão antiga que servia tudo do cache), recarrega uma vez para usar os
    // arquivos novos.
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      window.location.reload();
    });

    const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    registration.update();
  } catch (e) {
    console.log('SW registration failed', e);
  }
}

// Instalação como aplicativo (tela inicial do celular / área de trabalho do computador)
const installButton = document.getElementById("install-app");
const iosHint = document.getElementById("ios-install");
let deferredInstallPrompt = null;

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

// Chrome, Edge e Android: o navegador avisa quando o app pode ser instalado.
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener("click", async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    installButton.hidden = true;
  } else {
    iosHint.hidden = false;
  }
});

window.addEventListener("appinstalled", () => {
  installButton.hidden = true;
  deferredInstallPrompt = null;
});

// iPhone/iPad (Safari) não tem instalação automática: mostramos como fazer.
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
if (isIos && !isStandalone()) installButton.hidden = false;

document.getElementById("ios-install-close").addEventListener("click", () => {
  iosHint.hidden = true;
});

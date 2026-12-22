// Platform adapter: one game, several hosts (plain web, Telegram Mini App, CrazyGames).
// The game only talks to window.Platform, never to a host SDK directly.
(function () {
  const P = {
    name: 'web',
    rewardedAvailable: false,
    init() { return Promise.resolve(); },
    loadingStop() {},
    gameplayStart() {},
    gameplayStop() {},
    happytime() {},
    rewarded() { return Promise.resolve(false); },
    haptic(kind) {},
  };

  // Telegram Mini App: Telegram passes its launch data in the URL hash.
  const inTelegram = /tgWebAppData|tgWebAppPlatform/.test(location.hash + location.search);
  if (inTelegram) {
    P.name = 'telegram';
    P.init = () => new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://telegram.org/js/telegram-web-app.js';
      s.onload = () => {
        const tg = window.Telegram && window.Telegram.WebApp;
        if (tg) {
          tg.ready();
          tg.expand();
          if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
          if (tg.setHeaderColor) tg.setHeaderColor('#070718');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#070718');
          P.haptic = (kind) => {
            const h = tg.HapticFeedback;
            if (!h) return;
            if (kind === 'land') h.impactOccurred('light');
            else if (kind === 'die') h.notificationOccurred('error');
            else if (kind === 'coin') h.selectionChanged();
          };
        }
        resolve();
      };
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
  }

  // CrazyGames: their SDK is filled in for the Full Launch build (sdk loaded by their page).
  if (window.CrazyGames && window.CrazyGames.SDK) {
    const sdk = window.CrazyGames.SDK;
    P.name = 'crazygames';
    P.init = () => sdk.init().catch(() => {});
    P.loadingStop = () => { try { sdk.game.loadingStop(); } catch (e) {} };
    P.gameplayStart = () => { try { sdk.game.gameplayStart(); } catch (e) {} };
    P.gameplayStop = () => { try { sdk.game.gameplayStop(); } catch (e) {} };
    P.happytime = () => { try { sdk.game.happytime(); } catch (e) {} };
    P.rewardedAvailable = true;
    P.rewarded = () => new Promise((resolve) => {
      try {
        sdk.ad.requestAd('rewarded', {
          adFinished: () => resolve(true),
          adError: () => resolve(false),
          adStarted: () => {},
        });
      } catch (e) { resolve(false); }
    });
  }

  window.Platform = P;
})();

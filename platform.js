// Platform adapter: one game, several hosts (plain web, Telegram Mini App, CrazyGames).
// The game only talks to window.Platform, never to a host SDK directly.
(function () {
  // AdsGram rewarded block id, from partner.adsgram.ai (public, not a secret). Empty = no ads yet.
  const ADSGRAM_BLOCK_ID = '67142';
  const BOT_LINK = 'https://t.me/OrbitJumpPlayBot/play';

  const P = {
    name: 'web',
    rewardedAvailable: false,
    init() { return Promise.resolve(); },
    loadingStop() {},
    gameplayStart() {},
    gameplayStop() {},
    happytime() {},
    rewarded() { return Promise.resolve(false); },
    interstitial: null, // () => Promise, set only on hosts that show an ad between runs
    onPause: null, onAudio: null, // set by the game: host asks to pause / mute
    haptic(kind) {},
    shareAvailable: !!navigator.share,
    share(text) {
      if (navigator.share) navigator.share({ title: 'Orbit Jump', text, url: location.origin + location.pathname }).catch(() => {});
    },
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
          P.shareAvailable = true;
          P.share = (text) => {
            const url = 'https://t.me/share/url?url=' + encodeURIComponent(BOT_LINK) + '&text=' + encodeURIComponent(text);
            if (tg.openTelegramLink) tg.openTelegramLink(url); else window.open(url, '_blank');
          };
        }
        if (!ADSGRAM_BLOCK_ID) return resolve();
        const ad = document.createElement('script');
        ad.src = 'https://sad.adsgram.ai/js/sad.min.js';
        ad.onload = () => {
          try {
            const controller = window.Adsgram.init({ blockId: ADSGRAM_BLOCK_ID });
            P.rewardedAvailable = true;
            // Rewarded: resolves only when the ad was watched to the end.
            P.rewarded = () => controller.show().then(() => true).catch(() => false);
          } catch (e) {}
          resolve();
        };
        ad.onerror = () => resolve();
        document.head.appendChild(ad);
      };
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
  }

  // CrazyGames: their SDK is filled in for the Full Launch build (sdk loaded by their page).
  if (window.CrazyGames && window.CrazyGames.SDK) {
    const sdk = window.CrazyGames.SDK;
    P.name = 'crazygames';
    P.shareAvailable = false;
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

  // Playgama Bridge v2: one build for Playgama and its partner portals.
  // Only the portal zip loads the Bridge script (see tools/build_portals.sh).
  if (window.bridge && window.PORTAL_BUILD === 'playgama') {
    const b = window.bridge;
    const send = (m) => { try { b.platform.sendMessage(m); } catch (e) {} };
    P.name = 'playgama';
    P.shareAvailable = false; // portals do not allow links that leave their site
    P.init = () => b.initialize().then(() => {
      const ads = b.advertisement, EV = b.EVENT_NAME;
      b.platform.on(EV.PAUSE_STATE_CHANGED, (isPaused) => { if (P.onPause) P.onPause(isPaused); });
      b.platform.on(EV.AUDIO_STATE_CHANGED, (isEnabled) => { if (P.onAudio) P.onAudio(isEnabled); });
      if (P.onAudio && b.platform.isAudioEnabled === false) P.onAudio(false);

      // Runs an ad and resolves with true only if the reward was granted.
      const run = (event, show, stateOf) => new Promise((resolve) => {
        let granted = false, finished = false;
        const done = () => { if (!finished) { finished = true; ads.off(event, onState); resolve(granted); } };
        const onState = (s) => {
          if (s === 'rewarded') granted = true;
          else if (s === 'closed' || s === 'failed') done();
        };
        ads.on(event, onState);
        try { show(); } catch (e) { return done(); }
        // If the host never starts the ad, do not leave the player stuck.
        setTimeout(() => { const s = stateOf(); if (s !== 'loading' && s !== 'opened' && s !== 'rewarded') done(); }, 1500);
      });
      if (ads.isRewardedSupported) {
        P.rewardedAvailable = true;
        P.rewarded = () => run(EV.REWARDED_STATE_CHANGED, () => ads.showRewarded('continue'), () => ads.rewardedState);
      }
      if (ads.isInterstitialSupported) {
        P.interstitial = () => run(EV.INTERSTITIAL_STATE_CHANGED, () => ads.showInterstitial('retry'), () => ads.interstitialState);
      }
    }).catch(() => {});
    P.loadingStop = () => send('game_ready');
    P.gameplayStart = () => send('gameplay_started');
    P.gameplayStop = () => send('gameplay_stopped');
  }

  window.Platform = P;
})();

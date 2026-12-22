// Orbit Jump: a space cat leaps from one spinning snack planet to the next.
(function () {
  'use strict';

  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  const TAU = Math.PI * 2, INK = Art.INK;
  const COL_W = 720;          // width of the play column, in world units
  const MIN_H = 1100;         // world units that always fit vertically
  const PLAYER_R = 18;        // hit radius of the cat
  const LAUNCH_SPEED = 1150;
  const MAX_FLIGHT = 1.4;     // seconds in the air before the cat is lost
  const CHEESE_LIFE = 3.6;    // seconds a cheese moon holds the cat

  // Zones: the journey. Each one has its own sky and favourite planet.
  const ZONES = [
    { at: 0, top: '#3a2a78', low: '#1c1340', glow: '#5a3fa8', mix: ['moon', 'moon', 'cookie'] },
    { at: 10, top: '#7a3b52', low: '#2b1438', glow: '#a9565a', mix: ['cookie', 'cookie', 'moon'] },
    { at: 25, top: '#8a2f74', low: '#2a1048', glow: '#c04a94', mix: ['yarn', 'yarn', 'cookie'] },
    { at: 45, top: '#1f5a86', low: '#101c4a', glow: '#2f82a8', mix: ['cheese', 'cheese', 'moon', 'yarn'] },
    { at: 70, top: '#0f6f78', low: '#0b1f4a', glow: '#1c9a96', mix: ['bowl', 'bowl', 'cheese', 'yarn'] },
    { at: 100, top: '#5b2bb0', low: '#1a0d47', glow: '#8a4fe0', mix: ['donut', 'donut', 'bowl', 'cheese', 'yarn'] },
  ];
  const BURST = { moon: '#cfc6ee', cookie: '#edba72', yarn: '#f0628f', cheese: '#ffd24a', bowl: '#8fe0f7', donut: '#a57bff' };

  const LOOKS = [
    { id: 'rookie', cost: 0, fur: '#ffb35c', face: '#fff1dc', suit: '#ffffff', trim: '#4cc9f0' },
    { id: 'mint', cost: 25, fur: '#e9e4f5', face: '#ffffff', suit: '#5fe3c0', trim: '#2a9d8f' },
    { id: 'night', cost: 60, fur: '#5a5478', face: '#8d86ad', suit: '#ff5d8f', trim: '#ffd24a' },
    { id: 'coco', cost: 120, fur: '#a9704a', face: '#f3d9bd', suit: '#ffd24a', trim: '#e4572e' },
    { id: 'royal', cost: 200, fur: '#d9d2ff', face: '#ffffff', suit: '#7b4dff', trim: '#ffd24a' },
    { id: 'gold', cost: 400, fur: '#fff3c4', face: '#ffffff', suit: '#ffb800', trim: '#ff5d8f' },
  ];

  // ---------- languages: every text of the game (English when a language is missing) ----------
  // Goals and gifts are always above 1, so most languages need only the plural. Russian has three forms.
  const ru = (n, one, few, many) => n + ' ' + (n % 100 > 10 && n % 100 < 15 ? many : n % 10 === 1 ? one : n % 10 > 1 && n % 10 < 5 ? few : many);
  const ruFish = (n) => ru(n, 'РЫБКА', 'РЫБКИ', 'РЫБОК');
  const TEXT = {
    en: {
      zones: ['MILKY WAY', 'COOKIE BELT', 'YARN NEBULA', 'CHEESE MOONS', 'FISHBOWL SEA', 'DONUT GALAXY'],
      looks: { rookie: 'ROOKIE', mint: 'MINT', night: 'NIGHT', coco: 'COCO', royal: 'ROYAL', gold: 'GOLD' },
      kinds: { cookie: 'COOKIES', yarn: 'YARN BALLS', cheese: 'CHEESE MOONS', bowl: 'FISHBOWLS', donut: 'DONUTS' },
      runs: (n) => 'PLAY ' + n + ' RUNS', fish: (n) => 'CATCH ' + n + ' FISH IN ONE RUN', score: (n) => 'SCORE ' + n + ' IN ONE RUN',
      land: (n, k) => 'LAND ON ' + n + ' ' + T.kinds[k], leap: (n) => 'DO ' + n + ' SUPER LEAPS', row: (n) => n + ' SUPER LEAPS IN A ROW',
      missionDone: 'MISSION DONE', allDone: 'ALL 3 DONE', done: 'DONE', superLeap: 'SUPER LEAP', tap: 'TAP',
      gift: 'DAILY GIFT', giftSub: 'COME BACK EVERY DAY FOR MORE FISH', day: (n) => 'DAY ' + n, take: (n) => 'TAKE ' + n + ' FISH',
      adFish: (n) => 'WATCH AD: ' + n + ' FISH', adBonus: (n) => 'WATCH AD: +' + n + ' FISH', adGo: 'WATCH AD: CONTINUE',
      play: 'PLAY', suits: 'SUITS', on: 'ON', wear: 'WEAR', best: (n) => 'BEST ' + n, next: (z, n) => 'NEXT: ' + z + ' AT ' + n,
      newBest: 'NEW BEST!', lost: 'LOST IN SPACE', again: 'PLAY AGAIN', challenge: 'CHALLENGE',
      dare: (n) => 'A FRIEND SCORED ' + n + '. BEAT IT!', dareWon: (n) => 'YOU BEAT ' + n + '!', dareDone: 'CHALLENGE WON', dareBack: 'CHALLENGE BACK',
      share: (n) => 'I scored ' + n + ' in Orbit Jump. Can you beat me?',
    },
    es: {
      zones: ['VÍA LÁCTEA', 'CINTURÓN DE GALLETAS', 'NEBULOSA DE LANA', 'LUNAS DE QUESO', 'MAR DE PECERAS', 'GALAXIA DONUT'],
      looks: { rookie: 'NOVATO', mint: 'MENTA', night: 'NOCHE', coco: 'COCO', royal: 'REAL', gold: 'ORO' },
      kinds: { cookie: 'GALLETAS', yarn: 'OVILLOS', cheese: 'LUNAS DE QUESO', bowl: 'PECERAS', donut: 'DONUTS' },
      runs: (n) => 'JUEGA ' + n + ' PARTIDAS', fish: (n) => 'ATRAPA ' + n + ' PECES EN UNA PARTIDA', score: (n) => 'HAZ ' + n + ' PUNTOS EN UNA PARTIDA',
      land: (n, k) => 'ATERRIZA EN ' + n + ' ' + T.kinds[k], leap: (n) => 'HAZ ' + n + ' SUPERSALTOS', row: (n) => n + ' SUPERSALTOS SEGUIDOS',
      missionDone: 'MISIÓN CUMPLIDA', allDone: '¡LAS 3 LISTAS!', done: 'HECHO', superLeap: 'SUPERSALTO', tap: '¡TOCA!',
      gift: 'REGALO DIARIO', giftSub: 'VUELVE CADA DÍA POR MÁS PECES', day: (n) => 'DÍA ' + n, take: (n) => 'RECOGER ' + n + ' PECES',
      adFish: (n) => 'VER ANUNCIO: ' + n + ' PECES', adBonus: (n) => 'VER ANUNCIO: +' + n + ' PECES', adGo: 'VER ANUNCIO: SEGUIR',
      play: 'JUGAR', suits: 'TRAJES', on: 'PUESTO', wear: 'USAR', best: (n) => 'RÉCORD ' + n, next: (z, n) => 'SIGUIENTE: ' + z + ' A LOS ' + n,
      newBest: '¡NUEVO RÉCORD!', lost: 'PERDIDO EN EL ESPACIO', again: 'JUGAR OTRA VEZ', challenge: 'RETAR',
      dare: (n) => 'UN AMIGO HIZO ' + n + '. ¡SUPÉRALO!', dareWon: (n) => '¡SUPERASTE LOS ' + n + '!', dareDone: '¡RETO SUPERADO!', dareBack: 'DEVOLVER EL RETO',
      share: (n) => 'Mi puntuación en Orbit Jump: ' + n + '. ¿Me superas?',
    },
    pt: {
      zones: ['VIA LÁCTEA', 'CINTURÃO DE COOKIES', 'NEBULOSA DE LÃ', 'LUAS DE QUEIJO', 'MAR DE AQUÁRIOS', 'GALÁXIA DONUT'],
      looks: { rookie: 'NOVATO', mint: 'MENTA', night: 'NOITE', coco: 'COCO', royal: 'REAL', gold: 'OURO' },
      kinds: { cookie: 'COOKIES', yarn: 'NOVELOS', cheese: 'LUAS DE QUEIJO', bowl: 'AQUÁRIOS', donut: 'DONUTS' },
      runs: (n) => 'JOGUE ' + n + ' PARTIDAS', fish: (n) => 'PEGUE ' + n + ' PEIXES NUMA PARTIDA', score: (n) => 'FAÇA ' + n + ' PONTOS NUMA PARTIDA',
      land: (n, k) => 'POUSE EM ' + n + ' ' + T.kinds[k], leap: (n) => 'FAÇA ' + n + ' SUPERSALTOS', row: (n) => n + ' SUPERSALTOS SEGUIDOS',
      missionDone: 'MISSÃO CUMPRIDA', allDone: 'AS 3 COMPLETAS', done: 'FEITO', superLeap: 'SUPERSALTO', tap: 'TOQUE!',
      gift: 'PRESENTE DIÁRIO', giftSub: 'VOLTE TODO DIA PARA GANHAR MAIS PEIXES', day: (n) => 'DIA ' + n, take: (n) => 'PEGAR ' + n + ' PEIXES',
      adFish: (n) => 'VER ANÚNCIO: ' + n + ' PEIXES', adBonus: (n) => 'VER ANÚNCIO: +' + n + ' PEIXES', adGo: 'VER ANÚNCIO: CONTINUAR',
      play: 'JOGAR', suits: 'TRAJES', on: 'EM USO', wear: 'USAR', best: (n) => 'RECORDE ' + n, next: (z, n) => 'PRÓXIMA: ' + z + ' COM ' + n,
      newBest: 'NOVO RECORDE!', lost: 'PERDIDO NO ESPAÇO', again: 'JOGAR DE NOVO', challenge: 'DESAFIAR',
      dare: (n) => 'UM AMIGO FEZ ' + n + '. SUPERE!', dareWon: (n) => 'VOCÊ PASSOU DE ' + n + '!', dareDone: 'DESAFIO VENCIDO', dareBack: 'DESAFIAR DE VOLTA',
      share: (n) => 'Fiz ' + n + ' no Orbit Jump. Consegue me vencer?',
    },
    ru: {
      zones: ['МЛЕЧНЫЙ ПУТЬ', 'ПОЯС ПЕЧЕНЕК', 'ТУМАННОСТЬ КЛУБКОВ', 'СЫРНЫЕ ЛУНЫ', 'МОРЕ АКВАРИУМОВ', 'ГАЛАКТИКА ПОНЧИКОВ'],
      looks: { rookie: 'НОВИЧОК', mint: 'МЯТА', night: 'НОЧЬ', coco: 'КАКАО', royal: 'КОРОЛЬ', gold: 'ЗОЛОТО' },
      kinds: { cookie: ['ПЕЧЕНЬКУ', 'ПЕЧЕНЬКИ', 'ПЕЧЕНЕК'], yarn: ['КЛУБОК', 'КЛУБКА', 'КЛУБКОВ'], cheese: ['СЫРНУЮ ЛУНУ', 'СЫРНЫЕ ЛУНЫ', 'СЫРНЫХ ЛУН'], bowl: ['АКВАРИУМ', 'АКВАРИУМА', 'АКВАРИУМОВ'], donut: ['ПОНЧИК', 'ПОНЧИКА', 'ПОНЧИКОВ'] },
      runs: (n) => 'СЫГРАЙ ' + ru(n, 'РАЗ', 'РАЗА', 'РАЗ'), fish: (n) => 'ПОЙМАЙ ' + ru(n, 'РЫБКУ', 'РЫБКИ', 'РЫБОК') + ' ЗА ЗАБЕГ', score: (n) => 'НАБЕРИ ' + ru(n, 'ОЧКО', 'ОЧКА', 'ОЧКОВ') + ' ЗА ЗАБЕГ',
      land: (n, k) => 'СЯДЬ НА ' + ru(n, ...T.kinds[k]), leap: (n) => 'СДЕЛАЙ ' + ru(n, 'СУПЕРПРЫЖОК', 'СУПЕРПРЫЖКА', 'СУПЕРПРЫЖКОВ'), row: (n) => ru(n, 'СУПЕРПРЫЖОК', 'СУПЕРПРЫЖКА', 'СУПЕРПРЫЖКОВ') + ' ПОДРЯД',
      missionDone: 'МИССИЯ ВЫПОЛНЕНА', allDone: 'ВСЕ 3 ГОТОВЫ', done: 'ГОТОВО', superLeap: 'СУПЕРПРЫЖОК', tap: 'ЖМИ!',
      gift: 'ПОДАРОК ДНЯ', giftSub: 'ЗАХОДИ КАЖДЫЙ ДЕНЬ: РЫБОК БУДЕТ БОЛЬШЕ', day: (n) => 'ДЕНЬ ' + n, take: (n) => 'ЗАБРАТЬ ' + ruFish(n),
      adFish: (n) => 'ЗА РЕКЛАМУ: ' + ruFish(n), adBonus: (n) => 'ЗА РЕКЛАМУ: +' + ruFish(n), adGo: 'РЕКЛАМА: ПРОДОЛЖИТЬ',
      play: 'ИГРАТЬ', suits: 'КОСТЮМЫ', on: 'ВЫБРАН', wear: 'НАДЕТЬ', best: (n) => 'РЕКОРД ' + n, next: (z, n) => 'ДАЛЬШЕ: ' + z + ' — ' + n,
      newBest: 'НОВЫЙ РЕКОРД!', lost: 'ПОТЕРЯЛСЯ В КОСМОСЕ', again: 'ЕЩЁ РАЗ', challenge: 'ВЫЗОВ',
      dare: (n) => 'ДРУГ НАБРАЛ ' + n + '. ПОБЕЙ!', dareWon: (n) => 'СЧЁТ ' + n + ' ПОБИТ!', dareDone: 'ВЫЗОВ ВЫПОЛНЕН', dareBack: 'ВЫЗОВ В ОТВЕТ',
      share: (n) => 'Мой счёт в Orbit Jump: ' + n + '. Побьёшь?',
    },
    fr: {
      zones: ['VOIE LACTÉE', 'CEINTURE DE COOKIES', 'NÉBULEUSE DE LAINE', 'LUNES DE FROMAGE', 'MER DES BOCAUX', 'GALAXIE DONUT'],
      looks: { rookie: 'RECRUE', mint: 'MENTHE', night: 'NUIT', coco: 'COCO', royal: 'ROYAL', gold: 'OR' },
      kinds: { cookie: 'COOKIES', yarn: 'PELOTES', cheese: 'LUNES DE FROMAGE', bowl: 'BOCAUX', donut: 'DONUTS' },
      runs: (n) => 'JOUE ' + n + ' PARTIES', fish: (n) => 'PÊCHE ' + n + ' POISSONS EN UNE PARTIE', score: (n) => 'FAIS ' + n + ' POINTS EN UNE PARTIE',
      land: (n, k) => 'ATTERRIS SUR ' + n + ' ' + T.kinds[k], leap: (n) => 'FAIS ' + n + ' SUPER SAUTS', row: (n) => n + ' SUPER SAUTS D’AFFILÉE',
      missionDone: 'MISSION RÉUSSIE', allDone: 'LES 3 RÉUSSIES', done: 'FAIT', superLeap: 'SUPER SAUT', tap: 'TAPE !',
      gift: 'CADEAU DU JOUR', giftSub: 'REVIENS CHAQUE JOUR POUR PLUS DE POISSONS', day: (n) => 'JOUR ' + n, take: (n) => 'PRENDRE ' + n + ' POISSONS',
      adFish: (n) => 'VOIR UNE PUB : ' + n + ' POISSONS', adBonus: (n) => 'VOIR UNE PUB : +' + n + ' POISSONS', adGo: 'VOIR UNE PUB : CONTINUER',
      play: 'JOUER', suits: 'TENUES', on: 'PORTÉE', wear: 'METTRE', best: (n) => 'RECORD ' + n, next: (z, n) => 'ENSUITE : ' + z + ' À ' + n,
      newBest: 'NOUVEAU RECORD !', lost: 'PERDU DANS L’ESPACE', again: 'REJOUER', challenge: 'DÉFIER',
      dare: (n) => 'UN AMI A FAIT ' + n + '. FAIS MIEUX !', dareWon: (n) => 'TU AS BATTU ' + n + ' !', dareDone: 'DÉFI RELEVÉ !', dareBack: 'DÉFIER EN RETOUR',
      share: (n) => 'J’ai fait ' + n + ' à Orbit Jump. Tu peux me battre ?',
    },
    id: {
      zones: ['BIMA SAKTI', 'SABUK KUKIS', 'NEBULA BENANG', 'BULAN KEJU', 'LAUT AKUARIUM', 'GALAKSI DONAT'],
      looks: { rookie: 'PEMULA', mint: 'MINT', night: 'MALAM', coco: 'COKELAT', royal: 'RAJA', gold: 'EMAS' },
      kinds: { cookie: 'KUKIS', yarn: 'BOLA BENANG', cheese: 'BULAN KEJU', bowl: 'AKUARIUM', donut: 'DONAT' },
      runs: (n) => 'MAIN ' + n + ' KALI', fish: (n) => 'TANGKAP ' + n + ' IKAN SEKALI MAIN', score: (n) => 'RAIH SKOR ' + n + ' SEKALI MAIN',
      land: (n, k) => 'MENDARAT DI ' + n + ' ' + T.kinds[k], leap: (n) => 'LAKUKAN ' + n + ' LOMPATAN SUPER', row: (n) => n + ' LOMPATAN SUPER BERUNTUN',
      missionDone: 'MISI SELESAI', allDone: '3 MISI SELESAI', done: 'SELESAI', superLeap: 'LOMPATAN SUPER', tap: 'KETUK!',
      gift: 'HADIAH HARIAN', giftSub: 'KEMBALI TIAP HARI, IKANNYA MAKIN BANYAK', day: (n) => 'HARI ' + n, take: (n) => 'AMBIL ' + n + ' IKAN',
      adFish: (n) => 'TONTON IKLAN: ' + n + ' IKAN', adBonus: (n) => 'TONTON IKLAN: +' + n + ' IKAN', adGo: 'TONTON IKLAN: LANJUT',
      play: 'MAIN', suits: 'KOSTUM', on: 'DIPAKAI', wear: 'PAKAI', best: (n) => 'REKOR ' + n, next: (z, n) => 'BERIKUTNYA: ' + z + ' DI ' + n,
      newBest: 'REKOR BARU!', lost: 'HILANG DI ANGKASA', again: 'MAIN LAGI', challenge: 'TANTANG',
      dare: (n) => 'TEMANMU DAPAT ' + n + '. KALAHKAN!', dareWon: (n) => 'SKOR ' + n + ' TERLEWATI!', dareDone: 'TANTANGAN MENANG', dareBack: 'TANTANG BALIK',
      share: (n) => 'Skorku ' + n + ' di Orbit Jump. Bisa kalahkan aku?',
    },
  };
  let T = TEXT.en;
  function pickLanguage() {
    const codes = (Platform.languages ? Platform.languages() : []).map((c) => String(c || '').toLowerCase().split(/[-_]/)[0]);
    const code = codes.map((c) => (c === 'in' ? 'id' : c)).find((c) => Object.prototype.hasOwnProperty.call(TEXT, c)) || 'en';
    T = TEXT[code]; document.documentElement.lang = code;
  }

  let dpr = 1, scale = 1, viewW = COL_W, viewH = MIN_H, colX = 0;
  const QS = new URLSearchParams(location.search);
  const FIXED_W = +QS.get('w') || 0, FIXED_H = +QS.get('h') || 0;   // capture mode only
  const CAPTURE = QS.has('capture');
  function resize() {
    dpr = FIXED_W ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const cw = FIXED_W || window.innerWidth, ch = FIXED_H || window.innerHeight;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    scale = Math.min(cw / COL_W, ch / MIN_H);
    viewW = cw / scale; viewH = ch / scale;
    const old = colX; colX = (viewW - COL_W) / 2;
    const dx = colX - old;   // keep the run going when the screen turns
    if (dx && planets.length) {
      for (const p of planets) { p.x += dx; p.baseX += dx; }
      for (const c of treats) c.x += dx;
      if (player) player.x += dx;
      camY = current.y - viewH * 0.68;
    }
  }

  // ---------- save (through the host adapter only) ----------
  let save = { best: 0, fish: 0, muted: false, look: 'rookie', owned: ['rookie'], zone: 0, runs: 0, tut: false, day: 0, streak: 0, m: null, dares: [], dareDay: 0 };
  function persist() { Platform.save(save); }
  function look() { return LOOKS.find((l) => l.id === save.look) || LOOKS[0]; }

  // ---------- missions: three at a time, a new set when all three are done ----------
  const SETS = [['runs', 'fish', 'score'], ['land', 'leap', 'fish'], ['score', 'row', 'land'], ['runs', 'leap', 'score'], ['fish', 'land', 'row'], ['leap', 'score', 'runs']];
  const GOALS = { runs: [3, 4, 5, 6, 8], fish: [2, 4, 6, 8, 10, 13, 16], score: [8, 15, 25, 35, 50, 65, 80, 100, 120], land: [4, 6, 8, 10, 12, 15], leap: [2, 4, 6, 9, 12, 16], row: [2, 2, 3, 3, 4] };
  const KINDS = ['cookie', 'cookie', 'yarn', 'cheese', 'bowl', 'donut'];
  function newSet(n) {
    const list = SETS[n % SETS.length].map((type) => {
      let lvl = 0; for (let i = 0; i < n; i++) if (SETS[i % SETS.length].includes(type)) lvl++;
      const g = GOALS[type], q = { type, goal: g[Math.min(lvl, g.length - 1)], got: 0, done: false };
      if (type === 'land') q.kind = KINDS[Math.min(save.zone, lvl + 1)];
      return q;
    });
    save.m = { n, pay: 5 + Math.min(n, 10), list };
  }
  function missionText(q) { return T[q.type](q.goal, q.kind); }
  const toasts = [];
  // best: the value of this run counts, not the sum over all runs
  function mission(type, value, best, kind) {
    const m = save.m; if (!m) return;
    for (const q of m.list) {
      if (q.done || q.type !== type || (q.kind && q.kind !== kind)) continue;
      q.got = Math.min(q.goal, best ? Math.max(q.got, value) : q.got + value);
      if (q.got < q.goal) continue;
      q.done = true; save.fish += m.pay; toasts.push({ a: T.missionDone, b: m.pay, t: 0 }); play('buy', 1, 0.6);
      if (m.list.every((o) => o.done)) { save.fish += m.pay * 2; toasts.push({ a: T.allDone, b: m.pay * 2, t: 0 }); }
      persist();
    }
  }

  // ---------- daily gift ----------
  const GIFTS = [5, 8, 10, 12, 15, 20, 40];
  function today() { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
  function giftDue() { return save.runs > 0 && today() > save.day; }
  function giftStreak() { return today() === save.day + 1 ? save.streak : 0; }   // a missed day starts again
  function takeGift(times) {
    const i = giftStreak() % 7;
    save.fish += GIFTS[i] * times; save.streak = i + 1; save.day = today(); persist();
    play('buy'); play('zone', 1.2, 0.4);
    if (giftNext === 'run') retry(); else state = 'menu';
  }
  let giftNext = 'menu';

  // ---------- friend challenge: a score to beat, from the link that opened the game ----------
  const DARE_PAY = 25;
  let dare = 0, dareWon = false, dareRun = false, cheer = 0;   // dareRun: beaten in this run
  function utcDay() { return Math.floor(Date.now() / 86400000); }
  // Each score pays once, and one challenge a day: opening your own links is not worth it.
  function darePays() { return !save.dares.includes(dare) && utcDay() > save.dareDay; }
  function winDare() {
    const pay = darePays() ? DARE_PAY : 0;
    dareWon = dareRun = true; cheer = 2.4;
    if (pay) { save.fish += pay; save.dares.push(dare); save.dareDay = utcDay(); persist(); }
    toasts.push({ a: T.dareDone, b: pay, t: 0 });
    play('buy'); play('zone', 1.2, 0.5); Platform.haptic('coin'); Platform.happytime();
    ['#ffd24a', '#ff7fa3', '#8dffb0', '#7fd8ff', '#ffffff'].forEach((c) => burst(player.x, player.y, c, 16, 700));
  }
  function shareScore() { return Platform.shareAvailable ? score || save.best : 0; }   // 0: nothing to send
  function sendDare(n) { Platform.share(T.share(n), n); }

  // ---------- sound: real files, played through Web Audio ----------
  let actx = null, master = null, musicGain = null, musicOn = false, hostMuted = false, hidden = false;
  const buffers = {};
  const SFX = ['jump', 'land', 'fish', 'lose', 'zone', 'crumble', 'tap', 'buy'];
  function initAudio() {
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      master = actx.createGain(); master.connect(actx.destination);
      musicGain = actx.createGain(); musicGain.gain.value = 0.55; musicGain.connect(master);
    } catch (e) { actx = null; }
  }
  function loadSound(name) {
    if (!actx) return Promise.resolve();
    return fetch('audio/' + name + '.mp3').then((r) => r.arrayBuffer())
      .then((b) => new Promise((ok, no) => actx.decodeAudioData(b, ok, no)))
      .then((buf) => { buffers[name] = buf; }).catch(() => {});
  }
  function syncAudio() {
    if (!actx) return;
    master.gain.value = (save.muted || hostMuted) ? 0 : 1;
    if (hidden || hostMuted) { if (actx.state === 'running') actx.suspend(); } else if (unlocked && actx.state !== 'running') actx.resume();
    if (unlocked && !musicOn && buffers.music) {
      const s = actx.createBufferSource(); s.buffer = buffers.music; s.loop = true;
      s.loopStart = 0.05; s.loopEnd = 56.049;   // the file repeats its first second at the end
      s.connect(musicGain); s.start(0, 0.05); musicOn = true;
    }
  }
  let unlocked = false;
  function unlock() { unlocked = true; syncAudio(); }
  function play(name, rate, vol) {
    if (!actx || save.muted || hostMuted || !buffers[name] || actx.state !== 'running') return;
    const s = actx.createBufferSource(), g = actx.createGain();
    s.buffer = buffers[name]; s.playbackRate.value = rate || 1; g.gain.value = vol === undefined ? 0.6 : vol;
    s.connect(g); g.connect(master); s.start();
  }

  // ---------- sky ----------
  const stars = [];
  for (let i = 0; i < 110; i++) stars.push({ x: Math.random(), y: Math.random(), z: 0.2 + Math.random() * 0.8, big: Math.random() < 0.12 });
  const clouds = [];
  for (let i = 0; i < 7; i++) clouds.push({ x: Math.random(), y: i / 7, r: 130 + Math.random() * 190, z: 0.25 + Math.random() * 0.2 });

  // ---------- game state ----------
  let state = 'loading';       // loading | menu | looks | play | dying | over
  let planets = [], treats = [], particles = [], trail = [], popups = [];
  let player, current, camY = 0, score = 0, runFish = 0, flightT, shake, deadT, continued, topY, made, clock = 0;
  let zoneIdx = 0, zoneBlend = 1, banner = 0, newBest = false, newZone = false, squash = 0, combo = 0, slow = 1, caught = 0, bonusUsed = false, brief = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function zoneOf(n) { let z = 0; while (z + 1 < ZONES.length && n >= ZONES[z + 1].at) z++; return z; }

  function makePlanet(y, level) {
    const mix = ZONES[zoneOf(level)].mix;
    const kind = level === 0 ? 'moon' : mix[Math.floor(Math.random() * mix.length)];
    const r = Math.max(46, rand(62, 84) - level * 0.45);
    const speed = (rand(1.3, 2.0) + Math.min(level, 80) * 0.018) * (Math.random() < 0.5 ? -1 : 1);
    const p = { x: colX + rand(r + 50, COL_W - r - 50), y, r, r0: r, kind, angle: rand(0, TAU), speed, moveAmp: 0, movePhase: rand(0, TAU), baseX: 0, stood: 0, gone: false };
    if (level > 14 && Math.random() < Math.min(0.12 + level * 0.005, 0.5)) p.moveAmp = rand(40, Math.min(140, COL_W / 2 - r - 60));
    p.baseX = Math.min(Math.max(p.x, colX + r + 50 + p.moveAmp), colX + COL_W - r - 50 - p.moveAmp);
    p.x = p.baseX;
    return p;
  }

  function addPlanetAbove() {
    const level = made++;
    const gap = Math.min(rand(265, 330) + level * 1.4, 430);
    const y = topY - gap, prev = planets[planets.length - 1], p = makePlanet(y, level);
    planets.push(p);
    if (prev && Math.random() < 0.6) treats.push({ x: (prev.x + p.x) / 2 + rand(-50, 50), y: (prev.y + p.y) / 2, t: rand(0, 6), taken: false });
    topY = y;
  }

  function reset() {
    planets = []; treats = []; particles = []; trail = []; popups = [];
    score = 0; runFish = 0; flightT = 0; shake = 0; deadT = 0; continued = false; made = 1; combo = 0; caught = 0; bonusUsed = false; brief = 0; dareRun = false; cheer = 0;
    zoneIdx = 0; zoneBlend = 1; banner = 0; newBest = false; newZone = false; squash = 0;
    const first = makePlanet(0, 0);
    first.x = first.baseX = colX + COL_W / 2; first.r = first.r0 = 88; first.moveAmp = 0; first.speed = 1.2;
    planets.push(first); topY = 0;
    for (let i = 0; i < 6; i++) addPlanetAbove();
    current = first;
    player = { attached: true, rel: -Math.PI / 2 - first.angle, x: 0, y: 0, vx: 0, vy: 0, dir: 0 };
    camY = first.y - viewH * 0.68;
    placeOnPlanet();
  }

  function placeOnPlanet() {
    const a = current.angle + player.rel, d = current.r + PLAYER_R;
    player.x = current.x + Math.cos(a) * d; player.y = current.y + Math.sin(a) * d; player.dir = a;
  }

  function burst(x, y, color, n, spd) {
    if (particles.length > 220) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = rand(spd * 0.3, spd);
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.35, 0.8), max: 0.8, color, r: rand(4, 9) });
    }
  }

  // How well a jump right now would reach the next planet: true inside the given share of its width.
  function aimed(share) {
    if (!player.attached) return false;
    const nx = planets[planets.indexOf(current) + 1];
    if (!nx) return false;
    const dx = nx.x - player.x, dy = nx.y - player.y;
    const diff = ((player.dir - Math.atan2(dy, dx) + Math.PI * 3) % TAU + TAU) % TAU - Math.PI;
    return Math.abs(diff) < Math.asin(Math.min(1, (nx.r + PLAYER_R) / Math.hypot(dx, dy))) * share;
  }

  function jump() {
    if (!player.attached) return;
    const a = current.angle + player.rel;
    player.attached = false; player.vx = Math.cos(a) * LAUNCH_SPEED; player.vy = Math.sin(a) * LAUNCH_SPEED;
    player.from = current; flightT = 0;
    play('jump', rand(0.95, 1.08), 0.45);
    burst(player.x, player.y, '#ffffff', 5, 200);
  }

  function die() {
    state = 'dying'; deadT = 0; shake = 16;
    play('lose', 1, 0.6); Platform.haptic('die'); Platform.gameplayStop();
    newBest = score > save.best; if (newBest) save.best = score;
    save.fish += runFish; runFish = 0;
    if (!continued) mission('runs', 1);
    save.runs++; persist();
  }

  function startRun() {
    if (!save.m || save.m.list.every((q) => q.done)) newSet(save.m ? save.m.n + 1 : 0);
    reset(); brief = save.tut ? 3.6 : 0; state = 'play'; Platform.gameplayStart();
  }

  function continueRun() {
    // Back on the last planet, made safe again.
    continued = true; combo = 0;
    current.gone = false; current.stood = 0; current.r = current.r0;
    if (planets.indexOf(current) < 0) planets.unshift(current);
    player.attached = true; player.rel = -Math.PI / 2 - current.angle;
    placeOnPlanet(); trail = []; state = 'play'; Platform.gameplayStart();
  }

  // ---------- update ----------
  function land(p) {
    current = p; player.attached = true;
    player.rel = Math.atan2(player.y - p.y, player.x - p.x) - p.angle;
    placeOnPlanet(); trail = []; squash = 1;
    const idx = planets.indexOf(p), from = planets.indexOf(player.from);
    const steps = idx - from, back = steps < 1;
    if (!back) {
      combo = steps > 1 ? combo + 1 : 0;
      const gained = steps > 1 ? steps * 2 : 1;   // skipping a planet pays double
      score += gained;
      popups.push({ x: player.x, y: player.y - 50, text: steps > 1 ? '+' + gained + ' ' + T.superLeap : '+1', t: 0, gold: steps > 1 });
      mission('score', score, true); mission('land', 1, false, p.kind);
      if (steps > 1) { mission('leap', 1); mission('row', combo, true); }
    }
    burst(player.x, player.y, BURST[p.kind], 14, 320);
    if (dare && !dareWon && score > dare) winDare();
    play('land', 0.85 + Math.min(score, 60) * 0.008, 0.5); Platform.haptic('land');
    while (planets.length - idx < 6) addPlanetAbove();
    const z = zoneOf(score);
    if (z > zoneIdx) {
      zoneIdx = z; zoneBlend = 0; banner = 2.4; play('zone', 1, 0.6); Platform.happytime();
      if (z > save.zone) { save.zone = z; newZone = true; persist(); }
    }
    if (!save.tut && score >= 3) { save.tut = true; persist(); }
  }

  function update(real) {
    clock += real;
    // The first jumps ever: time slows while the cat is lined up, so the player sees when to tap.
    const teach = state === 'play' && !save.tut && player.attached && aimed(0.75);
    slow += ((teach ? 0.16 : 1) - slow) * Math.min(1, real * 12);
    const dt = real * slow;

    for (const p of planets) {
      p.angle += p.speed * dt;
      if (p.moveAmp) { p.movePhase += dt * 1.4; p.x = p.baseX + Math.sin(p.movePhase) * p.moveAmp; }
    }
    for (const c of treats) c.t += dt;
    if (state !== 'play' && state !== 'dying' && state !== 'over') placeOnPlanet();

    if (state === 'play') {
      if (player.attached) {
        current.stood += dt;
        if (current.kind === 'yarn') current.r = Math.max(34, current.r0 - current.stood * 7);  // the ball unrolls
        placeOnPlanet();
        if (current.kind === 'cheese' && current.stood > CHEESE_LIFE) {
          current.gone = true; burst(current.x, current.y, '#ffd24a', 34, 520); shake = 10; play('crumble', 1.2, 0.7);
          jump();
        }
      } else {
        flightT += dt;
        player.x += player.vx * dt; player.y += player.vy * dt;
        trail.push({ x: player.x, y: player.y }); if (trail.length > 12) trail.shift();
        for (const c of treats) {
          if (!c.taken && Math.hypot(c.x - player.x, c.y - player.y) < 46) {
            c.taken = true; runFish++; caught++; mission('fish', caught, true); play('fish', rand(0.95, 1.15), 0.4); Platform.haptic('coin'); burst(c.x, c.y, '#ffb35c', 9, 260);
          }
        }
        for (const p of planets) {
          if (p === player.from || p.gone) continue;
          if (Math.hypot(p.x - player.x, p.y - player.y) < p.r + PLAYER_R) { land(p); break; }
        }
        const sx = player.x, sy = player.y - camY;
        if (!player.attached && (flightT > MAX_FLIGHT || sx < -60 || sx > viewW + 60 || sy > viewH + 60 || sy < -260)) die();
      }
      while (planets.length > 2 && planets[0] !== current && planets[0] !== player.from && planets[0].y - camY > viewH + 400) planets.shift();
      treats = treats.filter((c) => !c.taken && c.y - camY < viewH + 200);
    }
    if (state === 'dying') {
      deadT += dt; player.x += player.vx * dt * 0.25; player.y += player.vy * dt * 0.25;
      if (deadT > 0.9) state = 'over';
    }

    camY += (current.y - viewH * 0.68 - camY) * Math.min(1, dt * 4);
    shake = Math.max(0, shake - dt * 40); squash = Math.max(0, squash - dt * 5);
    zoneBlend = Math.min(1, zoneBlend + real * 0.8); cheer = Math.max(0, cheer - real); if (!cheer) banner = Math.max(0, banner - real); brief = Math.max(0, brief - real);
    if (toasts.length && (toasts[0].t += real) > 1.7) toasts.shift();
    for (const q of particles) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.96; q.vy *= 0.96; q.life -= dt; }
    particles = particles.filter((q) => q.life > 0);
    for (const u of popups) u.t += dt;
    popups = popups.filter((u) => u.t < 0.9);
  }

  // ---------- drawing helpers ----------
  const FONT = '"Arial Rounded MT Bold", "Baloo 2", "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  function font(size) { ctx.font = '900 ' + size + 'px ' + FONT; }
  // max: the width the text may take, it gets smaller to fit.
  function text(str, x, y, size, color, align, outline, max) {
    font(size);
    if (max) { const w = ctx.measureText(str).width; if (w > max) font(Math.floor(size * max / w * 10) / 10); }
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (outline) { ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = outline; ctx.strokeText(str, x, y); }
    ctx.fillStyle = color; ctx.fillText(str, x, y);
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function button(label, x, y, w, h, color, low, iconName) {
    const X = x - w / 2, Y = y - h / 2;
    roundRect(X, Y + 8, w, h, 30); ctx.fillStyle = INK; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke();
    roundRect(X, Y, w, h, 30); ctx.stroke(); ctx.fillStyle = low; ctx.fill();
    roundRect(X, Y, w, h - 10, 28); ctx.fillStyle = color; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; roundRect(X + 22, Y + 9, w - 44, 9, 4.5); ctx.fill();
    text(label, x + (iconName ? 28 : 0), y - 2, 36, INK, 'center', 0, w - (iconName ? 92 : 28));
    if (iconName) { const m = ctx.measureText(label).width; Art.icon[iconName](ctx, x + 28 - m / 2 - 40, y - 4, 24); }
    return { x: X, y: Y, w, h: h + 8 };
  }
  function roundBtn(x, y, r) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = 'rgba(28,19,64,0.55)'; ctx.fill();
    return { x: x - r - 8, y: y - r - 8, w: r * 2 + 16, h: r * 2 + 16 };
  }
  function mixColor(a, b, t) {
    const n = (s, i) => parseInt(s.substr(1 + i * 2, 2), 16);
    return 'rgb(' + [0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t)).join(',') + ')';
  }
  function drawCat(x, y, rot, size, lk, pose, sq) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(size * (1 + sq * 0.22), size * (1 - sq * 0.26));
    Art.cat(ctx, lk, pose, clock, clock % 3.4 < 0.14); ctx.restore();
  }

  let ui = {};
  const WIDE = COL_W - 50;    // room for a line of text, its outline included
  function logo(cx, y, k) {
    // The O of ORBIT is a cat planet.
    const word = (w, yy, color, tilt, skip) => {
      ctx.save(); ctx.translate(cx, yy); ctx.rotate(tilt); ctx.scale(k, k);
      ctx.font = '900 132px ' + FONT; const ws = [...w].map((c) => (skip && c === 'O' ? 118 : ctx.measureText(c).width + 4)), tot = ws.reduce((a, b) => a + b, 0);
      let x = -tot / 2;
      [...w].forEach((c, i) => {
        const lx = x + ws[i] / 2, ly = Math.sin(clock * 2.2 + i * 0.7) * 5; x += ws[i];
        if (skip && c === 'O') {
          ctx.save(); ctx.translate(lx, ly - 2); ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.lineJoin = 'round';
          [-1, 1].forEach((s) => { ctx.beginPath(); ctx.moveTo(s * 48, -18); ctx.lineTo(s * 47, -68); ctx.lineTo(s * 12, -46); ctx.closePath(); ctx.stroke(); ctx.fill(); });
          ctx.restore(); ctx.beginPath(); ctx.arc(lx, ly - 2, 53, 0, TAU); ctx.lineWidth = 24; ctx.strokeStyle = INK; ctx.stroke();
          Art.planet(ctx, 'cheese', lx, ly - 2, 54, clock * 0.5);
        } else { text(c, lx, ly + 10, 132, INK, 'center', 26); text(c, lx, ly, 132, color, 'center', 20); }
      });
      ctx.restore();
    };
    word('ORBIT', y, '#ffd24a', -0.05, true); word('JUMP', y + 128 * k, '#ff7fa3', 0.03, false);
  }

  function fishCount(n, x, y) { Art.fish(ctx, x, y, 48, '#ff8a3c'); text(String(n), x + 38, y + 2, 38, '#ffffff', 'left', 8); }

  function journey(cx, y, done) {
    const gap = Math.min(92, (viewW - 160) / 5);
    ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 8; ctx.setLineDash([2, 18]);
    ctx.beginPath(); ctx.moveTo(cx - gap * 2.5, y); ctx.lineTo(cx + gap * 2.5, y); ctx.stroke(); ctx.setLineDash([]);
    ['moon', 'cookie', 'yarn', 'cheese', 'bowl', 'donut'].forEach((k, i) => {
      const x = cx + (i - 2.5) * gap, open = i <= done;
      if (open) Art.planet(ctx, k, x, y, 28, clock * 0.4);
      else { ctx.beginPath(); ctx.arc(x, y, 26, 0, TAU); ctx.fillStyle = '#6b5ca3'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); Art.icon.lock(ctx, x, y - 1, 14); }
    });
  }

  function missions(cx, y, step) {
    save.m.list.forEach((q, i) => {
      const w = 600, x = cx - w / 2, yy = y + i * step;
      roundRect(x, yy - 21, w, 42, 21); ctx.fillStyle = 'rgba(28,19,64,0.78)'; ctx.fill();
      const k = q.got / q.goal; if (k > 0) { roundRect(x, yy - 21, Math.max(42, w * k), 42, 21); ctx.fillStyle = q.done ? '#2f9e5f' : '#5a3fa8'; ctx.fill(); }
      let room = w - 62;
      if (q.done) { text(T.done, x + w - 22, yy + 1, 26, '#d8ffe4', 'right'); room -= ctx.measureText(T.done).width; }
      else { text(q.got + '/' + q.goal, x + w - 92, yy + 1, 26, '#ffd24a', 'right'); room -= 70 + ctx.measureText(q.got + '/' + q.goal).width; Art.fish(ctx, x + w - 64, yy, 30, '#ff8a3c'); text(String(save.m.pay), x + w - 18, yy + 1, 24, '#ffffff', 'right'); }
      text(missionText(q), x + 24, yy + 1, 26, '#ffffff', 'left', 0, room);
    });
  }

  function drawGift(cx, mid) {
    const now = giftStreak() % 7;
    text(T.gift, cx, mid - 420, 76, '#ffd24a', 'center', 16, WIDE);
    text(T.giftSub, cx, mid - 340, 30, '#ffffff', 'center', 8, WIDE);
    GIFTS.forEach((n, i) => {
      const big = i === 6, w = big ? 620 : 192, h = big ? 150 : 170, x = big ? cx : cx + ((i % 3) - 1) * 214, y = big ? mid + 170 : mid - 200 + Math.floor(i / 3) * 194;
      const on = i === now, past = i < now;
      roundRect(x - w / 2, y - h / 2, w, h, 30); ctx.fillStyle = on ? '#8dffb0' : past ? '#8f83bd' : '#efe9ff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke();
      text(T.day(i + 1), big ? x - 190 : x, big ? y : y - 50, big ? 40 : 28, INK);
      const s = on ? 1 + Math.sin(clock * 5) * 0.06 : 1;
      Art.fish(ctx, x - (big ? 10 : 34), y + (big ? 0 : 18), (big ? 76 : 56) * s, '#ff8a3c');
      text(past ? 'OK' : '+' + n, x + (big ? 70 : 6), y + (big ? 2 : 20), big ? 60 : 40, INK, 'left');
    });
    let by = mid + 325;
    if (Platform.rewardedAvailable) { ui.gift2 = button(T.adFish(GIFTS[now] * 2), cx, by, 540, 96, '#ffd24a', '#e8a72c', 'ad'); by += 124; }
    ui.gift = button(T.take(GIFTS[now]), cx, by, 540, 96, '#8dffb0', '#4fd07a');
  }

  function drawSky() {
    const a = ZONES[Math.max(0, zoneIdx - 1)], b = ZONES[zoneIdx], t = zoneIdx ? zoneBlend : 1;
    const bg = ctx.createLinearGradient(0, 0, 0, viewH);
    bg.addColorStop(0, mixColor(a.top, b.top, t)); bg.addColorStop(1, mixColor(a.low, b.low, t));
    ctx.fillStyle = bg; ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle = mixColor(a.glow, b.glow, t); ctx.globalAlpha = 0.28;
    for (const c of clouds) {
      const H = viewH + 700, y = ((c.y * H - camY * c.z) % H + H) % H - 350, x = c.x * viewW;
      ctx.beginPath(); ctx.arc(x, y, c.r, 0, TAU); ctx.arc(x + c.r * 0.9, y + c.r * 0.25, c.r * 0.7, 0, TAU); ctx.arc(x - c.r * 0.9, y + c.r * 0.3, c.r * 0.6, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#fff6d6';
    for (const s of stars) {
      const y = ((s.y * viewH - camY * s.z * 0.15) % viewH + viewH) % viewH, x = s.x * viewW;
      ctx.globalAlpha = (0.3 + s.z * 0.5) * (s.big ? 0.75 + Math.sin(clock * 3 + s.x * 40) * 0.25 : 1);
      if (s.big) { const q = 9; ctx.beginPath(); ctx.moveTo(x, y - q); ctx.quadraticCurveTo(x, y, x + q, y); ctx.quadraticCurveTo(x, y, x, y + q); ctx.quadraticCurveTo(x, y, x - q, y); ctx.quadraticCurveTo(x, y, x, y - q); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(x, y, s.z * 2.4, 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  function drawWorld() {
    ctx.save();
    ctx.translate(shake ? rand(-shake, shake) : 0, -camY + (shake ? rand(-shake, shake) : 0));
    for (const c of treats) if (!c.taken) { ctx.save(); ctx.translate(c.x, c.y + Math.sin(c.t * 2) * 7); ctx.rotate(Math.sin(c.t * 3) * 0.18); Art.fish(ctx, 0, 0, 50, '#ff8a3c'); ctx.restore(); }
    const teaching = state === 'play' && !save.tut && player.attached;
    const nxt = planets[planets.indexOf(current) + 1];
    for (const p of planets) {
      if (p.gone || p.y - camY < -260 || p.y - camY > viewH + 260) continue;
      if (teaching && p === nxt) {
        ctx.strokeStyle = aimed(0.75) ? '#8dffb0' : 'rgba(255,255,255,0.5)'; ctx.lineWidth = 8; ctx.setLineDash([18, 16]); ctx.lineDashOffset = -clock * 40;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 22 + Math.sin(clock * 6) * 4, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
      let jx = 0;
      if (p.kind === 'cheese' && p === current && player.attached && p.stood > 1.6) jx = Math.sin(clock * 60) * (p.stood - 1.6) * 1.8;
      Art.planet(ctx, p.kind, p.x + jx, p.y, p.r, p.angle);
      if (p.kind === 'cheese' && p.stood > 0.7 && !p.gone) Art.cracks(ctx, p.x + jx, p.y, p.r, p.angle, Math.min(1, (p.stood - 0.7) / (CHEESE_LIFE - 0.7)));
    }
    if (player.attached && state === 'play') {
      const good = teaching && aimed(0.75);
      ctx.fillStyle = good ? '#8dffb0' : '#ffffff';
      for (let i = 0; i < 6; i++) { const d = 92 + i * 24 + (clock * 50) % 24; ctx.globalAlpha = (good ? 0.95 : 0.5) * (1 - i / 7); ctx.beginPath(); ctx.arc(player.x + Math.cos(player.dir) * d, player.y + Math.sin(player.dir) * d, 5.5 - i * 0.5, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < trail.length; i++) { ctx.globalAlpha = (i / trail.length) * 0.5; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(trail[i].x, trail[i].y, 15 * (i / trail.length), 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (state !== 'over') {
      const lk = look();
      if (player.attached) drawCat(current.x + Math.cos(player.dir) * (current.r + 3), current.y + Math.sin(player.dir) * (current.r + 3), player.dir + Math.PI / 2, 0.86, lk, 'stand', squash);
      else {
        const rot = Math.atan2(player.vy, player.vx) + Math.PI / 2 + (state === 'dying' ? deadT * 9 : 0), sz = state === 'dying' ? Math.max(0.1, 0.86 * (1 - deadT * 0.8)) : 0.86;
        ctx.save(); ctx.translate(player.x, player.y); ctx.rotate(rot); ctx.translate(0, 40 * sz); ctx.scale(sz * 0.94, sz * 1.06); Art.cat(ctx, lk, state === 'dying' ? 'lost' : 'fly', clock, false); ctx.restore();
      }
    }
    for (const q of particles) { ctx.globalAlpha = Math.max(0, q.life / q.max); ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (0.4 + q.life), 0, TAU); ctx.fill(); }
    for (const u of popups) { ctx.globalAlpha = Math.min(1, 2 - u.t * 2.2); const sz = u.gold ? 46 : 42; font(sz); const half = Math.max(150, ctx.measureText(u.text).width / 2 + 12), px = Math.max(half, Math.min(viewW - half, u.x)); text(u.text, px, u.y - u.t * 70, sz, u.gold ? '#ffd24a' : '#ffffff', 'center', 10); }
    ctx.globalAlpha = 1;
    if (teaching && aimed(0.75)) { const s = 1 + Math.sin(clock * 14) * 0.12; Art.icon.hand(ctx, colX + COL_W - 130, camY + viewH * 0.82, 62 * s); text(T.tap, colX + COL_W - 130, camY + viewH * 0.82 - 90, 56, '#8dffb0', 'center', 12, 230); }
    ctx.restore();
  }

  // The score to beat, left of the score.
  function dareTag(right, y) {
    font(30); const w = ctx.measureText(String(dare)).width + 66, x = Math.max(12, right - w);
    roundRect(x, y - 23, w, 46, 23); ctx.fillStyle = dareRun ? '#2f9e5f' : 'rgba(28,19,64,0.78)'; ctx.fill();
    Art.icon.flag(ctx, x + 29, y, 15); text(String(dare), x + 48, y + 1, 30, dareRun ? '#ffffff' : '#ffd24a', 'left');
  }
  function dareBanner(cx, y) {
    const pay = darePays(), w = 660, s = 1 + Math.sin(clock * 4) * 0.012;
    ctx.save(); ctx.translate(cx, y); ctx.scale(s, s);
    roundRect(-w / 2, -32, w, 64, 32); ctx.fillStyle = '#7b4dff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke();
    Art.icon.flag(ctx, -w / 2 + 42, 0, 20);
    text(T.dare(dare), -w / 2 + 72, 1, 30, '#ffffff', 'left', 0, w - 100 - (pay ? 124 : 0));
    if (pay) { Art.fish(ctx, w / 2 - 110, 0, 38, '#ff8a3c'); text('+' + DARE_PAY, w / 2 - 24, 1, 30, '#ffd24a', 'right'); }
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ui = {};
    drawSky();
    const cx = viewW / 2, mid = viewH / 2;
    if (state === 'looks') { drawLooks(cx, mid); return; }
    if (state === 'gift') { drawGift(cx, mid); return; }
    if (state !== 'menu') drawWorld();
    if (!CAPTURE) { ui.mute = roundBtn(viewW - 62, 62, 36); Art.icon.sound(ctx, viewW - 62, 62, 23, !(save.muted || hostMuted)); }

    if (state === 'play' || state === 'dying') {
      text(String(score), cx, 96, 104, '#ffffff', 'center', 16);
      if (dare && (!dareWon || dareRun)) dareTag(cx - ctx.measureText(String(score)).width / 2 - 24, 124);
      fishCount(save.fish + runFish, 58, 62);
      const z = ZONES[zoneIdx], n = ZONES[zoneIdx + 1];
      if (n) {
        const w = 260, k = Math.min(1, (score - z.at) / (n.at - z.at)), y = 172;
        roundRect(cx - w / 2, y - 10, w, 20, 10); ctx.fillStyle = INK; ctx.fill();
        if (k > 0) { roundRect(cx - w / 2 + 4, y - 6, Math.max(12, (w - 8) * k), 12, 6); ctx.fillStyle = '#ffd24a'; ctx.fill(); }
        Art.planet(ctx, n.mix[0], cx + w / 2 + 14, y, 22, clock);
      }
      if ((cheer || banner) > 0 && state === 'play') {
        const left = cheer || banner, k = Math.min(1, (2.4 - left) * 5) * Math.min(1, left * 3);
        ctx.globalAlpha = k; text(cheer ? T.dareWon(dare) : T.zones[zoneIdx], cx, cheer ? Math.max(350, viewH * 0.3) : viewH * 0.3, cheer ? 76 : 66, cheer ? '#8dffb0' : '#ffd24a', 'center', 16, WIDE); ctx.globalAlpha = 1;
      }
      if (brief > 0 && !toasts.length) { ctx.globalAlpha = Math.min(1, brief * 2, (3.6 - brief) * 4); missions(cx, 236, 50); ctx.globalAlpha = 1; }
    }

    if (state === 'menu') {
      logo(cx, mid - 390, 1);
      fishCount(save.fish, 58, 62);
      Art.planet(ctx, 'moon', cx, mid + 90, 128, clock * 0.25);
      drawCat(cx, mid - 34, Math.sin(clock * 1.4) * 0.05, 1.75, look(), 'stand', 0);
      journey(cx, mid + 278, save.zone);
      if (dare && !dareWon) dareBanner(cx, mid + 200);
      if (save.best) text(T.best(save.best), cx, mid + 336, 36, '#ffffff', 'center', 8);
      const n = shareScore(), sx = n ? cx + 85 : cx + 158;   // a third button when there is a score to send
      ui.play = button(T.play, n ? cx - 174 : cx - 100, mid + 430, n ? 280 : 300, 104, '#8dffb0', '#4fd07a');
      ui.looks = button(T.suits, sx, mid + 430, 190, 104, '#ffd24a', '#e8a72c');
      if (n) { ui.share = button('', cx + 259, mid + 430, 110, 104, '#ff9dbb', '#e2668f'); Art.icon.send(ctx, cx + 259, mid + 426, 28); }
      if (LOOKS.some((l) => l.cost && l.cost <= save.fish && !save.owned.includes(l.id))) { ctx.beginPath(); ctx.arc(sx + 88, mid + 384, 17, 0, TAU); ctx.fillStyle = '#ff5d8f'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); }
    }

    if (state === 'over') {
      ctx.fillStyle = 'rgba(28,19,64,0.62)'; ctx.fillRect(0, 0, viewW, viewH);
      if (!CAPTURE) { ui.mute = roundBtn(viewW - 62, 62, 36); Art.icon.sound(ctx, viewW - 62, 62, 23, !(save.muted || hostMuted)); }
      fishCount(save.fish, 58, 62);
      const msg = dareRun ? T.dareWon(dare) : newBest ? T.newBest : newZone ? T.zones[save.zone] + '!' : T.lost;
      text(msg, cx, mid - 420, 64, dareRun ? '#8dffb0' : newBest || newZone ? '#ffd24a' : '#ff7fa3', 'center', 14, WIDE);
      text(String(score), cx, mid - 300, 160, '#ffffff', 'center', 22);
      const n = ZONES[save.zone + 1];
      text(T.best(save.best) + (n ? '   ' + T.next(T.zones[save.zone + 1], n.at) : ''), cx, mid - 196, 30, '#ffd24a', 'center', 8, WIDE);
      missions(cx, mid - 128, 52);
      let by = mid + 92;
      if (!continued && Platform.rewardedAvailable && score > 0) { ui.cont = button(T.adGo, cx, by, 540, 96, '#8dffb0', '#4fd07a', 'ad'); by += 124; }
      else if (continued && !bonusUsed && Platform.rewardedAvailable) { ui.bonus = button(T.adBonus(BONUS), cx, by, 540, 96, '#8dffb0', '#4fd07a', 'ad'); by += 124; }
      ui.retry = button(T.again, cx, by, 540, 96, '#7fd8ff', '#3fa9d6'); by += 124;
      const back = dareRun && shareScore() > 0, wide = back || !shareScore();
      if (back) { ui.share = button(T.dareBack, cx, by, 540, 96, '#ff9dbb', '#e2668f', 'send'); by += 124; }
      ui.looks = button(T.suits, wide ? cx : cx - 160, by, wide ? 540 : 220, 96, '#ffd24a', '#e8a72c');
      if (!wide) ui.share = button(T.challenge, cx + 120, by, 300, 96, '#ff9dbb', '#e2668f');
    }

    if (toasts.length) {
      const u = toasts[0], k = Math.min(1, u.t * 6, (1.7 - u.t) * 5), y = 250 - (1 - k) * 30;
      ctx.globalAlpha = Math.max(0, k); roundRect(cx - 250, y - 38, 500, 76, 38); ctx.fillStyle = '#2f9e5f'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke();
      if (u.b) { text(u.a, cx - 212, y + 1, 36, '#ffffff', 'left', 0, 306); Art.fish(ctx, cx + 130, y, 44, '#ff8a3c'); text('+' + u.b, cx + 164, y + 1, 36, '#ffd24a', 'left'); }
      else text(u.a, cx, y + 1, 36, '#ffffff', 'center', 0, 440);
      ctx.globalAlpha = 1;
    }
  }
  const BONUS = 15;

  function drawLooks(cx, mid) {
    text(T.suits, cx, mid - 460, 72, '#ffd24a', 'center', 16);
    fishCount(save.fish, 58, 62);
    ui.close = roundBtn(viewW - 62, 62, 36); Art.icon.close(ctx, viewW - 62, 62, 24);
    ui.cards = [];
    LOOKS.forEach((l, i) => {
      const w = 212, h = 400, x = cx + ((i % 3) - 1) * 230, y = mid - 180 + Math.floor(i / 3) * 430;
      const own = save.owned.includes(l.id), on = save.look === l.id, can = own || save.fish >= l.cost;
      roundRect(x - w / 2, y - h / 2, w, h, 34); ctx.fillStyle = on ? '#8dffb0' : own ? '#efe9ff' : '#b9addf'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke();
      drawCat(x, y + 78, 0, 2, l, 'stand', 0);
      text(T.looks[l.id], x, y + 118, 32, INK, 'center', 0, w - 28);
      if (on) text(T.on, x, y + 162, 32, '#1f7a45', 'center', 0, w - 28);
      else if (own) text(T.wear, x, y + 162, 32, '#5a3fa8', 'center', 0, w - 28);
      else { Art.fish(ctx, x - 32, y + 162, 40, '#ff8a3c'); text(String(l.cost), x + 0, y + 163, 34, can ? '#1f7a45' : '#8a2f5a', 'left'); }
      ui.cards.push({ x: x - w / 2, y: y - h / 2, w, h, l });
    });
  }

  // ---------- input ----------
  function hit(r, x, y) { return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  let busy = false, looksFrom = 'menu', overAt = 0;
  function retry() {
    if (busy) return;
    if (giftDue()) { giftNext = 'run'; state = 'gift'; return; }
    if (!Platform.interstitial || save.runs < 3) { startRun(); return; }   // no ad during the first runs
    busy = true;
    Platform.interstitial().then(() => { busy = false; startRun(); });
  }
  function onTap(px, py) {
    unlock();
    if (busy || state === 'loading' || hostPaused) return;
    const x = px / scale, y = py / scale;
    if (hit(ui.mute, x, y)) { save.muted = !save.muted; persist(); syncAudio(); return; }
    if (state === 'play') { jump(); return; }
    if (state === 'looks') {
      if (hit(ui.close, x, y)) { play('tap'); state = looksFrom; return; }
      const c = (ui.cards || []).find((k) => hit(k, x, y)); if (!c) return;
      if (save.owned.includes(c.l.id)) { save.look = c.l.id; play('tap'); persist(); }
      else if (save.fish >= c.l.cost) { save.fish -= c.l.cost; save.owned.push(c.l.id); save.look = c.l.id; play('buy'); play('zone', 1.2, 0.4); persist(); }
      else play('tap', 0.7);
      return;
    }
    if (state === 'gift') {
      if (hit(ui.gift, x, y)) takeGift(1);
      else if (hit(ui.gift2, x, y)) { busy = true; Platform.rewarded().then((ok) => { busy = false; if (ok) takeGift(2); }); }
      return;
    }
    if (hit(ui.looks, x, y)) { play('tap'); looksFrom = state; state = 'looks'; return; }
    if (state === 'menu') { play('tap'); if (hit(ui.share, x, y)) sendDare(shareScore()); else startRun(); return; }
    if (state === 'over') {
      if (hit(ui.cont, x, y)) { busy = true; Platform.rewarded().then((ok) => { busy = false; if (ok) continueRun(); }); return; }
      if (hit(ui.bonus, x, y)) { busy = true; Platform.rewarded().then((ok) => { busy = false; if (ok) { bonusUsed = true; save.fish += BONUS; play('buy'); persist(); } }); return; }
      if (hit(ui.retry, x, y)) { play('tap'); retry(); return; }
      if (hit(ui.share, x, y)) sendDare(shareScore());
    }
  }
  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.button === 0 || e.button === undefined) onTap(e.clientX, e.clientY); });
  // Some browsers only allow sound after the finger is lifted.
  canvas.addEventListener('pointerup', unlock);
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' && e.code !== 'Enter' && e.code !== 'ArrowUp') return;
    e.preventDefault(); if (e.repeat) return;
    if (state === 'over') { unlock(); if (!hostPaused) retry(); } else if (state === 'gift') { unlock(); if (!hostPaused && !busy) takeGift(1); } else if (state !== 'looks') onTap(-1000, -1000);
  });

  // ---------- loop ----------
  let last = performance.now(), hostPaused = false;
  function visible() { hidden = document.hidden; last = performance.now(); syncAudio(); }
  document.addEventListener('visibilitychange', visible);
  window.addEventListener('pagehide', () => { hidden = true; syncAudio(); });
  window.addEventListener('pageshow', visible);
  Platform.onPause = (v) => { hostPaused = v; last = performance.now(); };
  Platform.onAudio = (on) => { hostMuted = !on; syncAudio(); };
  window.addEventListener('resize', resize);
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    if (!hidden && !hostPaused) { update(dt); draw(); }
    requestAnimationFrame(frame);
  }

  if (/[?&]debug\b/.test(location.search)) {
    window.__oj = { s: () => ({ state, score, player, current, planets, save, zoneIdx, made, ui, scale, continued, audio: actx && actx.state, sounds: Object.keys(buffers), musicOn, slow }),
      dare: () => ({ dare, dareWon, dareRun, pays: darePays() }), land: (n) => { score = n; player.from = current; land(planets[planets.indexOf(current) + 1]); },
      tap: () => onTap(-1000, -1000), at: (r) => onTap((r.x + r.w / 2) * scale, (r.y + r.h / 2) * scale), step: (dt) => update(dt), draw, aimed,
      set: (o) => Object.assign(save, o), mission, takeGift, today, retry, score: (n) => { score = n; made = Math.max(made, n); }, show: (s) => { state = s; }, cont: continueRun };
  }

  // Capture mode (dev only): an auto-player records frames and the list of sounds for the promo videos.
  if (CAPTURE) {
    const frames = +QS.get('frames') || 540, fps = 30, from = +QS.get('from') || 0, log = [];
    save = Object.assign(save, { tut: true, look: QS.get('look') || 'rookie' });
    resize(); reset(); startRun();
    let f = 0;
    play = (name, rate, vol) => { log.push([f / fps, name, rate || 1, vol === undefined ? 0.6 : vol]); };
    if (from) { score = from; zoneIdx = zoneOf(from); made = from; planets.length = 1; topY = 0; treats = []; for (let i = 0; i < 6; i++) addPlanetAbove(); }
    (async () => {
      for (f = 0; f < frames; f++) {
        if (state === 'play' && player.attached && current.stood > 0.25 && aimed(0.6)) jump();
        update(1 / fps); draw();
        const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
        await fetch('/frame/' + String(f).padStart(4, '0'), { method: 'POST', body: blob });
      }
      await fetch('/done', { method: 'POST', body: JSON.stringify(log) });
    })();
    return;
  }

  // ---------- start: host first, then save, then sounds, then the game ----------
  Platform.init()
    .then(() => Platform.load())
    .then((d) => {
      if (d && typeof d === 'object') save = Object.assign(save, d);
      if (!save.m || !Array.isArray(save.m.list) || save.m.list.length !== 3) newSet(0);
      if (!Array.isArray(save.owned) || !save.owned.length) save.owned = ['rookie'];
      if (!Array.isArray(save.dares)) save.dares = [];
      pickLanguage();
      if (Platform.shareAvailable && Platform.challenge) dare = Platform.challenge();
      initAudio(); syncAudio();
      let n = 0; Platform.progress(10);
      return Promise.all(SFX.map((s) => loadSound(s).then(() => Platform.progress(10 + Math.round(++n / SFX.length * 90)))));
    })
    .then(() => {
      resize(); reset(); state = giftDue() ? 'gift' : 'menu'; last = performance.now();
      update(0); draw();
      requestAnimationFrame((t) => { frame(t); Platform.loadingStop(); });
      loadSound('music').then(syncAudio);   // the music is long: it joins when ready
    });
})();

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
  const LIVES = 3;            // a fall costs one, the monster takes them all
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
    // Winter event only: earned by playing, never sold.
    { id: 'santa', cost: 0, key: 'gifts', goal: 12, hat: 'santa', fur: '#ffb35c', face: '#fff1dc', suit: '#e63946', trim: '#ffffff' },
    { id: 'party', cost: 0, key: 'hops', goal: 200, hat: 'party', fur: '#cfc8ea', face: '#ffffff', suit: '#2f3aa8', trim: '#ffd24a' },
  ];

  // ---------- languages: every text of the game (English when a language is missing) ----------
  // Goals and gifts are always above 1, so most languages need only the plural. Russian has three forms.
  const ru = (n, one, few, many) => n + ' ' + (n % 100 > 10 && n % 100 < 15 ? many : n % 10 === 1 ? one : n % 10 > 1 && n % 10 < 5 ? few : many);
  const ruFish = (n) => ru(n, 'РЫБКА', 'РЫБКИ', 'РЫБОК');
  const TEXT = {
    en: {
      zones: ['MILKY WAY', 'COOKIE BELT', 'YARN NEBULA', 'CHEESE MOONS', 'FISHBOWL SEA', 'DONUT GALAXY'],
      looks: { rookie: 'ROOKIE', mint: 'MINT', night: 'NIGHT', coco: 'COCO', royal: 'ROYAL', gold: 'GOLD', santa: 'SANTA', party: 'NEW YEAR' },
      kinds: { cookie: 'COOKIES', yarn: 'YARN BALLS', cheese: 'CHEESE MOONS', bowl: 'FISHBOWLS', donut: 'DONUTS' },
      runs: (n) => 'PLAY ' + n + ' RUNS', fish: (n) => 'CATCH ' + n + ' FISH IN ONE RUN', score: (n) => 'SCORE ' + n + ' IN ONE RUN',
      land: (n, k) => 'LAND ON ' + n + ' ' + T.kinds[k], leap: (n) => 'DO ' + n + ' SUPER LEAPS', row: (n) => n + ' SUPER LEAPS IN A ROW',
      missionDone: 'MISSION DONE', allDone: 'ALL 3 DONE', done: 'DONE', superLeap: 'SUPER LEAP', tap: 'TAP',
      gift: 'DAILY GIFT', giftSub: 'COME BACK EVERY DAY FOR MORE FISH', day: (n) => 'DAY ' + n, take: (n) => 'TAKE ' + n + ' FISH',
      adFish: (n) => 'WATCH AD: ' + n + ' FISH', adBonus: (n) => 'WATCH AD: +' + n + ' FISH', adGo: 'WATCH AD: CONTINUE',
      play: 'PLAY', suits: 'SUITS', on: 'ON', wear: 'WEAR', best: (n) => 'BEST ' + n, next: (z, n) => 'NEXT: ' + z + ' AT ' + n,
      newBest: 'NEW BEST!', lost: 'LOST IN SPACE', again: 'PLAY AGAIN', challenge: 'CHALLENGE',
      copied: 'LINK COPIED: PASTE IT TO A FRIEND', dare: (n) => 'A FRIEND SCORED ' + n + '. BEAT IT!', dareWon: (n) => 'YOU BEAT ' + n + '!', dareDone: 'CHALLENGE WON', dareBack: 'CHALLENGE BACK', friendGift: 'GIFT FROM A FRIEND',
      bank: 'BANK', bagHint: 'BANK YOUR FISH OR LOSE HALF', lostFish: (n) => 'YOU LOST ' + n + ' FISH', adSave: (n) => 'AD: CONTINUE, SAVE ' + n + ' FISH', bagSaved: 'BAG SAVED',
      wake: 'SOMETHING IS FOLLOWING YOU...', wakeSub: 'KEEP JUMPING!', eaten: 'CHOMP!',
      event: 'WINTER PARTY UNTIL JANUARY 6 (UTC)', gifts: (n) => 'CATCH ' + n + ' GIFTS', hops: (n) => 'LAND ON ' + n + ' PLANETS', newSuit: (s) => 'NEW SUIT: ' + s,
      share: (n) => 'I scored ' + n + ' in Orbit Jump. Can you beat me?',
    },
    es: {
      zones: ['VÍA LÁCTEA', 'CINTURÓN DE GALLETAS', 'NEBULOSA DE LANA', 'LUNAS DE QUESO', 'MAR DE PECERAS', 'GALAXIA DONUT'],
      looks: { rookie: 'NOVATO', mint: 'MENTA', night: 'NOCHE', coco: 'COCO', royal: 'REAL', gold: 'ORO', santa: 'SANTA', party: 'AÑO NUEVO' },
      kinds: { cookie: 'GALLETAS', yarn: 'OVILLOS', cheese: 'LUNAS DE QUESO', bowl: 'PECERAS', donut: 'DONUTS' },
      runs: (n) => 'JUEGA ' + n + ' PARTIDAS', fish: (n) => 'ATRAPA ' + n + ' PECES EN UNA PARTIDA', score: (n) => 'HAZ ' + n + ' PUNTOS EN UNA PARTIDA',
      land: (n, k) => 'ATERRIZA EN ' + n + ' ' + T.kinds[k], leap: (n) => 'HAZ ' + n + ' SUPERSALTOS', row: (n) => n + ' SUPERSALTOS SEGUIDOS',
      missionDone: 'MISIÓN CUMPLIDA', allDone: '¡LAS 3 LISTAS!', done: 'HECHO', superLeap: 'SUPERSALTO', tap: '¡TOCA!',
      gift: 'REGALO DIARIO', giftSub: 'VUELVE CADA DÍA POR MÁS PECES', day: (n) => 'DÍA ' + n, take: (n) => 'RECOGER ' + n + ' PECES',
      adFish: (n) => 'VER ANUNCIO: ' + n + ' PECES', adBonus: (n) => 'VER ANUNCIO: +' + n + ' PECES', adGo: 'VER ANUNCIO: SEGUIR',
      play: 'JUGAR', suits: 'TRAJES', on: 'PUESTO', wear: 'USAR', best: (n) => 'RÉCORD ' + n, next: (z, n) => 'SIGUIENTE: ' + z + ' A LOS ' + n,
      newBest: '¡NUEVO RÉCORD!', lost: 'PERDIDO EN EL ESPACIO', again: 'JUGAR OTRA VEZ', challenge: 'RETAR',
      copied: 'ENLACE COPIADO: PÉGALO A UN AMIGO', dare: (n) => 'UN AMIGO HIZO ' + n + '. ¡SUPÉRALO!', dareWon: (n) => '¡SUPERASTE LOS ' + n + '!', dareDone: '¡RETO SUPERADO!', dareBack: 'DEVOLVER EL RETO', friendGift: 'REGALO DE UN AMIGO',
      bank: 'GUARDAR', bagHint: 'GUARDA TUS PECES O PERDERÁS LA MITAD', lostFish: (n) => 'PERDISTE ' + n + (n > 1 ? ' PECES' : ' PEZ'), adSave: (n) => 'ANUNCIO: SEGUIR Y SALVAR ' + n, bagSaved: '¡BOLSA SALVADA!',
      wake: 'ALGO TE SIGUE...', wakeSub: '¡NO DEJES DE SALTAR!', eaten: '¡ÑAM!',
      event: 'FIESTA NAVIDEÑA HASTA EL 6 DE ENERO (UTC)', gifts: (n) => 'ATRAPA ' + n + ' REGALOS', hops: (n) => 'ATERRIZA EN ' + n + ' PLANETAS', newSuit: (s) => 'TRAJE NUEVO: ' + s,
      share: (n) => 'Mi puntuación en Orbit Jump: ' + n + '. ¿Me superas?',
    },
    pt: {
      zones: ['VIA LÁCTEA', 'CINTURÃO DE COOKIES', 'NEBULOSA DE LÃ', 'LUAS DE QUEIJO', 'MAR DE AQUÁRIOS', 'GALÁXIA DONUT'],
      looks: { rookie: 'NOVATO', mint: 'MENTA', night: 'NOITE', coco: 'COCO', royal: 'REAL', gold: 'OURO', santa: 'NOEL', party: 'ANO NOVO' },
      kinds: { cookie: 'COOKIES', yarn: 'NOVELOS', cheese: 'LUAS DE QUEIJO', bowl: 'AQUÁRIOS', donut: 'DONUTS' },
      runs: (n) => 'JOGUE ' + n + ' PARTIDAS', fish: (n) => 'PEGUE ' + n + ' PEIXES NUMA PARTIDA', score: (n) => 'FAÇA ' + n + ' PONTOS NUMA PARTIDA',
      land: (n, k) => 'POUSE EM ' + n + ' ' + T.kinds[k], leap: (n) => 'FAÇA ' + n + ' SUPERSALTOS', row: (n) => n + ' SUPERSALTOS SEGUIDOS',
      missionDone: 'MISSÃO CUMPRIDA', allDone: 'AS 3 COMPLETAS', done: 'FEITO', superLeap: 'SUPERSALTO', tap: 'TOQUE!',
      gift: 'PRESENTE DIÁRIO', giftSub: 'VOLTE TODO DIA PARA GANHAR MAIS PEIXES', day: (n) => 'DIA ' + n, take: (n) => 'PEGAR ' + n + ' PEIXES',
      adFish: (n) => 'VER ANÚNCIO: ' + n + ' PEIXES', adBonus: (n) => 'VER ANÚNCIO: +' + n + ' PEIXES', adGo: 'VER ANÚNCIO: CONTINUAR',
      play: 'JOGAR', suits: 'TRAJES', on: 'EM USO', wear: 'USAR', best: (n) => 'RECORDE ' + n, next: (z, n) => 'PRÓXIMA: ' + z + ' COM ' + n,
      newBest: 'NOVO RECORDE!', lost: 'PERDIDO NO ESPAÇO', again: 'JOGAR DE NOVO', challenge: 'DESAFIAR',
      copied: 'LINK COPIADO: COLE PARA UM AMIGO', dare: (n) => 'UM AMIGO FEZ ' + n + '. SUPERE!', dareWon: (n) => 'VOCÊ PASSOU DE ' + n + '!', dareDone: 'DESAFIO VENCIDO', dareBack: 'DESAFIAR DE VOLTA', friendGift: 'PRESENTE DE UM AMIGO',
      bank: 'GUARDAR', bagHint: 'GUARDE SEUS PEIXES OU PERCA METADE', lostFish: (n) => 'VOCÊ PERDEU ' + n + (n > 1 ? ' PEIXES' : ' PEIXE'), adSave: (n) => 'ANÚNCIO: SEGUIR E SALVAR ' + n, bagSaved: 'SACOLA SALVA!',
      wake: 'TEM ALGO ATRÁS DE VOCÊ...', wakeSub: 'NÃO PARE DE PULAR!', eaten: 'NHAC!',
      event: 'FESTA DE FIM DE ANO ATÉ 6 DE JANEIRO (UTC)', gifts: (n) => 'PEGUE ' + n + ' PRESENTES', hops: (n) => 'POUSE EM ' + n + ' PLANETAS', newSuit: (s) => 'TRAJE NOVO: ' + s,
      share: (n) => 'Fiz ' + n + ' no Orbit Jump. Consegue me vencer?',
    },
    ru: {
      zones: ['МЛЕЧНЫЙ ПУТЬ', 'ПОЯС ПЕЧЕНЕК', 'ТУМАННОСТЬ КЛУБКОВ', 'СЫРНЫЕ ЛУНЫ', 'МОРЕ АКВАРИУМОВ', 'ГАЛАКТИКА ПОНЧИКОВ'],
      looks: { rookie: 'НОВИЧОК', mint: 'МЯТА', night: 'НОЧЬ', coco: 'КАКАО', royal: 'КОРОЛЬ', gold: 'ЗОЛОТО', santa: 'САНТА', party: 'НОВЫЙ ГОД' },
      kinds: { cookie: ['ПЕЧЕНЬКУ', 'ПЕЧЕНЬКИ', 'ПЕЧЕНЕК'], yarn: ['КЛУБОК', 'КЛУБКА', 'КЛУБКОВ'], cheese: ['СЫРНУЮ ЛУНУ', 'СЫРНЫЕ ЛУНЫ', 'СЫРНЫХ ЛУН'], bowl: ['АКВАРИУМ', 'АКВАРИУМА', 'АКВАРИУМОВ'], donut: ['ПОНЧИК', 'ПОНЧИКА', 'ПОНЧИКОВ'] },
      runs: (n) => 'СЫГРАЙ ' + ru(n, 'РАЗ', 'РАЗА', 'РАЗ'), fish: (n) => 'ПОЙМАЙ ' + ru(n, 'РЫБКУ', 'РЫБКИ', 'РЫБОК') + ' ЗА ЗАБЕГ', score: (n) => 'НАБЕРИ ' + ru(n, 'ОЧКО', 'ОЧКА', 'ОЧКОВ') + ' ЗА ЗАБЕГ',
      land: (n, k) => 'СЯДЬ НА ' + ru(n, ...T.kinds[k]), leap: (n) => 'СДЕЛАЙ ' + ru(n, 'СУПЕРПРЫЖОК', 'СУПЕРПРЫЖКА', 'СУПЕРПРЫЖКОВ'), row: (n) => ru(n, 'СУПЕРПРЫЖОК', 'СУПЕРПРЫЖКА', 'СУПЕРПРЫЖКОВ') + ' ПОДРЯД',
      missionDone: 'МИССИЯ ВЫПОЛНЕНА', allDone: 'ВСЕ 3 ГОТОВЫ', done: 'ГОТОВО', superLeap: 'СУПЕРПРЫЖОК', tap: 'ЖМИ!',
      gift: 'ПОДАРОК ДНЯ', giftSub: 'ЗАХОДИ КАЖДЫЙ ДЕНЬ: РЫБОК БУДЕТ БОЛЬШЕ', day: (n) => 'ДЕНЬ ' + n, take: (n) => 'ЗАБРАТЬ ' + ruFish(n),
      adFish: (n) => 'ЗА РЕКЛАМУ: ' + ruFish(n), adBonus: (n) => 'ЗА РЕКЛАМУ: +' + ruFish(n), adGo: 'РЕКЛАМА: ПРОДОЛЖИТЬ',
      play: 'ИГРАТЬ', suits: 'КОСТЮМЫ', on: 'ВЫБРАН', wear: 'НАДЕТЬ', best: (n) => 'РЕКОРД ' + n, next: (z, n) => 'ДАЛЬШЕ: ' + z + ' — ' + n,
      newBest: 'НОВЫЙ РЕКОРД!', lost: 'ПОТЕРЯЛСЯ В КОСМОСЕ', again: 'ЕЩЁ РАЗ', challenge: 'ВЫЗОВ',
      copied: 'ССЫЛКА СКОПИРОВАНА: ОТПРАВЬ ДРУГУ', dare: (n) => 'ДРУГ НАБРАЛ ' + n + '. ПОБЕЙ!', dareWon: (n) => 'СЧЁТ ' + n + ' ПОБИТ!', dareDone: 'ВЫЗОВ ВЫПОЛНЕН', dareBack: 'ВЫЗОВ В ОТВЕТ', friendGift: 'ПОДАРОК ОТ ДРУГА',
      bank: 'СПРЯТАТЬ', bagHint: 'СПРЯЧЬ РЫБОК, ИЛИ ПОТЕРЯЕШЬ ПОЛОВИНУ', lostFish: (n) => 'МИНУС ' + ruFish(n), adSave: (n) => 'РЕКЛАМА: ДАЛЬШЕ И СПАСТИ ' + n, bagSaved: 'УЛОВ СПАСЁН',
      wake: 'ЗА ТОБОЙ КТО-ТО КРАДЁТСЯ...', wakeSub: 'НЕ СТОЙ НА МЕСТЕ!', eaten: 'ХРУМ!',
      event: 'ЗИМНИЙ ПРАЗДНИК ПО 6 ЯНВАРЯ (UTC)', gifts: (n) => 'ПОЙМАЙ ' + ru(n, 'ПОДАРОК', 'ПОДАРКА', 'ПОДАРКОВ'), hops: (n) => 'СЯДЬ НА ' + ru(n, 'ПЛАНЕТУ', 'ПЛАНЕТЫ', 'ПЛАНЕТ'), newSuit: (s) => 'НОВЫЙ КОСТЮМ: ' + s,
      share: (n) => 'Мой счёт в Orbit Jump: ' + n + '. Побьёшь?',
    },
    fr: {
      zones: ['VOIE LACTÉE', 'CEINTURE DE COOKIES', 'NÉBULEUSE DE LAINE', 'LUNES DE FROMAGE', 'MER DES BOCAUX', 'GALAXIE DONUT'],
      looks: { rookie: 'RECRUE', mint: 'MENTHE', night: 'NUIT', coco: 'COCO', royal: 'ROYAL', gold: 'OR', santa: 'NOËL', party: 'NOUVEL AN' },
      kinds: { cookie: 'COOKIES', yarn: 'PELOTES', cheese: 'LUNES DE FROMAGE', bowl: 'BOCAUX', donut: 'DONUTS' },
      runs: (n) => 'JOUE ' + n + ' PARTIES', fish: (n) => 'PÊCHE ' + n + ' POISSONS EN UNE PARTIE', score: (n) => 'FAIS ' + n + ' POINTS EN UNE PARTIE',
      land: (n, k) => 'ATTERRIS SUR ' + n + ' ' + T.kinds[k], leap: (n) => 'FAIS ' + n + ' SUPER SAUTS', row: (n) => n + ' SUPER SAUTS D’AFFILÉE',
      missionDone: 'MISSION RÉUSSIE', allDone: 'LES 3 RÉUSSIES', done: 'FAIT', superLeap: 'SUPER SAUT', tap: 'TAPE !',
      gift: 'CADEAU DU JOUR', giftSub: 'REVIENS CHAQUE JOUR POUR PLUS DE POISSONS', day: (n) => 'JOUR ' + n, take: (n) => 'PRENDRE ' + n + ' POISSONS',
      adFish: (n) => 'VOIR UNE PUB : ' + n + ' POISSONS', adBonus: (n) => 'VOIR UNE PUB : +' + n + ' POISSONS', adGo: 'VOIR UNE PUB : CONTINUER',
      play: 'JOUER', suits: 'TENUES', on: 'PORTÉE', wear: 'METTRE', best: (n) => 'RECORD ' + n, next: (z, n) => 'ENSUITE : ' + z + ' À ' + n,
      newBest: 'NOUVEAU RECORD !', lost: 'PERDU DANS L’ESPACE', again: 'REJOUER', challenge: 'DÉFIER',
      copied: 'LIEN COPIÉ : COLLE-LE À UN AMI', dare: (n) => 'UN AMI A FAIT ' + n + '. FAIS MIEUX !', dareWon: (n) => 'TU AS BATTU ' + n + ' !', dareDone: 'DÉFI RELEVÉ !', dareBack: 'DÉFIER EN RETOUR', friendGift: 'CADEAU D’UN AMI',
      bank: 'À L’ABRI', bagHint: 'METS TES POISSONS À L’ABRI OU PERDS LA MOITIÉ', lostFish: (n) => 'TU AS PERDU ' + n + (n > 1 ? ' POISSONS' : ' POISSON'), adSave: (n) => 'PUB : CONTINUER, EN SAUVER ' + n, bagSaved: 'SAC SAUVÉ !',
      wake: 'QUELQUE CHOSE TE SUIT...', wakeSub: 'NE T’ARRÊTE PAS !', eaten: 'CROC !',
      event: 'FÊTE D’HIVER JUSQU’AU 6 JANVIER (UTC)', gifts: (n) => 'ATTRAPE ' + n + ' CADEAUX', hops: (n) => 'ATTERRIS SUR ' + n + ' PLANÈTES', newSuit: (s) => 'NOUVELLE TENUE : ' + s,
      share: (n) => 'J’ai fait ' + n + ' à Orbit Jump. Tu peux me battre ?',
    },
    id: {
      zones: ['BIMA SAKTI', 'SABUK KUKIS', 'NEBULA BENANG', 'BULAN KEJU', 'LAUT AKUARIUM', 'GALAKSI DONAT'],
      looks: { rookie: 'PEMULA', mint: 'MINT', night: 'MALAM', coco: 'COKELAT', royal: 'RAJA', gold: 'EMAS', santa: 'SANTA', party: 'TAHUN BARU' },
      kinds: { cookie: 'KUKIS', yarn: 'BOLA BENANG', cheese: 'BULAN KEJU', bowl: 'AKUARIUM', donut: 'DONAT' },
      runs: (n) => 'MAIN ' + n + ' KALI', fish: (n) => 'TANGKAP ' + n + ' IKAN SEKALI MAIN', score: (n) => 'RAIH SKOR ' + n + ' SEKALI MAIN',
      land: (n, k) => 'MENDARAT DI ' + n + ' ' + T.kinds[k], leap: (n) => 'LAKUKAN ' + n + ' LOMPATAN SUPER', row: (n) => n + ' LOMPATAN SUPER BERUNTUN',
      missionDone: 'MISI SELESAI', allDone: '3 MISI SELESAI', done: 'SELESAI', superLeap: 'LOMPATAN SUPER', tap: 'KETUK!',
      gift: 'HADIAH HARIAN', giftSub: 'KEMBALI TIAP HARI, IKANNYA MAKIN BANYAK', day: (n) => 'HARI ' + n, take: (n) => 'AMBIL ' + n + ' IKAN',
      adFish: (n) => 'TONTON IKLAN: ' + n + ' IKAN', adBonus: (n) => 'TONTON IKLAN: +' + n + ' IKAN', adGo: 'TONTON IKLAN: LANJUT',
      play: 'MAIN', suits: 'KOSTUM', on: 'DIPAKAI', wear: 'PAKAI', best: (n) => 'REKOR ' + n, next: (z, n) => 'BERIKUTNYA: ' + z + ' DI ' + n,
      newBest: 'REKOR BARU!', lost: 'HILANG DI ANGKASA', again: 'MAIN LAGI', challenge: 'TANTANG',
      copied: 'LINK DISALIN: TEMPEL KE TEMAN', dare: (n) => 'TEMANMU DAPAT ' + n + '. KALAHKAN!', dareWon: (n) => 'SKOR ' + n + ' TERLEWATI!', dareDone: 'TANTANGAN MENANG', dareBack: 'TANTANG BALIK', friendGift: 'HADIAH DARI TEMAN',
      bank: 'SIMPAN', bagHint: 'SIMPAN IKANMU ATAU HILANG SEPARUH', lostFish: (n) => 'KAMU KEHILANGAN ' + n + ' IKAN', adSave: (n) => 'IKLAN: LANJUT, SELAMATKAN ' + n, bagSaved: 'TAS SELAMAT',
      wake: 'ADA YANG MENGIKUTIMU...', wakeSub: 'TERUS LOMPAT!', eaten: 'HAP!',
      event: 'PESTA MUSIM DINGIN SAMPAI 6 JANUARI (UTC)', gifts: (n) => 'TANGKAP ' + n + ' KADO', hops: (n) => 'MENDARAT DI ' + n + ' PLANET', newSuit: (s) => 'KOSTUM BARU: ' + s,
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
    const cw = FIXED_W || Math.max(1, window.innerWidth), ch = FIXED_H || Math.max(1, window.innerHeight);   // 0 when the host starts us hidden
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
  let save = { best: 0, fish: 0, muted: false, look: 'rookie', owned: ['rookie'], zone: 0, runs: 0, tut: false, day: 0, streak: 0, m: null, dares: [], dareDay: 0, banks: 0, wakes: 0, ev: null, invited: false, sentDay: 0 };
  let canSave = true;   // false when the save could not be read: never overwrite a progress we did not see
  function persist() { if (canSave) Platform.save(save); }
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
  // Sending a challenge pays once a day; a new player who comes through one starts with a gift.
  const SEND_PAY = 10, WELCOME_PAY = 15;
  function sendPays() { return utcDay() > (save.sentDay || 0); }
  function sendDare(n) {
    Promise.resolve(Platform.share(T.share(n), n)).then((ok) => { if (ok !== false) paySend(); });   // hosts that cannot tell count as sent
  }
  function paySend() {
    if (sendPays()) { save.sentDay = utcDay(); save.fish += SEND_PAY; toasts.push({ a: T.challenge, b: SEND_PAY, t: 0 }); play('buy'); persist(); }
  }
  Platform.onCopied = () => toasts.push({ a: T.copied, b: 0, t: 0 });
  function welcome() {
    if (!dare || save.invited || save.runs) return;
    save.invited = true; save.fish += WELCOME_PAY; toasts.push({ a: T.friendGift, b: WELCOME_PAY, t: -0.6 }); persist();
  }

  // ---------- the bag: fish of this run, at risk until they are banked ----------
  const MULT = [[18, 2.5], [8, 1.5], [0, 1]];   // jumps since the bag was last banked
  let bag = 0, bagHops = 0, lostFish = 0, bagPop = 0;
  function mult() { return MULT.find((m) => bagHops >= m[0])[1]; }
  function worth() { return Math.floor(bag * mult()); }
  function bank() {
    const n = worth(); if (state !== 'play' || !player.attached || !n) return;
    save.fish += n; save.banks++; bag = 0; bagHops = 0; persist();
    if (awake) near = Math.min(Math.max(near, 0.88), near + 0.1);   // the clink is heard
    popups.push({ x: player.x, y: player.y - 60, text: '+' + n, t: 0, gold: true }); burst(player.x, player.y, '#ffd24a', 14, 380); play('buy', 1.1, 0.6); Platform.haptic('coin');
  }

  // ---------- the pursuer: comes closer while the cat waits, falls back with each jump ----------
  const WAKE_HOPS = 5, HUNT = 0.31, REST = 0.7;   // HUNT: how much closer for one full turn of the planet
  let near = 0, nearShown = 0, awake = false, risen = 0, hops = 0, wake = 0, deadBy = '', beatT = 0, pulse = 0, biteTop = 0, bitten = false;
  function wakeUp() {
    awake = true; near = 0; roar(0.5);
    if (save.wakes < 3) { save.wakes++; wake = 2.6; }
  }
  function hunt(dt, real) {
    if (awake && state === 'play' && player.attached && current.stood > REST) near += dt * Math.abs(current.speed) / TAU * HUNT * (1 + Math.min(score, 80) * 0.012);
    nearShown += (Math.min(near, 1) - nearShown) * Math.min(1, real * 6); risen += ((awake ? 1 : 0) - risen) * Math.min(1, real * 2.5);
    pulse = Math.max(0, pulse - real * 4); beatT -= real;
    if (musicGain) musicGain.gain.value = 0.55 * (1 - nearShown * 0.6);
    if (state === 'play' && near > 0.3 && beatT <= 0) { heartbeat(near); pulse = 1; beatT = 1.1 - Math.min(near, 1) * 0.72; if (near > 0.65) Platform.haptic('land'); }
    if (state === 'play' && near >= 1) { deadBy = 'bite'; lives = 0; biteTop = monsterTop(); player.vx = player.vy = 0; die(); }
  }

  // ---------- winter event: 15 December to 6 January, UTC, every year ----------
  function season(d) {
    const m = d.getUTCMonth(), n = d.getUTCDate();
    return { on: m === 11 ? n >= 15 : m === 0 && n <= 6, fire: m === 11 ? n === 31 : m === 0 && n <= 2, year: d.getUTCFullYear() - (m === 0 ? 1 : 0) };
  }
  let fest = season(new Date());
  function checkSeason() {
    fest = season(new Date());
    const e = save.ev; if (fest.on && !(e && e.y === fest.year && e.gifts >= 0 && e.hops >= 0)) save.ev = { y: fest.year, gifts: 0, hops: 0 };
  }
  function festive(key) {
    if (!fest.on) return;
    const n = ++save.ev[key], l = LOOKS.find((k) => k.key === key);
    if (n < l.goal || save.owned.includes(l.id)) return;
    save.owned.push(l.id); toasts.push({ a: T.newSuit(T.looks[l.id]), b: 0, t: 0 }); play('zone', 1.2, 0.6); Platform.happytime(); persist();
    ['#e63946', '#ffffff', '#ffd24a'].forEach((c) => burst(player.x, player.y, c, 18, 600));
  }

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

  // Sounds of the pursuer, made on the spot.
  function tone(type, from, to, dur, vol, wait) {
    if (!actx || save.muted || hostMuted || actx.state !== 'running') return;
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + (wait || 0);
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function heartbeat(k) { const v = 0.25 + k * 0.55; tone('triangle', 120, 46, 0.16, v); tone('triangle', 100, 40, 0.2, v * 0.75, 0.17 - k * 0.04); }
  function roar(v) { tone('sawtooth', 130, 48, 0.9, v * 0.35); tone('sawtooth', 97, 41, 1.1, v * 0.35, 0.05); tone('triangle', 70, 38, 1.2, v, 0); }
  function chomp() { tone('square', 210, 60, 0.09, 0.4); tone('triangle', 150, 40, 0.25, 0.9); tone('square', 170, 70, 0.07, 0.2, 0.38); tone('square', 160, 65, 0.07, 0.18, 0.62); }

  // ---------- sky ----------
  const stars = [];
  for (let i = 0; i < 110; i++) stars.push({ x: Math.random(), y: Math.random(), z: 0.2 + Math.random() * 0.8, big: Math.random() < 0.12 });
  const clouds = [];
  for (let i = 0; i < 7; i++) clouds.push({ x: Math.random(), y: i / 7, r: 130 + Math.random() * 190, z: 0.25 + Math.random() * 0.2 });

  // ---------- game state ----------
  let state = 'loading';       // loading | menu | looks | play | dying | over
  let planets = [], treats = [], particles = [], trail = [], popups = [];
  let player, current, camY = 0, score = 0, flightT, shake, deadT, continued, topY, made, clock = 0;
  let zoneIdx = 0, zoneBlend = 1, banner = 0, newBest = false, newZone = false, squash = 0, combo = 0, slow = 1, lives = LIVES, lifePop = 0, back = null, caught = 0, bonusUsed = false, brief = 0;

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
    if (prev && Math.random() < 0.6) treats.push({ x: (prev.x + p.x) / 2 + rand(-50, 50), y: (prev.y + p.y) / 2, t: rand(0, 6), taken: false, gift: fest.on && Math.random() < 0.3 });
    topY = y;
  }

  function reset() {
    checkSeason(); planets = []; treats = []; particles = []; trail = []; popups = [];
    bag = bagHops = lostFish = bagPop = hops = near = nearShown = risen = wake = pulse = 0; awake = bitten = false; deadBy = '';
    lives = LIVES; lifePop = 0; back = null;
    score = 0; flightT = 0; shake = 0; deadT = 0; continued = false; made = 1; combo = 0; caught = 0; bonusUsed = false; brief = 0; dareRun = false; cheer = 0;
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

  // A fall with a life left: a bubble brings the cat back to its last planet, and the monster comes closer.
  function fall() {
    if (lives < 2) { lives = 0; die(); return; }
    lives--; lifePop = 1; combo = 0; bagHops = 0; shake = 12; play('lose', 1.35, 0.4); Platform.haptic('die');
    if (awake) near = Math.max(near, Math.min(0.8, near + 0.2));
    current.gone = false; current.stood = 0; current.r = current.r0;
    if (planets.indexOf(current) < 0) planets.unshift(current);
    const edge = viewW - 40; back = { x: Math.max(40, Math.min(edge, player.x)), y: Math.max(camY + 40, Math.min(camY + viewH - 40, player.y)), t: 0 };
    player.x = back.x; player.y = back.y; player.vx = player.vy = 0; trail = [];
  }
  function floatBack(dt) {
    back.t += dt / 0.75; const k = Math.min(1, back.t), e = k * k * (3 - 2 * k), top = current.y - current.r - PLAYER_R;
    player.x = back.x + (current.x - back.x) * e; player.y = back.y + (top - back.y) * e - Math.sin(k * Math.PI) * 60;
    if (k < 1) return;
    back = null; player.attached = true; player.rel = -Math.PI / 2 - current.angle; placeOnPlanet(); squash = 1;
    burst(player.x, player.y, '#bfeaff', 14, 320); play('land', 1.1, 0.4);
  }
  function lifeUp() { if (lives >= LIVES) return; lives++; lifePop = 1; popups.push({ x: player.x, y: player.y - 110, text: '+1', heart: true, t: 0, gold: true }); play('buy', 1.25, 0.5); }

  function die() {
    state = 'dying'; deadT = 0; shake = 16;
    if (deadBy !== 'bite') play('lose', 1, 0.6);
    Platform.haptic('die'); Platform.gameplayStop();
    newBest = score > save.best; if (newBest) save.best = score;
    const n = worth(); lostFish = Math.floor(n / 2); save.fish += n - lostFish; bag = 0; bagHops = 0;
    for (let i = 0; i < Math.min(lostFish, 12); i++) particles.push({ x: player.x, y: player.y, vx: rand(-420, 420), vy: rand(-620, -120), life: rand(0.9, 1.5), max: 0.8, fish: true, r: rand(-3, 3) });
    if (!continued) mission('runs', 1);
    save.runs++; persist();
  }

  function startRun() {
    if (!save.m || save.m.list.every((q) => q.done)) newSet(save.m ? save.m.n + 1 : 0);
    reset(); brief = save.tut ? 3.6 : 0; state = 'play'; Platform.gameplayStart();
  }

  function continueRun() {
    // Back on the last planet, made safe again.
    continued = true; lives = 2; lifePop = 1; back = null; combo = 0; near = 0; deadBy = ''; bitten = false; bagHops = 0;
    if (lostFish) { save.fish += lostFish; toasts.push({ a: T.bagSaved, b: lostFish, t: 0 }); lostFish = 0; persist(); }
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
      const x = mult(); bagHops++; if (mult() > x) bagPop = 1;
      near = Math.max(0, near - (steps > 1 ? 0.55 : 0.27)); festive('hops');
      if (++hops === WAKE_HOPS && save.tut && save.runs > 0) wakeUp();
    }
    burst(player.x, player.y, BURST[p.kind], 14, 320);
    if (dare && !dareWon && score > dare) winDare();
    play('land', 0.85 + Math.min(score, 60) * 0.008, 0.5); Platform.haptic('land');
    while (planets.length - idx < 6) addPlanetAbove();
    const z = zoneOf(score);
    if (z > zoneIdx) {
      zoneIdx = z; zoneBlend = 0; banner = 2.4; lifeUp(); play('zone', 1, 0.6); Platform.happytime();
      if (z > save.zone) { save.zone = z; newZone = true; persist(); }
    }
    if (!save.tut && score >= 3) { save.tut = true; persist(); }
  }

  // The help fades: strong for the first jumps ever, light until the player has scored 15 once.
  function helping() { return state === 'play' && player.attached && (!save.tut || (save.best < 15 && score < 12)); }

  function update(real) {
    clock += real;
    // The first jumps ever: time slows while the cat is lined up, so the player sees when to tap.
    const teach = helping() && aimed(0.75);
    slow += ((teach ? (save.tut ? 0.5 : 0.16) : 1) - slow) * Math.min(1, real * 12);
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
      } else if (back) floatBack(real);
      else {
        flightT += dt;
        player.x += player.vx * dt; player.y += player.vy * dt;
        trail.push({ x: player.x, y: player.y }); if (trail.length > 12) trail.shift();
        for (const c of treats) {
          if (!c.taken && Math.hypot(c.x - player.x, c.y - player.y) < 46) {
            c.taken = true; bag += c.gift ? 2 : 1; caught++; if (c.gift) { festive('gifts'); popups.push({ x: c.x, y: c.y, text: '+2', t: 0, gold: true }); } mission('fish', caught, true); play('fish', rand(0.95, 1.15), 0.4); Platform.haptic('coin'); burst(c.x, c.y, c.gift ? '#e63946' : '#ffb35c', 9, 260);
          }
        }
        for (const p of planets) {
          if (p === player.from || p.gone) continue;
          if (Math.hypot(p.x - player.x, p.y - player.y) < p.r + PLAYER_R) { land(p); break; }
        }
        const sx = player.x, sy = player.y - camY;
        if (!player.attached && (flightT > MAX_FLIGHT || sx < -60 || sx > viewW + 60 || sy > viewH + 60 || sy < -260)) fall();
      }
      while (planets.length > 2 && planets[0] !== current && planets[0] !== player.from && planets[0].y - camY > viewH + 400) planets.shift();
      treats = treats.filter((c) => !c.taken && c.y - camY < viewH + 200);
    }
    if (state === 'dying') {
      deadT += dt; player.x += player.vx * dt * 0.25; player.y += player.vy * dt * 0.25;
      if (deadBy === 'bite' && !bitten && deadT > 0.3) { bitten = true; shake = 22; chomp(); burst(player.x, player.y, '#ffffff', 16, 520); burst(player.x, player.y, '#f4ff7a', 12, 420); }
      if (deadT > (deadBy === 'bite' ? 1.5 : 0.9)) state = 'over';
    }

    hunt(dt, real);
    camY += (current.y - viewH * 0.68 - camY) * Math.min(1, dt * 4);
    shake = Math.max(0, shake - dt * 40); squash = Math.max(0, squash - dt * 5);
    zoneBlend = Math.min(1, zoneBlend + real * 0.8); cheer = Math.max(0, cheer - real); if (!cheer) { if (wake) wake = Math.max(0, wake - real); else banner = Math.max(0, banner - real); } bagPop = Math.max(0, bagPop - real * 2); lifePop = Math.max(0, lifePop - real * 1.6);
    if (state === 'menu' && fest.fire) fireworks(real); brief = Math.max(0, brief - real);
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
    if (!fest.on) return;
    ctx.fillStyle = '#ffffff';
    for (const f of flakes) {
      const H = viewH + 40, y = ((f.y * H + clock * (35 + f.z * 75) - camY * f.z * 0.35) % H + H) % H - 20, x = f.x * viewW + Math.sin(clock * (0.5 + f.z) + f.y * 30) * 26;
      ctx.globalAlpha = 0.35 + f.z * 0.5; ctx.beginPath(); ctx.arc(x, y, 2.5 + f.z * 4.5, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Winter: snow, a string of warm lights, fireworks around New Year.
  const flakes = []; for (let i = 0; i < 80; i++) flakes.push({ x: Math.random(), y: Math.random(), z: Math.random() });
  const BULBS = ['#ffd24a', '#ff8a3c', '#ff5d6c', '#ffe9b0'];
  function drawLights() {
    if (!fest.on) return;
    const n = Math.max(3, Math.round(viewW / 240)), span = viewW / n, sag = 26;
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 2); for (let i = 0; i < n; i++) ctx.quadraticCurveTo((i + 0.5) * span, 2 + sag * 2, (i + 1) * span, 2); ctx.stroke();
    for (let i = 0; i < n * 4; i++) {
      const u = (i % 4 + 0.5) / 4, x = (Math.floor(i / 4) + u) * span, y = 2 + sag * 4 * u * (1 - u) + 8, on = 0.6 + Math.sin(clock * 2.6 + i * 1.9) * 0.4;
      ctx.fillStyle = BULBS[i % 4]; ctx.globalAlpha = 0.3 * on; ctx.beginPath(); ctx.arc(x, y, 24, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1; ctx.beginPath(); ctx.ellipse(x, y, 7, 9.5, 0, 0, TAU); ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.75 * on; ctx.beginPath(); ctx.arc(x - 2, y - 2, 3, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  let rockets = [], rocketT = 0;
  function fireworks(dt) {
    if ((rocketT -= dt) < 0) { rocketT = rand(0.45, 1.1); rockets.push({ x: rand(0.08, 0.92), y: rand(0.08, 0.5), t: -0.5, r: rand(110, 210), n: Math.round(rand(12, 18)), c: ['#ffd24a', '#ff7fa3', '#8dffb0', '#7fd8ff', '#ffffff'][Math.floor(rand(0, 5))] }); }
    for (const r of rockets) r.t += dt;
    rockets = rockets.filter((r) => r.t < 1.2);
  }
  function drawFireworks() {
    ctx.lineCap = 'round';
    for (const r of rockets) {
      const x = r.x * viewW, y = r.y * viewH; ctx.strokeStyle = ctx.fillStyle = r.c;
      if (r.t < 0) { const yy = y - r.t * 2 * (viewH - y); ctx.globalAlpha = 0.8; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x, yy + 34); ctx.stroke(); continue; }
      const k = 1 - Math.pow(1 - r.t / 1.2, 3); ctx.globalAlpha = Math.max(0, 1 - r.t / 1.2); ctx.lineWidth = 6;
      for (let i = 0; i < r.n; i++) { const a = i / r.n * TAU, d = r.r * k, e = d * 0.72, fall = r.t * r.t * 40; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * e, y + Math.sin(a) * e + fall); ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d + fall); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
  }

  // The pursuer rises from the bottom of the screen: its eyes always show how far it is.
  function monsterTop() { const far = viewH - 128, close = viewH * 0.68 + 40; return far + (close - far) * Math.pow(nearShown, 1.4) + (1 - risen) * 260; }
  function drawMonster() {
    if (risen < 0.01) return;
    const cx = viewW / 2 + 20, s = 0.85;
    let top = monsterTop(), open = 0.1 + nearShown * 0.55 + pulse * nearShown * 0.12, x = cx + Math.max(-160, Math.min(160, player.x - cx)) * nearShown;
    if (deadBy === 'bite' && state !== 'play') {
      const goal = player.y - camY - 215 * s, up = Math.min(1, deadT / 0.24), down = Math.max(0, Math.min(1, (deadT - 0.95) / 0.5));
      top = biteTop + (goal - biteTop) * up * up; top += (viewH - 128 - top) * down * down; x += (player.x - x) * up * (1 - down);
      open = bitten ? Math.max(0, Math.sin((deadT - 0.3) * 13) * 0.12 * (1 - down)) : 0.5 + up * 0.5;
    }
    const dx = player.x - x, dy = player.y - camY - top - 80, d = Math.hypot(dx, dy) || 1;
    Art.monster(ctx, x, top + camY, s, clock, open, dx / d, dy / d, Math.max(0, Math.min(1, nearShown * 2 - 0.7)));
  }
  function drawDread() {
    const k = Math.min(1, nearShown * nearShown * (0.9 + pulse * 0.25)); if (k < 0.02 || state === 'over') return;
    const x = player.x, y = player.y - camY, g = ctx.createRadialGradient(x, y, viewH * (0.34 - k * 0.14), x, y, viewH * 0.85);
    g.addColorStop(0, 'rgba(20,4,30,0)'); g.addColorStop(1, 'rgba(20,4,30,' + (0.92 * k).toFixed(3) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, viewW, viewH);
  }
  function heart(x, y, r, on) {
    ctx.beginPath(); ctx.moveTo(x, y + r); ctx.bezierCurveTo(x - r * 2, y - r * 0.35, x - r * 0.85, y - r * 1.45, x, y - r * 0.45); ctx.bezierCurveTo(x + r * 0.85, y - r * 1.45, x + r * 2, y - r * 0.35, x, y + r); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke(); ctx.fillStyle = on ? '#ff5d6c' : '#5a4a8c'; ctx.fill();
  }
  function drawLives() { for (let i = 0; i < LIVES; i++) { const edge = lifePop && (i === lives || i === lives - 1); heart(50 + i * 54, 180, 19 * (1 + (edge ? lifePop * 0.45 : 0)), i < lives); } }
  // The bag and its button, bottom left.
  function drawBag() {
    const n = worth(), m = mult(), w = 226, h = 100, x = 20 + w / 2, y = viewH - 92, can = n > 0 && state === 'play';
    ctx.globalAlpha = can ? 1 : 0.55; const b = button('', x, y, w, h, can ? '#8dffb0' : '#b9addf', can ? '#4fd07a' : '#8f83bd'); ctx.globalAlpha = 1;
    if (can) ui.bank = { x: b.x - 12, y: b.y - 12, w: b.w + 24, h: b.h + 24 };
    text(T.bank, x, y - 22, 28, INK, 'center', 0, w - 40);
    font(38); const tw = ctx.measureText(String(n)).width; Art.fish(ctx, x - tw / 2 - 8, y + 18, 44, '#ff8a3c'); text(String(n), x - tw / 2 + 26, y + 19, 38, INK, 'left');
    if (m > 1 || bagPop) { const r = 30 * (1 + bagPop * 0.5); ctx.beginPath(); ctx.arc(20 + w, y - h / 2, r, 0, TAU); ctx.fillStyle = m > 2 ? '#ff5d8f' : m > 1.5 ? '#ff8a3c' : '#ffd24a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke(); text('x' + m, 20 + w, y - h / 2 + 1, m === 1.5 ? 23 : 30, INK); }
    if (!save.banks && n > 1 && near < 0.35 && state === 'play') {
      font(28); const s = Math.min(WIDE, ctx.measureText(T.bagHint).width + 48);
      roundRect(20, y - 134, s, 48, 24); ctx.fillStyle = 'rgba(28,19,64,0.85)'; ctx.fill(); text(T.bagHint, 44, y - 109, 28, '#8dffb0', 'left', 0, s - 48);
    }
  }

  function drawWorld() {
    ctx.save();
    ctx.translate(shake ? rand(-shake, shake) : 0, -camY + (shake ? rand(-shake, shake) : 0));
    for (const c of treats) if (!c.taken) { ctx.save(); ctx.translate(c.x, c.y + Math.sin(c.t * 2) * 7); ctx.rotate(Math.sin(c.t * 3) * 0.18); if (c.gift) Art.gift(ctx, 0, 0, 54); else Art.fish(ctx, 0, 0, 50, '#ff8a3c'); ctx.restore(); }
    const teaching = helping();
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
    drawMonster();
    if (player.attached && state === 'play') {
      const good = teaching && aimed(0.75);
      ctx.fillStyle = good ? '#8dffb0' : '#ffffff';
      for (let i = 0; i < 6; i++) { const d = 92 + i * 24 + (clock * 50) % 24; ctx.globalAlpha = (good ? 0.95 : 0.5) * (1 - i / 7); ctx.beginPath(); ctx.arc(player.x + Math.cos(player.dir) * d, player.y + Math.sin(player.dir) * d, 5.5 - i * 0.5, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < trail.length; i++) { ctx.globalAlpha = (i / trail.length) * 0.5; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(trail[i].x, trail[i].y, 15 * (i / trail.length), 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (state !== 'over' && !bitten) {
      const lk = look();
      if (player.attached) drawCat(current.x + Math.cos(player.dir) * (current.r + 3), current.y + Math.sin(player.dir) * (current.r + 3), player.dir + Math.PI / 2, 0.86, lk, 'stand', squash);
      else {
        const rot = (back ? Math.sin(clock * 9) * 0.3 : Math.atan2(player.vy, player.vx) + Math.PI / 2) + (state === 'dying' ? deadT * 9 : 0), sz = state === 'dying' ? Math.max(0.1, 0.86 * (1 - deadT * 0.8)) : 0.86;
        ctx.save(); ctx.translate(player.x, player.y); ctx.rotate(rot); ctx.translate(0, 40 * sz); ctx.scale(sz * 0.94, sz * 1.06); Art.cat(ctx, lk, state === 'dying' || back ? 'lost' : 'fly', clock, false); ctx.restore();
        if (back) { ctx.beginPath(); ctx.arc(player.x, player.y, 58 + Math.sin(clock * 12) * 3, 0, TAU); ctx.fillStyle = 'rgba(190,234,255,0.28)'; ctx.fill(); ctx.strokeStyle = '#d8f4ff'; ctx.lineWidth = 6; ctx.stroke(); ctx.beginPath(); ctx.arc(player.x - 22, player.y - 24, 9, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill(); }
      }
    }
    for (const q of particles) { ctx.globalAlpha = Math.max(0, Math.min(1, q.life / q.max)); if (q.fish) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r * q.life * 3); Art.fish(ctx, 0, 0, 44, '#ff8a3c'); ctx.restore(); continue; } ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (0.4 + q.life), 0, TAU); ctx.fill(); }
    for (const u of popups) { ctx.globalAlpha = Math.min(1, 2 - u.t * 2.2); const sz = u.gold ? 46 : 42; font(sz); const half = Math.max(150, ctx.measureText(u.text).width / 2 + 12), px = Math.max(half, Math.min(viewW - half, u.x)); text(u.text, px, u.y - u.t * 70, sz, u.gold ? '#ffd24a' : '#ffffff', 'center', 10); if (u.heart) heart(px + 62, u.y - u.t * 70, 20, true); }
    ctx.globalAlpha = 1;
    if (teaching && !save.tut && aimed(0.75)) { const s = 1 + Math.sin(clock * 14) * 0.12; Art.icon.hand(ctx, colX + COL_W - 130, camY + viewH * 0.82, 62 * s); text(T.tap, colX + COL_W - 130, camY + viewH * 0.82 - 90, 56, '#8dffb0', 'center', 12, 230); }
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
    if (state === 'menu' && fest.fire) drawFireworks();
    if (state !== 'play' && state !== 'dying' && state !== 'over') drawLights();
    if (state === 'looks') { drawLooks(cx, mid); return; }
    if (state === 'gift') { drawGift(cx, mid); return; }
    if (state !== 'menu') { drawWorld(); drawDread(); }
    if (!CAPTURE) { ui.mute = roundBtn(viewW - 62, 62, 36); Art.icon.sound(ctx, viewW - 62, 62, 23, !(save.muted || hostMuted)); }

    if (state === 'play' || state === 'dying') {
      text(String(score), cx, 96, 104, '#ffffff', 'center', 16);
      if (dare && (!dareWon || dareRun)) dareTag(cx - ctx.measureText(String(score)).width / 2 - 24, 124);
      fishCount(save.fish, 58, 62); drawBag(); drawLives();
      const z = ZONES[zoneIdx], n = ZONES[zoneIdx + 1];
      if (n) {
        const w = 260, k = Math.min(1, (score - z.at) / (n.at - z.at)), y = 172;
        roundRect(cx - w / 2, y - 10, w, 20, 10); ctx.fillStyle = INK; ctx.fill();
        if (k > 0) { roundRect(cx - w / 2 + 4, y - 6, Math.max(12, (w - 8) * k), 12, 6); ctx.fillStyle = '#ffd24a'; ctx.fill(); }
        Art.planet(ctx, n.mix[0], cx + w / 2 + 14, y, 22, clock);
      }
      if (wake > 0 && !cheer && state === 'play') {
        ctx.globalAlpha = Math.min(1, (2.6 - wake) * 4, wake * 3); const jig = Math.sin(clock * 40) * 1.5;
        text(T.wake, cx + jig, viewH * 0.3, 52, '#f4ff7a', 'center', 14, WIDE); text(T.wakeSub, cx - jig, viewH * 0.3 + 62, 40, '#ffffff', 'center', 12, WIDE); ctx.globalAlpha = 1;
      } else if ((cheer || banner) > 0 && state === 'play') {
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
      if (fest.on) text(T.event, cx, mid + 527, 26, '#ffe9b0', 'center', 7, WIDE);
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
      const msg = dareRun ? T.dareWon(dare) : newBest ? T.newBest : newZone ? T.zones[save.zone] + '!' : deadBy ? T.eaten : T.lost;
      text(msg, cx, mid - 420, 64, dareRun ? '#8dffb0' : newBest || newZone ? '#ffd24a' : '#ff7fa3', 'center', 14, WIDE);
      text(String(score), cx, mid - 300, 160, '#ffffff', 'center', 22);
      const n = ZONES[save.zone + 1];
      text(T.best(save.best) + (n ? '   ' + T.next(T.zones[save.zone + 1], n.at) : ''), cx, mid - (lostFish ? 216 : 196), 30, '#ffd24a', 'center', 8, WIDE);
      if (lostFish) text(T.lostFish(lostFish), cx, mid - 173, 36, '#ff7fa3', 'center', 9, WIDE);
      missions(cx, mid - 128, 52);
      let by = mid + 92;
      if (!continued && Platform.rewardedAvailable && score > 0) { ui.cont = button(lostFish ? T.adSave(lostFish) : T.adGo, cx, by, 540, 96, '#8dffb0', '#4fd07a', 'ad'); by += 124; }
      else if (continued && !bonusUsed && Platform.rewardedAvailable) { ui.bonus = button(T.adBonus(BONUS), cx, by, 540, 96, '#8dffb0', '#4fd07a', 'ad'); by += 124; }
      ui.retry = button(T.again, cx, by, 540, 96, '#7fd8ff', '#3fa9d6'); by += 124;
      const back = dareRun && shareScore() > 0, wide = back || !shareScore();
      if (back) { ui.share = button(T.dareBack, cx, by, 540, 96, '#ff9dbb', '#e2668f', 'send'); by += 124; }
      ui.looks = button(T.suits, wide ? cx : cx - 160, by, wide ? 540 : 220, 96, '#ffd24a', '#e8a72c');
      if (!wide) ui.share = button(T.challenge, cx + 120, by, 300, 96, '#ff9dbb', '#e2668f');
    }

    if (state !== 'looks' && state !== 'gift' && sendPays()) sendBadge();

    if (toasts.length) {
      const u = toasts[0], k = Math.min(1, u.t * 6, (1.7 - u.t) * 5), y = 250 - (1 - k) * 30;
      ctx.globalAlpha = Math.max(0, k); roundRect(cx - 250, y - 38, 500, 76, 38); ctx.fillStyle = '#2f9e5f'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke();
      if (u.b) { text(u.a, cx - 212, y + 1, 36, '#ffffff', 'left', 0, 306); Art.fish(ctx, cx + 130, y, 44, '#ff8a3c'); text('+' + u.b, cx + 164, y + 1, 36, '#ffd24a', 'left'); }
      else text(u.a, cx, y + 1, 36, '#ffffff', 'center', 0, 440);
      ctx.globalAlpha = 1;
    }
  }
  const BONUS = 15;
  // Shows on the share button that sending a challenge pays today.
  function sendBadge() {
    const r = ui.share; if (!r) return;
    const x = r.x + r.w - 26, y = r.y - 4; roundRect(x - 50, y - 22, 100, 44, 22); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
    Art.fish(ctx, x - 24, y, 32, '#ff8a3c'); text('+' + SEND_PAY, x - 4, y + 1, 26, INK, 'left');
  }

  function drawLooks(cx, mid) {
    text(T.suits, cx, mid - 460, 72, '#ffd24a', 'center', 16);
    fishCount(save.fish, 58, 62);
    ui.close = roundBtn(viewW - 62, 62, 36); Art.icon.close(ctx, viewW - 62, 62, 24);
    ui.cards = [];
    const list = LOOKS.filter((l) => !l.key || fest.on || save.owned.includes(l.id)), cols = list.length > 6 ? 4 : 3;
    list.forEach((l, i) => {
      const w = cols > 3 ? 164 : 212, h = 400, x = cx + (i % cols - (cols - 1) / 2) * (cols > 3 ? 178 : 230), y = mid - 180 + Math.floor(i / cols) * 430;
      const own = save.owned.includes(l.id), on = save.look === l.id, can = own || save.fish >= l.cost;
      roundRect(x - w / 2, y - h / 2, w, h, 34); ctx.fillStyle = on ? '#8dffb0' : own ? '#efe9ff' : l.key ? '#ffd9c2' : '#b9addf'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke();
      drawCat(x, y + 78, 0, cols > 3 ? 1.75 : 2, l, 'stand', 0);
      text(T.looks[l.id], x, y + 118, 32, INK, 'center', 0, w - 20);
      if (on) text(T.on, x, y + 162, 32, '#1f7a45', 'center', 0, w - 28);
      else if (own) text(T.wear, x, y + 162, 32, '#5a3fa8', 'center', 0, w - 28);
      else if (l.key) { if (l.key === 'gifts') Art.gift(ctx, x - 50, y + 160, 40); else Art.planet(ctx, 'moon', x - 52, y + 162, 15, clock); text(Math.min(l.goal, save.ev[l.key]) + '/' + l.goal, x - 24, y + 163, 28, '#8a2f5a', 'left', 0, w / 2 + 12); }
      else { Art.fish(ctx, x - 32, y + 162, 40, '#ff8a3c'); text(String(l.cost), x + 0, y + 163, 34, can ? '#1f7a45' : '#8a2f5a', 'left'); }
      ui.cards.push({ x: x - w / 2, y: y - h / 2, w, h, l });
    });
    // How to earn the winter suits.
    list.filter((l) => l.key && !save.owned.includes(l.id)).forEach((l, i) => text(T.looks[l.id] + ': ' + T[l.key](l.goal), cx, mid + 482 + i * 38, 28, '#ffe9b0', 'center', 8, WIDE));
  }

  // ---------- input ----------
  function hit(r, x, y) { return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  let busy = false, looksFrom = 'menu', overAt = 0;
  function retry() {
    if (busy) return;
    if (giftDue()) { giftNext = 'run'; state = 'gift'; return; }
    if (!Platform.interstitial || save.runs < 3 || performance.now() < 90000) { startRun(); return; }   // no ad during the first runs and minutes
    busy = true;
    Platform.interstitial().then(() => { busy = false; startRun(); });
  }
  function onTap(px, py) {
    unlock();
    if (busy || state === 'loading' || hostPaused) return;
    const x = px / scale, y = py / scale;
    if (hit(ui.mute, x, y)) { save.muted = !save.muted; persist(); syncAudio(); return; }
    if (state === 'play') { if (player.attached && hit(ui.bank, x, y)) bank(); else if (save.tut || !player.attached || aimed(0.75)) jump(); else play('tap', 0.7); return; }   // first jumps ever: a badly timed tap does not throw the cat away
    if (state === 'looks') {
      if (hit(ui.close, x, y)) { play('tap'); state = looksFrom; return; }
      const c = (ui.cards || []).find((k) => hit(k, x, y)); if (!c) return;
      if (save.owned.includes(c.l.id)) { save.look = c.l.id; play('tap'); persist(); }
      else if (!c.l.key && save.fish >= c.l.cost) { save.fish -= c.l.cost; save.owned.push(c.l.id); save.look = c.l.id; play('buy'); play('zone', 1.2, 0.4); persist(); }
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
    if (e.code === 'ArrowDown' && state === 'play' && !hostPaused) { e.preventDefault(); if (!e.repeat) bank(); return; }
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
    window.__oj = { s: () => ({ state, score, player, current, planets, save, zoneIdx, made, ui, scale, continued, near, awake, deadBy, bag, lives, back, worth: worth(), mult: mult(), lostFish, caught, hops, fest, toasts, audio: actx && actx.state, sounds: Object.keys(buffers), musicOn, slow }),
      dare: () => ({ dare, dareWon, dareRun, pays: darePays() }), land: (n) => { score = n; player.from = current; land(planets[planets.indexOf(current) + 1]); },
      bank, near: (n) => { near = n; }, treat: (gift) => { treats.push({ x: player.x, y: player.y, t: 0, taken: false, gift }); }, addBag: (n) => { bag += n; }, festive,
      tap: () => onTap(-1000, -1000), at: (r) => onTap((r.x + r.w / 2) * scale, (r.y + r.h / 2) * scale), step: (dt) => update(dt), draw, aimed,
      set: (o) => Object.assign(save, o), mission, takeGift, today, retry, start: startRun, score: (n) => { score = n; made = Math.max(made, n); }, show: (s) => { state = s; }, cont: continueRun };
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
  // Every step has a time limit: a host or a sound that never answers must not freeze the game.
  const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  within(Platform.init(), 8000).catch(() => {})
    .then(() => within(Platform.load(), 6000))
    .catch((e) => { canSave = e instanceof SyntaxError; return null; })   // a corrupt save may be replaced
    .then((d) => {
      if (d && typeof d === 'object') save = Object.assign(save, d);
      if (!save.m || !Array.isArray(save.m.list) || save.m.list.length !== 3) newSet(0);
      if (!Array.isArray(save.owned) || !save.owned.length) save.owned = ['rookie'];
      if (!Array.isArray(save.dares)) save.dares = [];
      pickLanguage();
      if (Platform.shareAvailable && Platform.challenge) dare = Platform.challenge();
      welcome(); initAudio(); syncAudio();
      Platform.progress(60);
      Promise.all(SFX.map(loadSound)).then(() => loadSound('music')).then(syncAudio);   // not awaited: each sound joins when it arrives, the long music last
    })
    .then(() => {
      resize(); reset(); state = giftDue() ? 'gift' : 'menu'; last = performance.now();
      update(0); draw(); Platform.progress(100);
      // Ready now, not in requestAnimationFrame: a host that hides the game until it is ready would wait forever.
      const cover = document.getElementById('load'); if (cover) cover.remove();
      Platform.loadingStop();
      requestAnimationFrame(frame);
    });
})();

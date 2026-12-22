// Orbit Jump: tap to leap from one spinning planet to the next.
(function () {
  'use strict';

  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  const COL_W = 720;          // width of the play column, in world units
  const MIN_H = 1100;         // world units that always fit vertically
  const PLAYER_R = 14;
  const LAUNCH_SPEED = 1150;
  const MAX_FLIGHT = 1.4;     // seconds in the air before you are lost in space
  const COLORS = ['#ff4fd8', '#41e0ff', '#ffd84a', '#7cff6b', '#ff7a45', '#a98bff'];

  let dpr = 1, scale = 1, viewW = COL_W, viewH = MIN_H, colX = 0;

  const QS = new URLSearchParams(location.search);
  const FIXED_W = +QS.get('w') || 0, FIXED_H = +QS.get('h') || 0;   // capture mode only
  function resize() {
    dpr = FIXED_W ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const cw = FIXED_W || window.innerWidth, ch = FIXED_H || window.innerHeight;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    scale = Math.min(cw / COL_W, ch / MIN_H);
    viewW = cw / scale;
    viewH = ch / scale;
    colX = (viewW - COL_W) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- storage ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('oj_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('oj_' + k, JSON.stringify(v)); } catch (e) {} },
  };
  let best = store.get('best', 0);
  let coinsBank = store.get('coins', 0);
  let muted = store.get('muted', false);
  let hostMuted = false; // the portal asks for silence (e.g. during an ad)

  // ---------- sound (synthesised, no files) ----------
  let actx = null;
  function audio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(freq, dur, type, vol, slide) {
    if (muted || hostMuted) return;
    const a = audio(); if (!a) return;
    const t = a.currentTime;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  const sfx = {
    jump() { tone(420, 0.12, 'triangle', 0.12, 760); },
    land(n) { tone(520 + Math.min(n, 30) * 12, 0.1, 'sine', 0.16); },
    coin() { tone(980, 0.08, 'square', 0.06); setTimeout(() => tone(1470, 0.1, 'square', 0.05), 60); },
    die() { tone(300, 0.5, 'sawtooth', 0.12, 60); },
  };

  // ---------- planet sprites (pre-rendered glow, cheap on phones) ----------
  const spriteCache = new Map();
  function planetSprite(color, r) {
    const key = color + '|' + Math.round(r);
    if (spriteCache.has(key)) return spriteCache.get(key);
    const pad = r * 0.9, size = Math.ceil((r + pad) * 2), c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d'), m = size / 2;
    const glow = g.createRadialGradient(m, m, r * 0.6, m, m, r + pad);
    glow.addColorStop(0, color + '66'); glow.addColorStop(1, color + '00');
    g.fillStyle = glow; g.fillRect(0, 0, size, size);
    const body = g.createRadialGradient(m - r * 0.35, m - r * 0.35, r * 0.1, m, m, r);
    body.addColorStop(0, '#ffffff'); body.addColorStop(0.25, color); body.addColorStop(1, '#14143a');
    g.fillStyle = body; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = color; g.lineWidth = 3; g.beginPath(); g.arc(m, m, r - 1.5, 0, Math.PI * 2); g.stroke();
    spriteCache.set(key, c);
    return c;
  }

  // ---------- background stars ----------
  const stars = [];
  for (let i = 0; i < 140; i++) stars.push({ x: Math.random(), y: Math.random(), z: 0.2 + Math.random() * 0.8 });

  // ---------- game state ----------
  let state = 'menu';          // menu | play | dying | over
  let planets = [], coins = [], particles = [], trail = [], popups = [];
  let player, current, camY, score, runCoins, flightT, shake, deadT, continued, topY;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function makePlanet(y, level) {
    const r = Math.max(34, rand(58, 82) - level * 1.1);
    const speed = (rand(1.3, 2.1) + Math.min(level, 40) * 0.035) * (Math.random() < 0.5 ? -1 : 1);
    const p = {
      x: colX + rand(r + 40, COL_W - r - 40), y, r, angle: rand(0, Math.PI * 2), speed,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      moveAmp: 0, movePhase: rand(0, 6.28), baseX: 0,
    };
    if (level > 8 && Math.random() < Math.min(0.15 + level * 0.01, 0.55)) {
      p.moveAmp = rand(40, Math.min(150, COL_W / 2 - r - 50));
    }
    p.baseX = Math.min(Math.max(p.x, colX + r + 40 + p.moveAmp), colX + COL_W - r - 40 - p.moveAmp);
    p.x = p.baseX;
    return p;
  }

  function addPlanetAbove() {
    const level = planets.length;
    const gap = Math.min(rand(250, 320) + level * 3.5, 430);
    const y = topY - gap;
    const prev = planets[planets.length - 1];
    const p = makePlanet(y, level);
    planets.push(p);
    if (prev && Math.random() < 0.55) {
      coins.push({ x: (prev.x + p.x) / 2 + rand(-60, 60), y: (prev.y + p.y) / 2, t: rand(0, 6), taken: false });
    }
    topY = y;
  }

  function reset() {
    planets = []; coins = []; particles = []; trail = []; popups = [];
    score = 0; runCoins = 0; flightT = 0; shake = 0; deadT = 0; continued = false;
    const first = makePlanet(0, 0);
    first.x = first.baseX = colX + COL_W / 2; first.r = 80; first.moveAmp = 0; first.speed = 1.2;
    planets.push(first);
    topY = 0;
    for (let i = 0; i < 6; i++) addPlanetAbove();
    current = first;
    player = { attached: true, rel: -Math.PI / 2 - first.angle, x: 0, y: 0, vx: 0, vy: 0 };
    camY = first.y - viewH * 0.68;
    placeOnPlanet();
  }

  function placeOnPlanet() {
    const a = current.angle + player.rel, d = current.r + PLAYER_R;
    player.x = current.x + Math.cos(a) * d;
    player.y = current.y + Math.sin(a) * d;
    player.dir = a;
  }

  function burst(x, y, color, n, spd) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = rand(spd * 0.3, spd);
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.35, 0.8), max: 0.8, color });
    }
  }

  function jump() {
    if (!player.attached) return;
    const a = current.angle + player.rel;
    player.attached = false;
    player.vx = Math.cos(a) * LAUNCH_SPEED;
    player.vy = Math.sin(a) * LAUNCH_SPEED;
    player.from = current;
    flightT = 0;
    sfx.jump();
  }

  function die() {
    state = 'dying'; deadT = 0; shake = 18;
    burst(player.x, player.y, '#ffffff', 40, 600);
    sfx.die();
    Platform.haptic('die');
    Platform.gameplayStop();
    if (score > best) { best = score; store.set('best', best); }
    coinsBank += runCoins; store.set('coins', coinsBank);
  }

  function startRun() {
    reset();
    state = 'play';
    Platform.gameplayStart();
  }

  function continueRun() {
    // Put the player back on the last planet they stood on.
    continued = true;
    player.attached = true;
    player.rel = -Math.PI / 2 - current.angle;
    placeOnPlanet();
    trail = [];
    state = 'play';
    Platform.gameplayStart();
  }

  // ---------- update ----------
  function update(dt) {
    for (const p of planets) {
      p.angle += p.speed * dt;
      if (p.moveAmp) { p.movePhase += dt * 1.4; p.x = p.baseX + Math.sin(p.movePhase) * p.moveAmp; }
    }
    for (const c of coins) c.t += dt;

    if (state === 'menu') placeOnPlanet();

    if (state === 'play') {
      if (player.attached) {
        placeOnPlanet();
      } else {
        flightT += dt;
        player.x += player.vx * dt;
        player.y += player.vy * dt;
        trail.push({ x: player.x, y: player.y });
        if (trail.length > 14) trail.shift();
        for (const c of coins) {
          if (!c.taken && Math.hypot(c.x - player.x, c.y - player.y) < 36) {
            c.taken = true; runCoins++; sfx.coin(); Platform.haptic('coin');
            burst(c.x, c.y, '#ffd84a', 10, 260);
          }
        }
        for (const p of planets) {
          if (p === player.from) continue;
          if (Math.hypot(p.x - player.x, p.y - player.y) < p.r + PLAYER_R) {
            current = p;
            player.attached = true;
            player.rel = Math.atan2(player.y - p.y, player.x - p.x) - p.angle;
            placeOnPlanet();
            trail = [];
            const idx = planets.indexOf(p);
            const gained = Math.max(1, idx - planets.indexOf(player.from));
            score += gained;
            popups.push({ x: player.x, y: player.y - 30, text: gained > 1 ? '+' + gained + ' SKIP!' : '+1', t: 0 });
            burst(player.x, player.y, p.color, 14, 320);
            sfx.land(score);
            Platform.haptic('land');
            if (score > 0 && score % 25 === 0) Platform.happytime();
            while (planets.length - idx < 6) addPlanetAbove();
            break;
          }
        }
        const sx = player.x, sy = player.y - camY;
        if (player.attached === false &&
            (flightT > MAX_FLIGHT || sx < -60 || sx > viewW + 60 || sy > viewH + 60 || sy < -260)) die();
      }
      // drop what is far below
      while (planets.length > 2 && planets[0] !== current && planets[0].y - camY > viewH + 400) planets.shift();
      coins = coins.filter((c) => !c.taken && c.y - camY < viewH + 200);
    }

    if (state === 'dying') { deadT += dt; if (deadT > 0.7) state = 'over'; }

    const targetCam = current.y - viewH * 0.68;
    camY += (targetCam - camY) * Math.min(1, dt * 4);
    shake = Math.max(0, shake - dt * 40);

    for (const q of particles) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.96; q.vy *= 0.96; q.life -= dt; }
    particles = particles.filter((q) => q.life > 0);
    for (const u of popups) u.t += dt;
    popups = popups.filter((u) => u.t < 0.8);
  }

  // ---------- draw ----------
  function text(str, x, y, size, color, align, weight) {
    ctx.font = (weight || '800') + ' ' + size + 'px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function button(label, x, y, w, h, color) {
    ctx.fillStyle = color; ctx.globalAlpha = 0.18;
    roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = color; ctx.lineWidth = 3;
    roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.stroke();
    text(label, x, y + 2, 34, '#ffffff');
    return { x: x - w / 2, y: y - h / 2, w, h };
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  let ui = { mute: null, retry: null, cont: null, share: null };

  function draw(time) {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    const bg = ctx.createLinearGradient(0, 0, 0, viewH);
    bg.addColorStop(0, '#0b0b2e'); bg.addColorStop(1, '#070718');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, viewW, viewH);

    for (const s of stars) {
      const y = ((s.y * viewH - camY * s.z * 0.15) % viewH + viewH) % viewH;
      ctx.globalAlpha = 0.35 + s.z * 0.5;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(s.x * viewW, y, s.z * 2.6, s.z * 2.6);
    }
    ctx.globalAlpha = 1;

    const sx = shake ? rand(-shake, shake) : 0, sy = shake ? rand(-shake, shake) : 0;
    ctx.save();
    ctx.translate(sx, -camY + sy);

    for (const c of coins) {
      if (c.taken) continue;
      const w = Math.abs(Math.cos(c.t * 3)) * 14 + 3;
      ctx.fillStyle = '#ffd84a';
      ctx.beginPath(); ctx.ellipse(c.x, c.y + Math.sin(c.t * 2) * 6, w, 17, 0, 0, Math.PI * 2); ctx.fill();
    }

    for (const p of planets) {
      const spr = planetSprite(p.color, p.r);
      ctx.drawImage(spr, p.x - spr.width / 2, p.y - spr.height / 2);
      // surface marks show the spin
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 4;
      for (let k = 0; k < 3; k++) {
        const a = p.angle + k * 2.094;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.62, a, a + 0.5); ctx.stroke();
      }
    }

    if (state === 'play' || state === 'menu') {
      // aim guide while standing
      if (player.attached && state === 'play') {
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 3; ctx.setLineDash([10, 14]);
        ctx.beginPath(); ctx.moveTo(player.x, player.y);
        ctx.lineTo(player.x + Math.cos(player.dir) * 170, player.y + Math.sin(player.dir) * 170); ctx.stroke();
        ctx.setLineDash([]);
      }
      for (let i = 0; i < trail.length; i++) {
        ctx.globalAlpha = (i / trail.length) * 0.6; ctx.fillStyle = '#9ff7ff';
        ctx.beginPath(); ctx.arc(trail[i].x, trail[i].y, PLAYER_R * (i / trail.length), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(player.x, player.y, PLAYER_R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#41e0ff'; ctx.lineWidth = 4; ctx.stroke();
    }

    for (const q of particles) {
      ctx.globalAlpha = Math.max(0, q.life / q.max); ctx.fillStyle = q.color;
      ctx.fillRect(q.x - 3, q.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;
    for (const u of popups) {
      ctx.globalAlpha = 1 - u.t / 0.8;
      text(u.text, u.x, u.y - u.t * 60, 34, '#ffffff');
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // HUD
    const cx = viewW / 2;
    ui.mute = { x: viewW - 96, y: 24, w: 72, h: 72 };
    ctx.globalAlpha = QS.has('capture') ? 0 : 0.85;
    text(muted ? '🔇' : '🔊', viewW - 60, 60, 40, '#ffffff');
    ctx.globalAlpha = 1;

    if (state === 'play' || state === 'dying') {
      text(String(score), cx, 110, 96, '#ffffff', 'center', '900');
      text('● ' + (coinsBank + runCoins), colX + 40, 60, 32, '#ffd84a', 'left');
    }

    if (state === 'menu') {
      text('ORBIT', cx, viewH * 0.2, 120, '#41e0ff', 'center', '900');
      text('JUMP', cx, viewH * 0.2 + 115, 120, '#ff4fd8', 'center', '900');
      const pulse = 0.6 + Math.sin(time / 300) * 0.4;
      ctx.globalAlpha = pulse;
      text('TAP TO PLAY', cx, viewH * 0.86, 44, '#ffffff');
      ctx.globalAlpha = 1;
      text('Tap when you face the next planet', cx, viewH * 0.86 + 60, 26, '#b8b8e0', 'center', '600');
      if (best) text('BEST ' + best, cx, viewH * 0.2 + 210, 36, '#ffd84a');
    }

    if (state === 'over') {
      ctx.fillStyle = 'rgba(7,7,24,0.72)'; ctx.fillRect(0, 0, viewW, viewH);
      text('LOST IN SPACE', cx, viewH * 0.24, 64, '#ff4fd8', 'center', '900');
      text(String(score), cx, viewH * 0.36, 150, '#ffffff', 'center', '900');
      text(score >= best && score > 0 ? 'NEW BEST!' : 'BEST ' + best, cx, viewH * 0.36 + 110, 38, '#ffd84a');
      text('● ' + coinsBank, cx, viewH * 0.36 + 165, 32, '#ffd84a', 'center', '700');
      let by = viewH * 0.62;
      ui.cont = (!continued && Platform.rewardedAvailable && score > 0)
        ? button('▶  CONTINUE (AD)', cx, by, 420, 100, '#7cff6b') : null;
      if (ui.cont) by += 120;
      ui.retry = button('PLAY AGAIN', cx, by, 420, 100, '#41e0ff');
      ui.share = Platform.shareAvailable ? button('CHALLENGE A FRIEND', cx, by + 120, 420, 100, '#ffd84a') : null;
    }
  }

  // ---------- input ----------
  function hit(r, x, y) { return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  let busy = false;
  function retry() {
    if (busy) return;
    if (!Platform.interstitial) { startRun(); return; }
    busy = true;
    Platform.interstitial().then(() => { busy = false; startRun(); });
  }
  function onTap(clientX, clientY) {
    audio();
    const x = clientX / scale, y = clientY / scale;
    if (hit(ui.mute, x, y)) { muted = !muted; store.set('muted', muted); return; }
    if (state === 'menu') { startRun(); return; }
    if (state === 'play') { jump(); return; }
    if (state === 'over' && !busy) {
      if (hit(ui.cont, x, y)) {
        busy = true;
        Platform.rewarded().then((ok) => { busy = false; if (ok) continueRun(); });
        return;
      }
      if (hit(ui.retry, x, y)) { retry(); return; }
      if (hit(ui.share, x, y)) Platform.share('I scored ' + score + ' in Orbit Jump 🪐 Can you beat me?');
    }
  }
  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); onTap(e.clientX, e.clientY); });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp') {
      e.preventDefault();
      if (e.repeat) return;
      if (state === 'over') retry(); else onTap(-1000, -1000);
    }
  });

  // ---------- loop ----------
  let last = performance.now(), paused = false, hostPaused = false;
  document.addEventListener('visibilitychange', () => { paused = document.hidden; last = performance.now(); });
  Platform.onPause = (v) => { hostPaused = v; last = performance.now(); };
  Platform.onAudio = (on) => { hostMuted = !on; };
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (!paused && !hostPaused) { update(dt); draw(now); }
    requestAnimationFrame(frame);
  }

  if (/[?&]debug\b/.test(location.search)) {
    window.__oj = { s: () => ({ state, score, player, current, planets }), tap: () => onTap(-1000, -1000),
      step: (dt) => update(dt) };
  }

  // Capture mode (dev only): an auto-player records frames for the store preview video.
  const cap = new URLSearchParams(location.search);
  if (cap.has('capture')) {
    const frames = +cap.get('frames') || 540, fps = 30;
    muted = true;
    reset();
    startRun();
    (async () => {
      for (let i = 0; i < frames; i++) {
        if (player.attached && state === 'play') {
          const idx = planets.indexOf(current), nx = planets[idx + 1];
          if (nx) {
            const want = Math.atan2(nx.y - player.y, nx.x - player.x);
            const diff = ((player.dir - want + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
            const tol = Math.asin(Math.min(1, (nx.r + PLAYER_R) / Math.hypot(nx.x - player.x, nx.y - player.y))) * 0.8;
            if (Math.abs(diff) < tol) jump();
          }
        }
        update(1 / fps);
        draw(i * 1000 / fps);
        const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
        await fetch('/frame/' + String(i).padStart(4, '0'), { method: 'POST', body: blob });
      }
      await fetch('/done', { method: 'POST', body: 'ok' });
    })();
    return;
  }

  reset();
  Platform.init().then(() => {
    Platform.loadingStop();
    requestAnimationFrame(frame);
  });
})();

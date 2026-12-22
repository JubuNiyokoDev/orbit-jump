// Orbit Jump artwork: every shape is drawn by hand in code for this game.
// Style: flat sticker colours, one thick ink outline, a little highlight and shade.
(function () {
  'use strict';
  const INK = '#1c1340';
  const TAU = Math.PI * 2;

  function sprite(w, h, paint) {
    const k = window.ART_SCALE || 1;   // the store covers ask for sharper sprites
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w * k; c.height = h * k;
    g.scale(k, k); paint(g); return c;
  }
  function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
  // small repeatable random, so a planet always looks the same
  function seeded(n) { return () => (n = (n * 16807) % 2147483647) / 2147483647; }

  // ---------- planets: R = 100 at 2x, the game scales them ----------
  const R = 200, SIZE = 480, M = SIZE / 2;
  function disc(g, color) { circle(g, M, M, R - 5); g.fillStyle = color; g.fill(); }
  function rim(g) { circle(g, M, M, R - 5); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); }
  function clip(g) { circle(g, M, M, R - 8); g.clip(); }

  function paw(g, x, y, s, color) {
    g.fillStyle = color;
    g.beginPath(); g.ellipse(x, y + s * 0.25, s * 0.5, s * 0.4, 0, 0, TAU); g.fill();
    [[-0.58, -0.18, -0.4], [-0.22, -0.52, -0.12], [0.22, -0.52, 0.12], [0.58, -0.18, 0.4]].forEach(([a, b, t]) => {
      g.beginPath(); g.ellipse(x + a * s, y + b * s, s * 0.17, s * 0.24, t, 0, TAU); g.fill();
    });
  }

  const paint = {
    moon(g) {
      disc(g, '#cfc6ee'); g.save(); clip(g);
      paw(g, M - 20, M - 10, 120, '#a79bd6');
      [[95, 95, 30], [-120, 90, 22], [120, -70, 24], [-95, -125, 18], [10, 150, 20]].forEach(([x, y, r]) => {
        circle(g, M + x, M + y, r); g.fillStyle = '#b5aade'; g.fill();
        g.strokeStyle = '#9487c7'; g.lineWidth = 6; g.beginPath(); g.arc(M + x, M + y, r, 2.6, 5.2); g.stroke();
      });
      g.restore(); rim(g);
    },
    cookie(g) {
      disc(g, '#e0a458'); g.save(); clip(g);
      circle(g, M, M, R - 34); g.fillStyle = '#edba72'; g.fill();
      const rnd = seeded(77);
      for (let i = 0; i < 46; i++) { circle(g, M + (rnd() - 0.5) * 360, M + (rnd() - 0.5) * 360, 4); g.fillStyle = '#c98a3f'; g.fill(); }
      [[-90, -80, 30], [50, -110, 26], [105, -10, 32], [-20, 5, 34], [-120, 45, 24], [40, 100, 30], [-55, 120, 24], [120, 90, 20]].forEach(([x, y, r], i) => {
        g.save(); g.translate(M + x, M + y); g.rotate(i * 1.3);
        g.beginPath(); g.moveTo(-r, r * 0.6); g.quadraticCurveTo(-r * 0.7, -r, 0, -r); g.quadraticCurveTo(r, -r * 0.7, r, r * 0.5); g.quadraticCurveTo(0, r * 1.1, -r, r * 0.6);
        g.fillStyle = '#5b3221'; g.fill();
        g.beginPath(); g.ellipse(-r * 0.2, -r * 0.35, r * 0.3, r * 0.16, -0.5, 0, TAU); g.fillStyle = '#8a5236'; g.fill();
        g.restore();
      });
      g.restore(); rim(g);
    },
    yarn(g) {
      disc(g, '#f0628f'); g.save(); clip(g);
      g.lineCap = 'round';
      const band = (rot, from, to, col) => {
        g.save(); g.translate(M, M); g.rotate(rot); g.strokeStyle = col; g.lineWidth = 9;
        for (let k = from; k <= to; k += 26) { g.beginPath(); g.ellipse(0, k + 170, 250, 190, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
        g.restore();
      };
      band(0.5, -170, 170, '#c83f70');
      g.save(); g.beginPath(); g.ellipse(M + 30, M - 20, 150, 95, -0.7, 0, TAU); g.fillStyle = '#f0628f'; g.fill(); g.clip(); band(-0.9, -150, 170, '#ff9dbb'); g.restore();
      g.save(); g.beginPath(); g.ellipse(M - 70, M + 90, 120, 70, 0.4, 0, TAU); g.fillStyle = '#f0628f'; g.fill(); g.clip(); band(1.8, -170, 170, '#c83f70'); g.restore();
      g.restore(); rim(g);
      // loose thread
      g.lineCap = 'round'; g.beginPath(); g.moveTo(M + 130, M + 146); g.bezierCurveTo(M + 200, M + 175, M + 175, M + 225, M + 225, M + 205);
      g.strokeStyle = INK; g.lineWidth = 20; g.stroke(); g.strokeStyle = '#f0628f'; g.lineWidth = 9; g.stroke();
    },
    cheese(g) {
      disc(g, '#ffd24a'); g.save(); clip(g);
      [[-80, -70, 48], [70, -100, 30], [95, 20, 44], [-20, 60, 36], [-130, 50, 26], [40, 130, 40], [-70, 145, 20], [0, -30, 18], [150, -70, 20]].forEach(([x, y, r]) => {
        circle(g, M + x, M + y, r); g.fillStyle = '#e8a72c'; g.fill();
        g.save(); g.clip(); circle(g, M + x + r * 0.22, M + y + r * 0.25, r * 0.95); g.fillStyle = '#f6bd3b'; g.fill(); g.restore();
      });
      g.restore(); rim(g);
    },
    bowl(g) {
      disc(g, '#bfeefc'); g.save(); clip(g);
      g.beginPath(); g.moveTo(0, M - 70); for (let x = 0; x <= SIZE; x += 20) g.lineTo(x, M - 70 + Math.sin(x / 38) * 12);
      g.lineTo(SIZE, SIZE); g.lineTo(0, SIZE); g.closePath(); g.fillStyle = '#43b9e6'; g.fill();
      g.beginPath(); g.ellipse(M, M + 215, 220, 80, 0, 0, TAU); g.fillStyle = '#f2d49a'; g.fill();
      g.strokeStyle = '#2f9e6b'; g.lineWidth = 14; g.lineCap = 'round';
      [[-95, 0], [-65, 1], [90, 0]].forEach(([x, k]) => { g.beginPath(); g.moveTo(M + x, M + 150); g.bezierCurveTo(M + x - 25, M + 100, M + x + 25, M + 70, M + x, M + 20 + k * 30); g.stroke(); });
      fish(g, M + 10, M + 40, 74, '#ff8a3c', 1);
      [[90, -10, 11], [105, -40, 7], [80, 25, 6]].forEach(([x, y, r]) => { circle(g, M + x, M + y, r); g.strokeStyle = '#e6faff'; g.lineWidth = 4; g.stroke(); });
      g.restore(); rim(g);
    },
    donut(g) {
      circle(g, M, M, R - 5); g.fillStyle = '#e2a765'; g.fill();
      g.beginPath();
      for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, q = 168 + Math.sin(a * 7) * 11 + Math.sin(a * 3 + 1) * 7; g.lineTo(M + Math.cos(a) * q, M + Math.sin(a) * q); }
      g.closePath(); g.fillStyle = '#8f5bff'; g.fill(); g.strokeStyle = '#6a3bd1'; g.lineWidth = 6; g.stroke();
      const rnd = seeded(9), cols = ['#ffffff', '#ffd24a', '#5fe3c0', '#ff8fb4'];
      g.lineCap = 'round'; g.lineWidth = 11;
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * TAU + rnd() * 0.2, q = 92 + rnd() * 56, t = rnd() * 3.1, x = M + Math.cos(a) * q, y = M + Math.sin(a) * q;
        g.strokeStyle = cols[i % 4]; g.beginPath(); g.moveTo(x - Math.cos(t) * 9, y - Math.sin(t) * 9); g.lineTo(x + Math.cos(t) * 9, y + Math.sin(t) * 9); g.stroke();
      }
      circle(g, M, M, 58); g.fillStyle = '#e2a765'; g.fill(); g.strokeStyle = '#6a3bd1'; g.lineWidth = 6; g.stroke();
      circle(g, M, M, 44); g.fillStyle = '#2a1d5c'; g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke();
      rim(g);
    },
  };
  const planets = {};
  Object.keys(paint).forEach((k) => { planets[k] = sprite(SIZE, SIZE, paint[k]); });
  // shade and highlight stay still while the planet spins under them
  const shade = sprite(SIZE, SIZE, (g) => {
    g.save(); clip(g);
    g.beginPath(); g.arc(M, M, R + 40, 0, TAU); g.arc(M - 42, M - 42, R + 2, 0, TAU, true); g.fillStyle = 'rgba(28,19,64,0.26)'; g.fill('evenodd');
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 13; g.lineCap = 'round';
    g.beginPath(); g.arc(M, M, R - 30, 3.55, 4.15); g.stroke(); g.beginPath(); g.arc(M, M, R - 30, 4.35, 4.42); g.stroke();
  });

  function planet(ctx, kind, x, y, r, angle) {
    const s = r / (R / SIZE * 1) ; // sprite size so that its disc has radius r
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.drawImage(planets[kind], -s / 2, -s / 2, s, s); ctx.restore();
    ctx.drawImage(shade, x - s / 2, y - s / 2, s, s);
  }
  function cracks(ctx, x, y, r, angle, k) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + 0.4, L = r * k;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a + 0.18) * (r - L * 0.35), Math.sin(a + 0.18) * (r - L * 0.35));
      ctx.lineTo(Math.cos(a - 0.1) * (r - L * 0.62), Math.sin(a - 0.1) * (r - L * 0.62));
      ctx.lineTo(Math.cos(a + 0.2) * (r - L * 0.9), Math.sin(a + 0.2) * (r - L * 0.9)); ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- fish (the thing the cat collects) ----------
  function fish(g, x, y, s, color, flip) {
    g.save(); g.translate(x, y); g.scale(s / 100 * (flip || 1), s / 100);
    g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = INK; g.fillStyle = color;
    g.beginPath(); g.moveTo(28, 0); g.quadraticCurveTo(62, -34, 58, 0); g.quadraticCurveTo(62, 34, 28, 0); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-58, 2); g.bezierCurveTo(-40, -40, 12, -40, 36, 0); g.bezierCurveTo(12, 38, -40, 40, -58, 2); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-6, -14); g.quadraticCurveTo(6, 0, -6, 14); g.lineWidth = 6; g.stroke();
    circle(g, -32, -6, 6); g.fillStyle = INK; g.fill();
    g.restore();
  }

  // ---------- the cat ----------
  // Feet at (0,0), head towards -y. pose: stand | fly | lost. About 84 units tall.
  function cat(g, look, pose, t, blink) {
    const fur = look.fur, suit = look.suit, trim = look.trim, fly = pose === 'fly', lost = pose === 'lost';
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 4;
    const limb = (x1, y1, cx, cy, x2, y2, w, col) => {
      g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2);
      g.strokeStyle = INK; g.lineWidth = w + 7; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.strokeStyle = INK; g.lineWidth = 4;
    };
    const wag = Math.sin(t * (fly ? 14 : 4)) * 6;
    if (fly) limb(0, -12, -4, 8, wag, 24, 6, fur); else limb(12, -10, 34, -8, 31 + wag * 0.6, -34, 6, fur);
    // legs
    if (fly) { limb(-7, -12, -9, -4, -9, 6, 9, suit); limb(7, -12, 9, -4, 8, 8, 9, suit); }
    else { limb(-8, -12, -8, -8, -9, -5, 9, trim); limb(8, -12, 8, -8, 9, -5, 9, trim); }
    // body
    g.beginPath(); g.moveTo(-15, -12); g.quadraticCurveTo(-19, -40, 0, -41); g.quadraticCurveTo(19, -40, 15, -12); g.quadraticCurveTo(0, -5, -15, -12); g.closePath();
    g.fillStyle = suit; g.fill(); g.stroke();
    g.fillStyle = trim; g.beginPath(); g.rect(-7, -27, 14, 9); g.fill(); g.lineWidth = 3; g.stroke(); g.lineWidth = 4;
    // arms
    if (fly) { limb(-13, -31, -28, -30, -37, -46, 8, suit); limb(13, -31, 28, -30, 37, -46, 8, suit); }
    else if (lost) { const w = Math.sin(t * 22) * 8; limb(-13, -31, -28, -34, -32, -46 + w, 8, suit); limb(13, -31, 28, -34, 32, -46 - w, 8, suit); }
    else { limb(-13, -31, -23, -26, -21, -17, 8, suit); limb(13, -31, 23, -26, 21, -17, 8, suit); }
    // head
    g.save(); g.translate(0, -58);
    // helmet: glass bubble with ear points
    const glass = () => {
      g.beginPath(); g.arc(0, 1, 27, 0.75, 2.39); g.lineTo(-26, -10); g.quadraticCurveTo(-28, -37, -20, -37); g.quadraticCurveTo(-13, -36, -7, -26);
      g.quadraticCurveTo(0, -27.5, 7, -26); g.quadraticCurveTo(13, -36, 20, -37); g.quadraticCurveTo(28, -37, 26, -10); g.closePath();
    };
    glass(); g.fillStyle = '#a9dcf5'; g.fill();
    g.fillStyle = fur;
    [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(s * 20, -5); g.lineTo(s * 18, -27); g.lineTo(s * 3, -16); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(s * 15.5, -14); g.lineTo(s * 15.3, -20.5); g.lineTo(s * 10.5, -16.5); g.closePath(); g.fillStyle = '#ff9dbb'; g.fill(); g.fillStyle = fur; });
    g.beginPath(); g.ellipse(0, 0, 21, 18, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = look.face; g.beginPath(); g.ellipse(0, 7, 11, 8, 0, 0, TAU); g.fill();
    g.fillStyle = INK; g.lineWidth = 3;
    if (lost) [-9, 9].forEach((x) => { g.beginPath(); g.moveTo(x - 4, -5); g.lineTo(x + 4, 3); g.moveTo(x + 4, -5); g.lineTo(x - 4, 3); g.stroke(); });
    else if (blink && !fly) [-9, 9].forEach((x) => { g.beginPath(); g.arc(x, -2, 4, 0.2, 2.9); g.stroke(); });
    else [-9, 9].forEach((x) => { g.beginPath(); g.ellipse(x, -2, fly ? 5 : 4, fly ? 6.5 : 5.5, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; circle(g, x + 1.4, -4, 1.9); g.fill(); g.fillStyle = INK; });
    g.fillStyle = '#ff7fa3'; g.beginPath(); g.moveTo(-3, 3.5); g.lineTo(3, 3.5); g.lineTo(0, 6.5); g.closePath(); g.fill();
    g.lineWidth = 2.4; g.beginPath();
    if (fly) { g.ellipse(0, 10, 3.6, 4, 0, 0, TAU); g.fillStyle = '#7a2348'; g.fill(); g.stroke(); }
    else { g.moveTo(-5, 8.5); g.quadraticCurveTo(-2.5, 11, 0, 7.5); g.quadraticCurveTo(2.5, 11, 5, 8.5); g.stroke(); }
    glass(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3.4; g.beginPath(); g.arc(0, 1, 21.5, 3.35, 3.95); g.stroke();
    g.restore();
    // collar
    g.strokeStyle = INK; g.lineWidth = 4; g.fillStyle = trim; g.beginPath(); g.ellipse(0, -38.5, 15, 4.6, 0, 0, TAU); g.fill(); g.stroke();
    g.restore();
  }

  // ---------- icons, centred on (x,y), s = half size ----------
  const icon = {
    sound(g, x, y, s, on) {
      g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 0.17; g.lineCap = g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-0.85, -0.3); g.lineTo(-0.45, -0.3); g.lineTo(0, -0.7); g.lineTo(0, 0.7); g.lineTo(-0.45, 0.3); g.lineTo(-0.85, 0.3); g.closePath(); g.fill();
      if (on) { g.beginPath(); g.arc(0.05, 0, 0.42, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(0.05, 0, 0.78, -0.8, 0.8); g.stroke(); }
      else { g.beginPath(); g.moveTo(0.3, -0.3); g.lineTo(0.85, 0.3); g.moveTo(0.85, -0.3); g.lineTo(0.3, 0.3); g.stroke(); }
      g.restore();
    },
    ad(g, x, y, s) {
      g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = INK; g.beginPath(); g.rect(-1, -0.72, 2, 1.44); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-0.32, -0.42); g.lineTo(0.48, 0); g.lineTo(-0.32, 0.42); g.closePath(); g.fill(); g.restore();
    },
    lock(g, x, y, s) {
      g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 0.24;
      g.beginPath(); g.arc(0, -0.25, 0.42, Math.PI, 0); g.stroke(); g.beginPath(); g.rect(-0.68, -0.22, 1.36, 1.05); g.fill(); g.restore();
    },
    close(g, x, y, s) {
      g.save(); g.translate(x, y); g.strokeStyle = '#fff'; g.lineWidth = s * 0.34; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-s * 0.6, -s * 0.6); g.lineTo(s * 0.6, s * 0.6); g.moveTo(s * 0.6, -s * 0.6); g.lineTo(-s * 0.6, s * 0.6); g.stroke(); g.restore();
    },
    flag(g, x, y, s) { // the score to beat
      g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 0.24; g.strokeStyle = '#fff'; g.fillStyle = '#ff7fa3';
      g.beginPath(); g.moveTo(-0.5, -0.8); g.lineTo(0.85, -0.38); g.lineTo(-0.5, 0.1); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-0.55, -0.85); g.lineTo(-0.55, 0.9); g.stroke(); g.restore();
    },
    send(g, x, y, s) { // a paper plane
      g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = INK; g.beginPath(); g.moveTo(-0.95, -0.1); g.lineTo(0.95, -0.85); g.lineTo(0.35, 0.85); g.lineTo(-0.1, 0.25); g.closePath(); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 0.13; g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.1, 0.22); g.lineTo(0.55, -0.45); g.stroke(); g.restore();
    },
    hand(g, x, y, s) { // a cat paw that taps
      g.save(); g.translate(x, y); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = s * 0.1; g.fillStyle = '#fff';
      g.beginPath(); g.moveTo(-s * 0.42, s * 1.5); g.lineTo(-s * 0.45, s * 0.35); g.bezierCurveTo(-s * 0.75, -s * 0.2, -s * 0.35, -s * 0.6, 0, -s * 0.5);
      g.bezierCurveTo(s * 0.35, -s * 0.6, s * 0.75, -s * 0.2, s * 0.45, s * 0.35); g.lineTo(s * 0.42, s * 1.5); g.closePath(); g.fill(); g.stroke();
      paw(g, 0, s * 0.02, s * 0.5, '#ff9dbb'); g.restore();
    },
  };

  window.Art = { INK, planet, cracks, fish, cat, icon, paw, kinds: Object.keys(paint) };
})();

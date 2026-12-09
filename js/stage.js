/* SHOOT FIRST — procedural stages in the brand palette (brand/tokens.json). 'arena' = the brand duel arena.
 * Rule (Art Direction): the hands corridor (x60-420, y80-175) stays cool & pale; warm colours only above y<80 or on the floor. */
window.HC = window.HC || {};
(function (HC) {
  const U = HC.U, W = HC.W, H = HC.H;
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const FLOOR = 176; HC.FLOOR = FLOOR;
  const INK = '#401931', INK2 = '#8E5262';
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function vgrad(c, x, y, w, h, cols) {
    const n = cols.length - 1;
    for (let j = 0; j < h; j++) {
      const t = j / Math.max(1, h - 1) * n, i = Math.min(n - 1, Math.floor(t)), f = t - i;
      for (let xi = 0; xi < w; xi++) { c.fillStyle = f > BAYER[(y + j) & 3][(x + xi) & 3] / 16 ? cols[i + 1] : cols[i]; c.fillRect(x + xi, y + j, 1, 1); }
    }
  }
  function dither(c, x, y, w, h, color, level) { c.fillStyle = color; const th = level * 16; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (BAYER[(y + j) & 3][(x + i) & 3] < th) c.fillRect(x + i, y + j, 1, 1); }
  function box(c, x, y, w, h, fill, outline) { if (outline) { c.fillStyle = outline; c.fillRect(x - 1, y - 1, w + 2, h + 2); } c.fillStyle = fill; c.fillRect(x, y, w, h); }
  function cloud(c, x, y, s) {
    const parts = [[0, 4, 10], [8, 0, 12], [18, 3, 10], [26, 5, 8]];
    for (const p of parts) HC.Px.disc(c, x + p[0] * s, y + p[1] * s + 2, p[2] * s * 0.6, '#D6E0F2');
    for (const p of parts) HC.Px.disc(c, x + p[0] * s, y + p[1] * s, p[2] * s * 0.6, '#FFFCF4');
  }
  function floorGrid(c, top, base, line, vx, step, alt) {
    c.fillStyle = base; c.fillRect(0, top, W, H - top);
    if (alt) dither(c, 0, top, W, H - top, alt, 0.12);
    c.fillStyle = INK; c.fillRect(0, top, W, 1);
    let y = top + 3, g = 3; c.fillStyle = line;
    while (y < H) { for (let x = 0; x < W; x += 2) c.fillRect(x + (Math.round(y) & 1), Math.round(y), 1, 1); y += g; g *= 1.5; }
    for (let i = -12; i <= 12; i++) HC.Px.line(c, vx + i * 6, top + 1, vx + i * (step || 50), H, line, 1);
  }
  function crowdRow(r, y, color, n, size, x0, x1) {
    const people = []; for (let i = 0; i < n; i++) people.push({ x: Math.floor(x0 + r() * (x1 - x0)), s: size * (0.8 + r() * 0.4), ph: r() * 6, arm: r() < 0.4 });
    return { y, color, people };
  }
  function drawCrowd(ctx, row, t, hype) {
    for (const p of row.people) {
      const jump = Math.max(0, Math.sin(t * (5 + hype * 6) + p.ph)) * (0.6 + hype * 3);
      const x = p.x, y = Math.round(row.y - jump), s = p.s;
      HC.Px.disc(ctx, x, y - s * 2.2, s * 0.8, row.color);
      ctx.fillStyle = row.color; ctx.fillRect(Math.round(x - s), Math.round(y - s * 1.4), Math.round(s * 2), Math.round(s * 2.4));
      if (p.arm && (hype > 0.3 || Math.sin(t * 2 + p.ph) > 0.7)) ctx.fillRect(Math.round(x + s * 0.6), Math.round(y - s * 3.2), 2, Math.round(s * 1.8));
    }
  }
  function sparkle(ctx, x, y, s, col) { ctx.fillStyle = col; ctx.fillRect(x, y - s, 1, s * 2 + 1); ctx.fillRect(x - s, y, s * 2 + 1, 1); }

  const THEMES = {
    arena: { name: 'ARENA DEL PUÑO' }, barrio: { name: 'EL BARRIO' }, callejon: { name: 'CALLEJÓN' }, dojo: { name: 'DOJO' },
    penthouse: { name: 'PENTHOUSE' }, castillo: { name: 'CASTILLO' }, hangar: { name: 'HANGAR' }, cosmos: { name: 'COSMOS' },
  };

  class Stage {
    constructor(theme) {
      this.theme = THEMES[theme] ? theme : 'arena'; this.info = THEMES[this.theme];
      this.bg = HC.makeCanvas(W, H); this.t = 0; this.hype = 0; this.flash = 0; this.showSign = false;
      this.anim = { clouds: [], crowd: [], stars: [] };
      this.build();
    }
    excite(a) { this.hype = Math.min(1, this.hype + a); }
    build() {
      const c = this.bg.getContext('2d'), r = rng(this.theme.length * 7919 + 13), A = this.anim;
      const daySky = () => vgrad(c, 0, 0, W, FLOOR, ['#FBF5E7', '#F6EFEC', '#E6E6F3', '#D6E0F2']);
      for (let i = 0; i < 4; i++) A.clouds.push({ x: r() * W, y: 6 + r() * 40, s: 0.6 + r() * 0.6, v: 2 + r() * 4 });
      switch (this.theme) {
        case 'arena': {
          // brand arena (brand/mockup-gameplay.png): warm cream canvas, pastel speedlines converging on the clash
          c.fillStyle = '#FBF5E7'; c.fillRect(0, 0, W, H);
          const ST = ['#B1C6E6', '#A9DDDF', '#A9E2D1', '#D9AAD7', '#E8A6D1', '#FED892'];
          for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
            const y0 = 22 + i * 24 + Math.floor(r() * 10), th = 8 + Math.floor(r() * 9), col = ST[(i + (side > 0 ? 2 : 0)) % ST.length];
            const x0 = side < 0 ? -10 : W + 10, x1 = 240 + side * (64 + r() * 30), y1 = 120 + (y0 - 120) * 0.12;
            const steps = Math.abs(x1 - x0);
            for (let k = 0; k < steps; k++) {
              const f = k / steps, x = Math.round(x0 + (x1 - x0) * f), y = y0 + (y1 - y0) * f, w = Math.max(1, Math.round(th * (1 - f * 0.92)));
              if (f > 0.7 && BAYER[k & 3][(Math.round(y)) & 3] / 16 < (f - 0.7) / 0.3) continue;   // dithered fade toward the clash
              c.fillStyle = col; c.fillRect(x, Math.round(y - w / 2), 1, w);
            }
          }
          floorGrid(c, FLOOR, '#FBF5E7', '#EADFCB', 240, 54);
          c.fillStyle = '#E0CCBC'; for (let a2 = 0; a2 < 360; a2 += 0.5) { const x = 240 + Math.cos(a2 / 57.3) * 170, y = FLOOR + 36 + Math.sin(a2 / 57.3) * 22; c.fillRect(Math.round(x), Math.round(y), 2, 1); }
          A.signAt = [240, 66]; A.signText = 'ARENA DEL PUÑO';
          for (let i = 0; i < 9; i++) A.stars.push({ x: Math.floor(16 + r() * (W - 32)), y: Math.floor(52 + r() * 110), p: r() * 6, s: r() < 0.4 ? 3 : 2, col: ['#FEC951', '#FE786E', '#6FBFB9', '#E8A6D1'][i % 4] });
          break;
        }
        case 'barrio': {
          daySky();
          let x = -4;
          while (x < W) {
            const w = 50 + Math.floor(r() * 40), top = 34 + Math.floor(r() * 30);
            c.fillStyle = INK; c.fillRect(x - 1, top - 1, w + 2, FLOOR - top + 1);
            c.fillStyle = r() < 0.5 ? '#A9E2D1' : '#C4E7E2'; c.fillRect(x, top + 8, w, FLOOR - top - 8);
            c.fillStyle = '#FE786E'; c.fillRect(x, top, w, 8); c.fillStyle = '#BF4961'; c.fillRect(x, top + 7, w, 1);
            for (let wy = top + 16; wy < FLOOR - 14; wy += 18) for (let wx = x + 6; wx < x + w - 10; wx += 16) { box(c, wx, wy, 9, 11, '#FFFCF4', INK); c.fillStyle = '#DCE5F3'; c.fillRect(wx, wy + 6, 9, 5); }
            x += w + 2;
          }
          HC.Px.line(c, 0, 30, W, 44, INK, 1); HC.Px.line(c, 0, 50, W, 38, INK2, 1);
          box(c, 300, 41, 5, 4, '#FE786E', INK); box(c, 308, 42, 5, 4, '#FFFCF4', INK);
          box(c, 30, 66, 90, 13, '#FED160', INK);
          A.signAt = [75, 69]; A.signText = 'COLMADO'; A.signAlways = true;
          floorGrid(c, FLOOR, '#E6DFE8', '#CFC3D6', 240, 58);
          for (let i = 0; i < 6; i++) { c.fillStyle = '#FFFCF4'; c.fillRect(24 + i * 14, FLOOR + 40, 9, 30); }
          break;
        }
        case 'callejon': {
          vgrad(c, 0, 0, W, 30, ['#FBF5E7', '#F3E6EE']);
          c.fillStyle = '#E8CFE0'; c.fillRect(0, 22, W, FLOOR - 22);
          c.fillStyle = '#D6B2CC';
          for (let y = 22; y < FLOOR; y += 8) { c.fillRect(0, y, W, 1); const off = ((y - 22) / 8) % 2 ? 8 : 0; for (let x = off; x < W; x += 16) c.fillRect(x, y, 1, 8); }
          const gcols = ['#FE9F81', '#6FBFB9', '#D9AAD7', '#FEC951', '#6FBFB9'];
          for (let i = 0; i < 10; i++) { const gx = r() * W, gy = r() < 0.5 ? 30 + r() * 40 : 154 + r() * 16, col = gcols[i % 5]; for (let k = 0; k < 5; k++) HC.Px.disc(c, gx + (r() - .5) * 36, gy + (r() - .5) * 10, 2 + r() * 4, col); }
          c.fillStyle = INK; c.fillRect(20, 30, 110, 2); c.fillRect(20, 62, 110, 2); for (let x = 20; x < 130; x += 7) { c.fillRect(x, 22, 1, 10); c.fillRect(x, 54, 1, 10); } HC.Px.line(c, 30, 32, 120, 62, INK, 1);
          box(c, 392, 148, 70, 28, '#6FBFB9', INK); c.fillStyle = '#50A0A2'; c.fillRect(392, 148, 70, 4);
          A.signAt = [300, 40]; A.signText = 'ARTE O NADA';
          floorGrid(c, FLOOR, '#F1E8EE', '#DCC8D6', 240, 44);
          dither(c, 150, FLOOR + 30, 90, 8, '#B1C6E6', 0.5);
          break;
        }
        case 'dojo': {
          c.fillStyle = '#FFFCF4'; c.fillRect(0, 0, W, FLOOR);
          vgrad(c, 140, 30, 200, 120, ['#E6EEF7', '#D3ECE8']);
          c.fillStyle = '#C9EEE3'; c.fillRect(140, 120, 200, 30); HC.Px.disc(c, 200, 120, 18, '#A9E2D1'); HC.Px.disc(c, 290, 124, 14, '#A9E2D1');
          c.fillStyle = INK;
          for (let x = 0; x < W; x += 20) if (x < 140 || x > 340) c.fillRect(x, 26, 1, FLOOR - 26);
          for (let y = 26; y < FLOOR; y += 22) { c.fillRect(0, y, 140, 1); c.fillRect(340, y, 140, 1); }
          for (const px of [0, 130, 340, 468]) { box(c, px, 0, 12, FLOOR, '#E0A860', INK); c.fillStyle = '#C08440'; c.fillRect(px + 9, 0, 3, FLOOR); }
          box(c, 0, 14, W, 12, '#E0A860', INK); box(c, 0, 150, W, 8, '#E0A860', INK);
          box(c, 222, 56, 36, 40, '#FFEED1', INK); c.fillStyle = '#BF4961'; c.fillRect(222, 56, 36, 4); c.fillRect(222, 92, 36, 4);
          A.signAt = [240, 72]; A.signText = 'PUÑO'; A.signAlways = true; A.signCol = '#BF4961';
          floorGrid(c, FLOOR, '#F6E6B8', '#E2C98E', 240, 60);
          break;
        }
        case 'penthouse': {
          vgrad(c, 0, 0, W, FLOOR, ['#FCCC92', '#F7B7A6', '#E8A6D1', '#C9BDE6']);
          let x = 0; while (x < W) { const w = 16 + Math.floor(r() * 26), h = 30 + Math.floor(r() * 70); c.fillStyle = '#A592D0'; c.fillRect(x, 150 - h, w, h); c.fillStyle = '#C4B4E6'; for (let wy = 150 - h + 4; wy < 146; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (r() < 0.4) c.fillRect(wx, wy, 2, 2); x += w + 2; }
          c.fillStyle = INK; for (let x2 = 0; x2 < W; x2 += 96) c.fillRect(x2, 0, 3, 150); c.fillRect(0, 0, W, 3);
          c.fillStyle = '#FFFCF4'; c.fillRect(0, 150, W, 2); c.fillStyle = INK; c.fillRect(0, 152, W, 1);
          dither(c, 0, 153, W, 23, '#FFFCF4', 0.25);
          box(c, 14, 148, 20, 28, '#FE786E', INK); for (let i = 0; i < 5; i++) HC.Px.line(c, 24, 148, 24 + Math.cos(-2.6 + i * 0.5) * 22, 120 + Math.sin(-2.6 + i * 0.5) * 18, '#6FBFB9', 2);
          floorGrid(c, FLOOR, '#FAF3F4', '#E6D6E4', 240, 56);
          for (let i = 0; i < 8; i++) HC.Px.line(c, r() * W, FLOOR + 4 + r() * 80, r() * W, FLOOR + 4 + r() * 80, '#E8A6D1', 1);
          break;
        }
        case 'castillo': {
          daySky();
          c.fillStyle = '#B8C4E0'; c.fillRect(0, 60, W, FLOOR - 60);
          c.fillStyle = '#9DAACB'; for (let y = 60; y < FLOOR; y += 10) { c.fillRect(0, y, W, 1); const off = ((y - 60) / 10) % 2 ? 10 : 0; for (let x = off; x < W; x += 20) c.fillRect(x, y, 1, 10); }
          c.fillStyle = INK; c.fillRect(0, 59, W, 1);
          for (let x = 0; x < W; x += 24) box(c, x + 2, 46, 14, 14, '#B8C4E0', INK);
          for (const bx of [90, 360]) { box(c, bx, 62, 26, 18, '#FE786E', INK); c.fillStyle = '#FEC951'; c.fillRect(bx + 10, 66, 6, 8); }
          for (let i = 0; i < 40; i++) { c.fillStyle = r() < 0.5 ? '#6FBFB9' : '#50A0A2'; c.fillRect(Math.floor(r() * 50), 60 + Math.floor(r() * 110), 3, 2); c.fillRect(430 + Math.floor(r() * 50), 60 + Math.floor(r() * 110), 3, 2); }
          floorGrid(c, FLOOR, '#D4DAEA', '#B0BAD4', 240, 48);
          break;
        }
        case 'hangar': {
          c.fillStyle = '#DDE6F2'; c.fillRect(0, 0, W, FLOOR);
          c.fillStyle = '#B8C4E0'; for (let x = 0; x < W; x += 40) c.fillRect(x, 0, 1, FLOOR); for (let y = 0; y < FLOOR; y += 32) c.fillRect(0, y, W, 1);
          for (const ex of [0, 440]) { box(c, ex, 0, 40, FLOOR, '#FEC951', null); for (let y = -20; y < FLOOR; y += 12) HC.Px.line(c, ex, y, ex + 39, y + 12, INK, 3); c.fillStyle = INK; c.fillRect(ex === 0 ? 40 : 439, 0, 1, FLOOR); }
          box(c, 190, 12, 100, 44, '#FFFCF4', INK); A.monitor = [190, 12, 100, 44];
          box(c, 50, 140, 36, 36, '#FE9F81', INK); HC.Px.line(c, 50, 140, 86, 176, INK, 1); HC.Px.line(c, 86, 140, 50, 176, INK, 1);
          floorGrid(c, FLOOR, '#F4F8FC', '#C8D6E8', 240, 34);
          c.fillStyle = '#6FBFB9'; c.fillRect(0, FLOOR + 30, W, 1); c.fillRect(0, FLOOR + 60, W, 1);
          break;
        }
        case 'cosmos': {
          vgrad(c, 0, 0, W, FLOOR, ['#C9D6F0', '#D9C6EC', '#F2C2DC', '#D2C2EC']);
          dither(c, 0, 84, W, 92, '#B49EF0', 0.25); c.fillStyle = '#9C86F0'; c.fillRect(0, 84, W, 1);
          HC.Px.disc(c, 446, 72, 19, INK); HC.Px.disc(c, 446, 72, 18, '#FED892'); HC.Px.disc(c, 441, 67, 7, '#FFF8E6');
          c.fillStyle = INK; for (let a = 0; a < 360; a++) { const x = 446 + Math.cos(a / 57.3) * 32, y = 72 + Math.sin(a / 57.3) * 6; if (!(y < 72 && Math.abs(x - 446) < 19)) c.fillRect(Math.round(x), Math.round(y), 1, 1); }
          for (const rk of [[16, 66, 12], [36, 150, 8]]) { box(c, rk[0], rk[1], rk[2] * 2, rk[2], '#B8B4CC', INK); c.fillStyle = '#8B86A6'; c.fillRect(rk[0], rk[1] + rk[2] - 3, rk[2] * 2, 3); }
          for (let i = 0; i < 40; i++) A.stars.push({ x: Math.floor(r() * W), y: Math.floor(r() * FLOOR), p: r() * 6, s: r() < 0.2 ? 2 : 1 });
          floorGrid(c, FLOOR, '#F4F2FF', '#B49EF0', 240, 44, '#E8E0FF');
          break;
        }
      }
    }
    update(dt) {
      this.t += dt; this.hype = Math.max(0, this.hype - dt * 0.6);
      for (const cl of this.anim.clouds) { cl.x += cl.v * dt; if (cl.x > W + 40) cl.x = -60; }
    }
    draw(ctx) {
      const t = this.t, A = this.anim;
      ctx.drawImage(this.bg, 0, 0);
      const skyTop = { barrio: 30, castillo: 44, callejon: 20 }[this.theme];
      if (skyTop) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, skyTop); ctx.clip(); for (const cl of A.clouds) cloud(ctx, Math.round(cl.x), Math.round(cl.y * skyTop / 46), cl.s); ctx.restore(); }
      if (A.skyRays && HC.UI) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 50); ctx.clip(); HC.UI.rays(ctx, 240, 30, t, { n: 10, spread: 22, gap: 90 }); ctx.restore(); }
      for (const s of A.stars) { const tw = Math.sin(t * 2.5 + s.p * 5); if (tw > 0) { if (s.col && HC.UI) HC.UI.sparkle(ctx, s.x, s.y, tw > 0.6 ? s.s : s.s - 1, s.col); else sparkle(ctx, s.x, s.y, s.s, tw > 0.8 ? '#FFFCF4' : '#8E5262'); } }
      if (A.monitor) { const [mx, my, mw, mh] = A.monitor; ctx.fillStyle = '#6FBFB9'; for (let i = 0; i < mw - 6; i += 2) { const v = Math.sin(t * 3 + i * 0.25) * 8 + Math.sin(t * 7 + i * 0.1) * 4; ctx.fillRect(mx + 3 + i, Math.round(my + mh / 2 + v), 1, 1); } }
      if (A.jumbo && HC.UI) {
        ctx.save(); ctx.beginPath(); ctx.rect(180, 12, 120, 32); ctx.clip();
        const mv = ['rock', 'paper', 'scissors'], off = Math.floor(t * 12) % 24;
        for (let i = -1; i < 7; i++) { const m = mv[(i + 30) % 3]; HC.UI.glyph(ctx, m, 182 + i * 24 - off + 24, 24, HC.MOVE_COL[m], null); }
        ctx.restore();
      }
      for (const row of A.crowd) drawCrowd(ctx, row, t, this.hype);
      if (A.signText && (this.showSign || A.signAlways) && HC.Font) HC.Font.draw(ctx, A.signText, A.signAt[0], A.signAt[1], { align: 'center', color: A.signCol || '#401931' });
    }
  }
  HC.Stage = Stage; HC.STAGE_THEMES = THEMES;
})(window.HC);

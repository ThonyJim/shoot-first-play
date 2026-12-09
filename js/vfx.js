/* SHOOT FIRST! — pixel VFX: particles, rings, slashes, lightning, flares, popups. All crisp (fillRect spans). */
window.HC = window.HC || {};
(function (HC) {
  const U = HC.U;
  const P = []; // particles
  const FX = []; // shaped effects

  // ---------- pixel primitives ----------
  const Px = HC.Px = {
    disc(ctx, cx, cy, r, color) {
      cx = Math.round(cx); cy = Math.round(cy); if (r < 0.5) { ctx.fillStyle = color; ctx.fillRect(cx, cy, 1, 1); return; }
      ctx.fillStyle = color; const rr = r * r;
      for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) { const w = Math.floor(Math.sqrt(Math.max(0, rr - y * y))); if (w <= 0 && Math.abs(y) > r - 0.5) continue; ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1); }
    },
    ring(ctx, cx, cy, r, th, color) {
      cx = Math.round(cx); cy = Math.round(cy); ctx.fillStyle = color;
      const ro = r, ri = Math.max(0, r - th), ro2 = ro * ro, ri2 = ri * ri;
      for (let y = -Math.ceil(ro); y <= Math.ceil(ro); y++) {
        const yo = Math.sqrt(Math.max(0, ro2 - y * y)), yi = y * y < ri2 ? Math.sqrt(ri2 - y * y) : -1;
        const a = Math.floor(yo); if (yo <= 0) continue;
        if (yi < 0) ctx.fillRect(cx - a, cy + y, a * 2 + 1, 1);
        else { const b = Math.ceil(yi); ctx.fillRect(cx - a, cy + y, a - b + 1, 1); ctx.fillRect(cx + b, cy + y, a - b + 1, 1); }
      }
    },
    line(ctx, x0, y0, x1, y1, color, w) {
      ctx.fillStyle = color; w = w || 1;
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy, g = 0;
      const o = Math.floor(w / 2);
      while (g++ < 2000) { ctx.fillRect(x0 - o, y0 - o, w, w); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
    },
    rect(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
    // dithered alpha rectangle (pixel look transparency) — cached 4x4 patterns
    ditherRect(ctx, x, y, w, h, color, level) {
      const pat = patternFor(ctx, color, level); if (!pat) return;
      ctx.fillStyle = pat; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    },
  };

  const M4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const patCache = new Map(), discCache = new Map();
  function patternFor(ctx, color, level) {
    const lv = Math.max(0, Math.min(16, Math.round(level * 16))); if (!lv) return null;
    const key = color + '|' + lv; let p = patCache.get(key);
    if (!p) { const c = HC.makeCanvas(4, 4), x = c.getContext('2d'); x.fillStyle = color; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (M4[j][i] < lv) x.fillRect(i, j, 1, 1); p = ctx.createPattern(c, 'repeat'); patCache.set(key, p); }
    return p;
  }
  HC.Px.pattern = patternFor;

  // ---------- particles ----------
  function add(o) { P.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, life: 1, t: 0, size: 1, color: '#fff', kind: 'px', add: false }, o)); }

  const VFX = HC.VFX = {
    P, FX,
    clear() { P.length = 0; FX.length = 0; },
    spark(x, y, n, opt) {
      opt = opt || {};
      const cols = opt.colors || ['#FEC951', '#FFFCD2', '#FE9F81', '#FED160'];
      for (let i = 0; i < n; i++) {
        const a = (opt.dir != null ? opt.dir : U.rand(0, Math.PI * 2)) + U.rand(-1, 1) * (opt.spread != null ? opt.spread : Math.PI);
        const sp = U.rand(opt.min || 60, opt.max || 260);
        add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: opt.g != null ? opt.g : 380, drag: 2.2, life: U.rand(0.25, opt.life || 0.7), color: U.pick(cols), kind: 'streak', size: U.pick([1, 1, 2]), add: true });
      }
    },
    dust(x, y, n, opt) {
      opt = opt || {};
      const cols = opt.colors || ['#FFFCF4', '#F5EAD4', '#E8DCCB'];
      for (let i = 0; i < n; i++) {
        const dir = opt.dir != null ? opt.dir : U.pick([-1, 1]);
        add({ x: x + U.rand(-8, 8), y: y + U.rand(-2, 2), vx: dir * U.rand(20, opt.speed || 140) * (opt.dir == null ? 1 : 1), vy: -U.rand(5, 50), g: -10, drag: 3, life: U.rand(0.5, 1.1), size: U.rand(3, opt.size || 7), color: U.pick(cols), kind: 'puff' });
      }
    },
    debris(x, y, n, opt) {
      opt = opt || {};
      const cols = opt.colors || ['#CCB698', '#B0808A', '#FFFCF4'];
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + U.rand(-1.3, 1.3);
        const sp = U.rand(80, opt.speed || 220);
        add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 600, drag: 0.5, life: U.rand(0.5, 1.2), size: U.randi(1, 3), color: U.pick(cols), kind: 'chunk', bounce: opt.floor || null });
      }
    },
    shards(x, y, n, opt) {
      opt = opt || {};
      const cols = opt.colors || ['#D7D8DD', '#B4BBC3', '#8E5262'];
      for (let i = 0; i < n; i++) {
        const a = (opt.dir || 0) + U.rand(-1.2, 1.2);
        const sp = U.rand(100, 300);
        add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, g: 520, drag: 0.8, life: U.rand(0.6, 1.2), size: U.randi(2, 4), color: U.pick(cols), kind: 'shard', rot: U.rand(0, 6), vr: U.rand(-20, 20) });
      }
    },
    confetti(x, y, n, opt) {
      opt = opt || {};
      const cols = opt.colors || ['#FE786E', '#FEC951', '#FED160', '#A9E2D1', '#6FBFB9', '#D9AAD7', '#E8A6D1', '#B1C6E6'];
      for (let i = 0; i < n; i++) {
        const a = (opt.dir != null ? opt.dir : -Math.PI / 2) + U.rand(-1, 1) * (opt.spread || 1.2);
        const sp = U.rand(80, opt.speed || 300);
        add({ x: x + U.rand(-4, 4), y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 160, drag: 2.5, life: U.rand(1.2, 2.6), size: U.randi(2, 3), color: U.pick(cols), kind: 'confetti', ph: U.rand(0, 6) });
      }
    },
    paperBits(x, y, n) { VFX.confetti(x, y, n, { colors: ['#FFFCF4', '#FFF6D6', '#F5EAD4', '#E0CCBC'], dir: 0, spread: 3, speed: 200 }); },
    motes(x, y, w, h, n, color) { for (let i = 0; i < n; i++) add({ x: x + U.rand(0, w), y: y + U.rand(0, h), vx: U.rand(-6, 6), vy: U.rand(-14, -4), g: 0, life: U.rand(1.5, 3), color: color || '#FEC951', kind: 'mote', size: 1, add: true }); },
    embers(x, y, n, color) { for (let i = 0; i < n; i++) add({ x: x + U.rand(-10, 10), y: y + U.rand(-10, 10), vx: U.rand(-30, 30), vy: U.rand(-90, -30), g: -20, drag: 1, life: U.rand(0.4, 1), color: color || U.pick(['#FEC951', '#FE9F81', '#FFFCD2']), kind: 'mote', size: U.pick([1, 2]), add: true }); },
    smoke(x, y, n, color) { for (let i = 0; i < n; i++) add({ x: x + U.rand(-6, 6), y: y + U.rand(-4, 4), vx: U.rand(-10, 10), vy: U.rand(-40, -15), g: -8, drag: 1.2, life: U.rand(0.8, 1.6), size: U.rand(3, 6), color: color || '#D9C9D6', kind: 'puff' }); },
    // speed lines (horizontal streaks) moving in a direction
    speedLines(y0, y1, dir, n, color) { for (let i = 0; i < n; i++) add({ x: dir > 0 ? U.rand(-120, 200) : U.rand(280, 600), y: U.rand(y0, y1), vx: dir * U.rand(500, 900), vy: 0, life: U.rand(0.15, 0.35), color: color || '#ffffff', kind: 'line', len: U.rand(20, 60), add: true }); },

    // ---------- shaped effects ----------
    ring(x, y, opt) { FX.push(Object.assign({ type: 'ring', x, y, t: 0, dur: 0.45, r0: 4, r1: 90, th: 4, color: '#FFFCF4', color2: null, ease: HC.Ease.outCubic }, opt)); },
    flare(x, y, opt) { FX.push(Object.assign({ type: 'flare', x, y, t: 0, dur: 0.35, r: 40, spikes: 10, color: '#FEC951', core: '#FFFCD2', rot: U.rand(0, 6) }, opt)); },
    slash(x0, y0, x1, y1, opt) { FX.push(Object.assign({ type: 'slash', x0, y0, x1, y1, t: 0, dur: 0.42, w: 7, color: '#FFFCF4', glow: '#6FBFB9', bend: 18 }, opt)); },
    lightning(x0, y0, x1, y1, opt) { FX.push(Object.assign({ type: 'bolt', x0, y0, x1, y1, t: 0, dur: 0.25, color: '#FFFCF4', glow: '#A9DDDF', jag: 10, regen: 0.05, pts: null, rt: 0 }, opt)); },
    orb(x, y, opt) { FX.push(Object.assign({ type: 'orb', x, y, t: 0, dur: 1, r: 10, color: '#A9DDDF', core: '#FFFCF4' }, opt)); },
    glow(x, y, opt) { FX.push(Object.assign({ type: 'glow', x, y, t: 0, dur: 0.5, r: 30, color: '#FEC951', a: 0.5 }, opt)); },
    chip(str, x0, y0, x1, y1, opt) { const o = Object.assign({ type: 'chip', str, x0, y0, x1, y1, x: x0, y: y0, t: 0, dur: 0.35, color: '#FEC951' }, opt); FX.push(o); return o; },
    text(str, x, y, opt) { const o = Object.assign({ type: 'text', str, x, y, t: 0, dur: 1.2, scale: 4, color: '#FFFCF4', outline: '#401931', shadow: '#3C1831', pop: true, shake: 0, vy: 0, layer: 'top' }, opt); FX.push(o); return o; },
    clearText(str) { for (let i = FX.length - 1; i >= 0; i--) if (FX[i].type === 'text' && (!str || FX[i].str === str)) FX.splice(i, 1); },
    impactFrame(opt) { if (HC.Save && HC.Save.data.settings.reduceFlash) return; FX.push(Object.assign({ type: 'iframe', t: 0, t0: HC.Time.t, dur: 0.034, color: '#ffffff', inv: true }, opt)); },
    shockwaveFloor(x, y, opt) { FX.push(Object.assign({ type: 'floorwave', x, y, t: 0, dur: 0.5, w: 120, color: '#c0cbdc' }, opt)); },

    update(dt) {
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.t += dt;
        if (p.t >= p.life) { P.splice(i, 1); continue; }
        p.vx *= Math.max(0, 1 - p.drag * dt); p.vy *= Math.max(0, 1 - p.drag * dt); p.vy += p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.bounce && p.y > p.bounce) { p.y = p.bounce; p.vy *= -0.35; p.vx *= 0.6; }
        if (p.vr) p.rot += p.vr * dt;
      }
      for (let i = FX.length - 1; i >= 0; i--) { const f = FX[i]; f.t += dt; if (f.vy) f.y += f.vy * dt; if (f.type === 'iframe' ? HC.Time.t - f.t0 >= f.dur : f.t >= f.dur) FX.splice(i, 1); }
    },

    draw(ctx, layer) {
      layer = layer || 'world';
      if (layer === 'world') {
        for (const f of FX) if (f.type !== 'text' && f.type !== 'iframe') drawFX(ctx, f);
        for (const p of P) drawP(ctx, p);
      } else if (layer === 'top') {
        for (const f of FX) if (f.type === 'text') drawText(ctx, f);
        for (const f of FX) if (f.type === 'chip') { const e = HC.Ease.inOutCubic(Math.min(1, f.t / f.dur)); const x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e - Math.sin(e * Math.PI) * 30; if (HC.UI) { HC.UI.panel(ctx, Math.round(x - 12), Math.round(y - 6), 24, 13, { fill: f.color, shadow: 1 }); HC.Font.draw(ctx, f.str, Math.round(x), Math.round(y - 3), { align: 'center', color: '#401931' }); } }
      } else if (layer === 'iframe') {
        for (const f of FX) if (f.type === 'iframe' && HC.Time.t - f.t0 < f.dur) { ctx.fillStyle = f.color; ctx.globalCompositeOperation = f.inv ? 'difference' : 'source-over'; ctx.fillRect(0, 0, HC.W, HC.H); ctx.globalCompositeOperation = 'source-over'; }
      }
    },
  };

  function drawP(ctx, p) {
    const k = p.t / p.life, x = Math.round(p.x), y = Math.round(p.y);
    switch (p.kind) {
      case 'streak': {
        const len = Math.min(6, Math.hypot(p.vx, p.vy) * 0.02);
        const a = Math.atan2(p.vy, p.vx);
        Px.line(ctx, x, y, x - Math.cos(a) * len, y - Math.sin(a) * len, '#401931', p.size + 2);
        Px.line(ctx, x, y, x - Math.cos(a) * len, y - Math.sin(a) * len, p.color, p.size);
        break;
      }
      case 'puff': {
        const r = p.size * (0.6 + k * 1.2);
        ctx.globalAlpha = 1;
        if (k < 0.75) { Px.disc(ctx, x, y + 1, r + 1, '#401931'); Px.disc(ctx, x, y, r, p.color); }
        else { const lvl = 1 - (k - 0.75) / 0.25; ditherDisc(ctx, x, y, r, p.color, lvl); }
        break;
      }
      case 'chunk': ctx.fillStyle = '#401931'; ctx.fillRect(x - 1, y - 1, p.size + 2, p.size + 2); ctx.fillStyle = p.color; ctx.fillRect(x, y, p.size, p.size); break;
      case 'shard': {
        ctx.fillStyle = p.color; const s = p.size, c = Math.cos(p.rot), sn = Math.sin(p.rot);
        for (let i = -s; i <= s; i++) ctx.fillRect(Math.round(x + c * i), Math.round(y + sn * i * 0.5), 1, 1);
        break;
      }
      case 'confetti': {
        ctx.fillStyle = p.color; const w = Math.abs(Math.sin(p.t * 9 + p.ph)) > 0.5 ? p.size : 1;
        if (k > 0.85 && (Math.floor(p.t * 30) & 1)) break;
        ctx.fillStyle = '#401931'; ctx.fillRect(x - 1, y - 1, w + 2, p.size + 2); ctx.fillStyle = p.color; ctx.fillRect(x, y, w, p.size); break;
      }
      case 'mote': { if (k > 0.7 && (Math.floor(p.t * 20) & 1)) break; ctx.fillStyle = '#401931'; ctx.fillRect(x - 1, y - 1, p.size + 2, p.size + 2); ctx.fillStyle = p.color; ctx.fillRect(x, y, p.size, p.size); break; }
      case 'line': { ctx.fillStyle = p.color === '#ffffff' || p.color === '#FFFFFF' ? '#401931' : p.color; ctx.globalAlpha = 1 - k; ctx.fillRect(Math.round(p.x - (p.vx > 0 ? p.len : 0)), y, Math.round(p.len), 1); ctx.globalAlpha = 1; break; }
      default: ctx.fillStyle = p.color; ctx.fillRect(x, y, p.size, p.size);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function ditherDisc(ctx, cx, cy, r, color, lvl) {
    const lv = Math.max(0, Math.min(16, Math.round(lvl * 16))); if (!lv || r < 0.5) return;
    const R = Math.ceil(r), key = color + '|' + Math.round(r * 2) + '|' + lv;
    let c = discCache.get(key);
    if (!c) {
      if (discCache.size > 400) discCache.clear();
      c = HC.makeCanvas(R * 2 + 1, R * 2 + 1); const x = c.getContext('2d'); x.fillStyle = color;
      for (let y = -R; y <= R; y++) for (let xx = -R; xx <= R; xx++) if (xx * xx + y * y <= r * r && M4[(y + 64) & 3][(xx + 64) & 3] < lv) x.fillRect(xx + R, y + R, 1, 1);
      discCache.set(key, c);
    }
    cx = Math.round(cx); cy = Math.round(cy);
    ctx.drawImage(c, cx - R, cy - R);
  }
  HC.Px.ditherDisc = ditherDisc;

  function drawFX(ctx, f) {
    const k = Math.min(1, f.t / f.dur);
    switch (f.type) {
      case 'ring': {
        const e = f.ease(k), r = f.r0 + (f.r1 - f.r0) * e, th = Math.max(1, f.th * (1 - k * 0.8));
        if (k > 0.8 && (Math.floor(f.t * 40) & 1)) break;
        Px.ring(ctx, f.x, f.y, r + 1, th + 2, '#401931');
        Px.ring(ctx, f.x, f.y, r, th, f.color);
        break;
      }
      case 'flare': {
        const e = HC.Ease.outBack(Math.min(1, k * 1.6)), r = f.r * 0.75 * e * (1 - Math.max(0, k - 0.6) * 2.2);
        if (r > 2 && HC.UI) {
          const np = Math.max(8, Math.floor(f.spikes / 1.2));
          HC.UI.burst(ctx, f.x, f.y, r * 0.45, r, np, f.color, f.rot + k * 0.5, '#401931');
          HC.UI.burst(ctx, f.x, f.y, r * 0.3, r * 0.66, np, '#FFEEB1', f.rot + k * 0.5 + 0.25, null);
          HC.Px.disc(ctx, f.x, f.y, r * 0.24, '#FFF8E6');
        }
        break;
      }
      case 'slash': {
        // crescent: series of discs along a bent path, growing then retracting
        const grow = Math.min(1, k / 0.25), fade = k < 0.4 ? 1 : 1 - (k - 0.4) / 0.6;
        const N = 40, mx = (f.x0 + f.x1) / 2, my = (f.y0 + f.y1) / 2, dx = f.x1 - f.x0, dy = f.y1 - f.y0, L = Math.hypot(dx, dy);
        const nx = -dy / L, ny = dx / L;
        const tail = k < 0.4 ? 0 : (k - 0.4) / 0.6;
        for (let pass = -1; pass < 2; pass++) {
          for (let i = 0; i <= N; i++) {
            const t = i / N; if (t > grow || t < tail) continue;
            const b = Math.sin(t * Math.PI);
            const x = f.x0 + dx * t + nx * f.bend * b, y = f.y0 + dy * t + ny * f.bend * b;
            const w = f.w * b * fade;
            if (pass === -1) Px.disc(ctx, x, y, w + 3, '#401931'); else if (pass === 0) Px.disc(ctx, x, y, w + 1.5, f.glow); else Px.disc(ctx, x, y, Math.max(0.5, w * 0.55), f.color);
          }
        }
        break;
      }
      case 'bolt': {
        f.rt -= HC.Time.wdt || 0.016;
        if (!f.pts || f.rt <= 0) { f.pts = boltPts(f.x0, f.y0, f.x1, f.y1, f.jag); f.rt = f.regen; }
        if (k > 0.7 && (Math.floor(f.t * 50) & 1)) break;
        for (let i = 0; i < f.pts.length - 1; i++) Px.line(ctx, f.pts[i][0], f.pts[i][1], f.pts[i + 1][0], f.pts[i + 1][1], '#401931', 3);
        for (let i = 0; i < f.pts.length - 1; i++) Px.line(ctx, f.pts[i][0], f.pts[i][1], f.pts[i + 1][0], f.pts[i + 1][1], f.glow, 1);
        break;
      }
      case 'orb': {
        const r = f.r * (0.9 + Math.sin(f.t * 40) * 0.1);
        ditherDisc(ctx, Math.round(f.x), Math.round(f.y), r * 1.7, f.color, 0.4);
        Px.disc(ctx, f.x, f.y, r + 1, '#401931'); Px.disc(ctx, f.x, f.y, r, f.color); Px.disc(ctx, f.x, f.y, r * 0.55, f.core);
        break;
      }
      case 'glow': {
        ditherDisc(ctx, Math.round(f.x), Math.round(f.y), f.r * (1 + k * 0.3), f.color, f.a * (1 - k) * 0.8);
        break;
      }
      case 'floorwave': {
        const e = HC.Ease.outCubic(k), w = f.w * e;
        if (k > 0.7 && (Math.floor(f.t * 40) & 1)) break;
        ctx.fillStyle = '#401931';
        ctx.fillRect(Math.round(f.x - w), Math.round(f.y), Math.round(w * 0.35), 1);
        ctx.fillRect(Math.round(f.x + w * 0.65), Math.round(f.y), Math.round(w * 0.35), 1);
        ctx.fillRect(Math.round(f.x - w * 0.8), Math.round(f.y + 1), Math.round(w * 0.2), 1);
        ctx.fillRect(Math.round(f.x + w * 0.6), Math.round(f.y + 1), Math.round(w * 0.2), 1);
        break;
      }
    }
  }
  function boltPts(x0, y0, x1, y1, jag) {
    let pts = [[x0, y0], [x1, y1]];
    for (let it = 0; it < 4; it++) {
      const np = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1]; np.push(a);
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        const off = U.rand(-1, 1) * jag / (it + 1);
        np.push([mx - dy / L * off, my + dx / L * off]);
      }
      np.push(pts[pts.length - 1]); pts = np;
    }
    return pts;
  }
  function drawText(ctx, f) {
    if (!HC.Font) return;
    const k = f.t / f.dur;
    let sc = f.scale;
    if (f.pop) { if (f.t < 0.06) sc = f.scale + 2; else if (f.t < 0.12) sc = f.scale + 1; }
    if (k > 0.85 && (Math.floor(f.t * 30) & 1)) return;
    let x = f.x, y = f.y;
    if (f.shake) { x += Math.round(U.rand(-1, 1) * f.shake * (1 - k)); y += Math.round(U.rand(-1, 1) * f.shake * (1 - k)); }
    if (sc >= 2 && HC.UI && HC.UI.title && !f.plain) { HC.UI.title(ctx, f.str, Math.round(x), Math.round(y - 3.5 * sc), sc, f.variant || HC.UI.variantFor(f.color)); return; }
    HC.Font.draw(ctx, f.str, Math.round(x), Math.round(y - HC.Font.lineHeight(sc) / 2 + sc), { scale: sc, align: 'center', color: f.color, outline: f.outline, shadow: f.shadow });
  }
})(window.HC);

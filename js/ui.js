/* SHOOT FIRST! — ¡Choque de Manos! pixel UI kit, following brand/ (brand-guide.md, ui-spec.md, tokens.json, ui-kit.png):
 * "90s Daylight Arcade Pop". Palette tokens, 3D dithered buttons, swallowtail ribbons, double-border modals,
 * LCD timer, stars, streak badge, VS burst, move glyphs, speech bubble, typewriter dialog, logo. */
window.HC = window.HC || {};
(function (HC) {
  const U = HC.U, I = HC.Input;
  // ---------- palette: brand/tokens.json (all hex sampled from brand/official-logo.jpg) ----------
  // Golden rule: every outline / dark ink is plum #401931, never pure black; never pure white as a surface.
  const C = HC.COL = {
    ink: '#401931', inkDeep: '#3C1831', ink2: '#8E5262', muted: '#965968', grey2: '#B0808A', grey: '#DED4C6',
    bg: '#FBF5E7', paper: '#FFFCF4', paperL: '#FDF6E9', cream: '#FFEED1', butter: '#FED892', impact: '#FFFCD2',
    sand: '#CCB698', sandL: '#F5EAD4', shadow: '#E0CCBC', fold: '#C27E4E',
    sunL: '#FFEEB1', sun2: '#FED160', sun: '#FEC951', peach: '#FE9F81', coral: '#FE786E', rose: '#E8525C', rasp: '#BF4961', crimson: '#A83052',
    mint: '#A9E2D1', aqua: '#A9DDDF', sky: '#B1C6E6', lilac: '#D9AAD7', pink: '#E8A6D1', peri: '#B1C6E6', sky3: '#8FA8DA',
    teal: '#6FBFB9', tealD: '#50A0A2', lav: '#DAA8E8', lavD: '#AE74C2', cloud: '#F5EAD4', sky2: '#E4F2EF',
    lcd: '#98B0A3', lcdInk: '#38313F', silver: '#D7D8DD', silver2: '#B4BBC3',
    p1: '#FE786E', p1d: '#BF4961', p2: '#7F9BD8', p2d: '#4F68A8', win: '#6FBFB9', lose: '#BF4961', draw: '#D9AAD7', boss: '#AE74C2',
    rock: '#FE786E', paperM: '#FEC951', scissors: '#6FBFB9',
    // legacy names (kept so every scene keeps working)
    dark: '#FFEED1', mid: '#E4F2EF', line: '#8E5262', soft: '#B0808A', pale: '#8E5262', light: '#401931', white: '#FFFCF4',
    red: '#FE786E', red2: '#BF4961', orange: '#FE9F81', gold: '#FEC951', yellow: '#FED160', green: '#6FBFB9', cyan: '#A9DDDF', blue: '#7F9BD8', purple: '#AE74C2',
  };
  // move colours (brand §2.5): primary / light / dark / badge background
  HC.MOVE = {
    rock: { p: '#FE786E', l: '#FE9F81', d: '#BF4961', bg: '#FFE6DF' },
    paper: { p: '#FEC951', l: '#FFEEB1', d: '#D98E32', bg: '#FFF6D6' },
    scissors: { p: '#6FBFB9', l: '#A9E2D1', d: '#50A0A2', bg: '#E1F5F1' },
  };
  HC.MOVE_COL = { rock: C.rock, paper: C.paperM, scissors: C.scissors };
  HC.STREAKS = ['#B1C6E6', '#A9DDDF', '#A9E2D1', '#D9AAD7', '#E8A6D1'];
  const F = (ctx, s, x, y, o) => HC.Font.draw(ctx, s, Math.round(x), Math.round(y), o || {});

  // ---------- primitives ----------
  function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  // hard shadow as 50% ink checkerboard (no alpha)
  function hardShadow(ctx, x, y, w, h, d) {
    const p = HC.Px.pattern(ctx, C.ink, 0.5); if (!p) return;
    ctx.fillStyle = p; ctx.fillRect(x + d, y + h, w, d); ctx.fillRect(x + w, y + d, d, h);
  }
  // panel: 1px ink border, notched corners, fill, inner top highlight, hard shadow, optional header strip
  function panel(ctx, x, y, w, h, o) {
    o = o || {};
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const sh = o.shadow === undefined ? 3 : (o.shadow === true ? 3 : o.shadow || 0);
    if (sh) { ctx.fillStyle = C.ink; ctx.fillRect(x + sh, y + h, w - 1, sh); ctx.fillRect(x + w, y + sh, sh, h - 1); }
    const n = h > 24 ? 2 : 1;
    ctx.fillStyle = o.border || C.ink;
    ctx.fillRect(x + n, y, w - n * 2, h); ctx.fillRect(x, y + n, w, h - n * 2);
    if (n === 2) { ctx.fillRect(x + 1, y + 1, w - 2, h - 2); }
    ctx.fillStyle = o.fill || C.paper;
    ctx.fillRect(x + 1 + (n - 1), y + 1, w - 2 - (n - 1) * 2, h - 2); ctx.fillRect(x + 1, y + 1 + (n - 1), w - 2, h - 2 - (n - 1) * 2);
    if (o.top !== false) { ctx.fillStyle = o.hi || C.paper; ctx.fillRect(x + 2, y + 1, w - 4, 1); }
    // brand modal: double pixel frame (ink, 2 px cream, 1 px soft plum)
    if (o.double) { ctx.fillStyle = o.fill || C.paper; ctx.fillRect(x + 1, y + 1, w - 2, 2); ctx.fillStyle = C.ink2; ctx.fillRect(x + 3, y + 3, w - 6, 1); ctx.fillRect(x + 3, y + h - 4, w - 6, 1); ctx.fillRect(x + 3, y + 3, 1, h - 6); ctx.fillRect(x + w - 4, y + 3, 1, h - 6); }
    if (o.header) {
      const hh = o.headerH || 12, ins = o.double ? 4 : 1;
      ctx.fillStyle = o.header === true ? C.butter : o.header; ctx.fillRect(x + ins, y + ins, w - ins * 2, hh);
      ctx.fillStyle = C.cream; ctx.fillRect(x + ins, y + ins, w - ins * 2, 1);
      ctx.fillStyle = o.double ? C.ink2 : C.ink; ctx.fillRect(x + ins, y + ins + hh, w - ins * 2, 1);
    }
  }
  // ---------- brand: dithered vertical gradient (2x2 checker between stops, brand §4.2) ----------
  // dithered fills are drawn once into small offscreen canvases and reused (per-pixel fillRect every frame cost
  // ~3.5 ms on desktop for a menu: far too much for low-end phones)
  const fillCache = new Map();
  function cached(key, w, h, paint) {
    let c = fillCache.get(key);
    if (!c) { if (fillCache.size > 400) fillCache.clear(); c = HC.makeCanvas(w, h); paint(c.getContext('2d')); fillCache.set(key, c); }
    return c;
  }
  function dgrad(ctx, x, y, w, h, stops) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (w <= 0 || h <= 0) return;
    ctx.drawImage(cached('g' + w + 'x' + h + stops.join(), w, h, (c) => dgradRaw(c, 0, 0, w, h, stops)), x, y);
  }
  function dgradRaw(ctx, x, y, w, h, stops) {
    const n = stops.length;
    for (let j = 0; j < h; j++) {
      const f = h <= 1 ? 0 : j / (h - 1) * (n - 1), i = Math.min(n - 2, Math.floor(f)), fr = f - i;
      const a = stops[i], b = stops[Math.min(n - 1, i + 1)];
      if (n === 1 || fr < 0.34) { ctx.fillStyle = a; ctx.fillRect(x, y + j, w, 1); }
      else if (fr > 0.66) { ctx.fillStyle = b; ctx.fillRect(x, y + j, w, 1); }
      else { ctx.fillStyle = a; ctx.fillRect(x, y + j, w, 1); ctx.fillStyle = b; for (let k = (j & 1); k < w; k += 2) ctx.fillRect(x + k, y + j, 1, 1); }
    }
  }
  // ---------- brand: 3D button (ui-spec §3.1 / §4) ----------
  const BTN = {
    primary: { g: ['#FFF4B8', '#FED160', '#FEC951', '#FE9F81', '#FE786E'], gh: ['#FFF8CC', '#FFE272', '#FED160', '#FFA889', '#FF8676'], gp: ['#FED160', '#F5A842', '#FE786E', '#E8525C'], ex: '#BF4961', text: '#FFFCF4', outline: true },
    secondary: { g: ['#E9F8F2', '#A9E2D1', '#A9DDDF', '#B1C6E6'], gh: ['#F2FCF8', '#BDEBDD', '#B9E6E8', '#C3D5EE'], gp: ['#A9E2D1', '#9CD6D6', '#A3BBE0'], ex: '#50A0A2', text: '#401931' },
    mint: { g: ['#EEFAF5', '#BFEBDD', '#A9E2D1', '#8FD3C6'], gh: ['#F6FDFA', '#CFF1E6', '#B9E9DA', '#A0DCD0'], gp: ['#A9E2D1', '#8FD3C6'], ex: '#50A0A2', text: '#401931' },
    ghost: { g: ['#FFFCF4', '#FFFCF4', '#F5EAD4'], gh: ['#FFFFF8', '#FFF6D6', '#FFEEB1'], gp: ['#F5EAD4', '#EADBC0'], ex: '#CCB698', text: '#401931' },
    lav: { g: ['#F7ECFA', '#E8C8F0', '#DAA8E8'], gh: ['#FBF2FD', '#EED5F4', '#E2B8EE'], gp: ['#DAA8E8', '#C98FDC'], ex: '#AE74C2', text: '#401931' },
    danger: { g: ['#FFD9D2', '#FE9F81', '#FE786E'], gh: ['#FFE6DF', '#FFAF95', '#FF8676'], gp: ['#FE786E', '#E8525C'], ex: '#A83052', text: '#FFFCF4', outline: true },
    disabled: { g: ['#E6DDD0', '#DED4C6'], gh: ['#E6DDD0', '#DED4C6'], gp: ['#DED4C6'], ex: '#C9BCAB', text: '#885060', border: '#B0808A' },
  };
  // draws the button body; returns the y of its face (for labels). state: 'normal' | 'hover' | 'pressed'
  function button3d(ctx, x, y, w, h, kind, state, o) {
    o = o || {}; x = Math.round(x); y = Math.round(y);
    const B = BTN[kind] || BTN.ghost, ex = kind === 'disabled' ? 1 : state === 'pressed' ? 1 : state === 'hover' ? 4 : 3;
    const fy = y + (state === 'pressed' ? 2 : state === 'hover' ? -1 : 0);
    const border = B.border || C.ink;
    // extrusion + ink base (hard drop, no blur)
    ctx.fillStyle = C.ink; ctx.fillRect(x + 1, fy + h, w - 2, ex + 1); ctx.fillRect(x, fy + h - 1, w, ex);
    ctx.fillStyle = B.ex; ctx.fillRect(x + 1, fy + h - 1, w - 2, ex);
    // body: 1 px ink frame with bevelled corners, dithered face
    ctx.fillStyle = border; ctx.fillRect(x + 1, fy, w - 2, h); ctx.fillRect(x, fy + 1, w, h - 2);
    dgrad(ctx, x + 1, fy + 1, w - 2, h - 2, state === 'hover' ? B.gh : state === 'pressed' ? B.gp : B.g);
    if (state !== 'pressed') { ctx.fillStyle = C.paper; ctx.fillRect(x + 2, fy + 1, w - 4, 1); }
    if (state === 'hover' && o.sparkles !== false) { sparkle(ctx, x + w - 2, fy, 2, C.sun2); sparkle(ctx, x + 1, fy + h - 1, 2, C.mint); }
    return fy;
  }
  // ---------- brand: HUD pieces (ui-kit.png §03) ----------
  // 9x9 star (score)
  function star(ctx, x, y, on, col) {
    const S = ['....X....', '...XXX...', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '..XX.XX..', '.XX...XX.', '.X.....X.'];
    x = Math.round(x); y = Math.round(y);
    const In = (i, j) => j >= 0 && j < 8 && i >= 0 && i < 9 && S[j][i] === 'X';
    ctx.fillStyle = C.ink;   // 1 px outline around the shape only
    for (let j = -1; j <= 8; j++) for (let i = -1; i <= 9; i++) if (!In(i, j) && (In(i - 1, j) || In(i + 1, j) || In(i, j - 1) || In(i, j + 1))) ctx.fillRect(x + i, y + j, 1, 1);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) if (S[j][i] === 'X') {
      ctx.fillStyle = on ? (j < 3 ? '#FFEEB1' : (col || C.sun)) : (j < 3 ? C.paper : C.sandL); ctx.fillRect(x + i, y + j, 1, 1);
    }
    if (on) { ctx.fillStyle = C.paper; ctx.fillRect(x + 4, y + 1, 1, 1); }
  }
  // Casio-style LCD readout (brand §3.3: sage LCD #98B0A3, ink #38313F, silver bezel)
  function lcd(ctx, cx, y, text, o) {
    o = o || {}; const sc = o.scale || 2, tw = HC.Font.measure(text, sc), w = tw + 14, h = 7 * sc + 8, x = Math.round(cx - w / 2);
    ctx.fillStyle = C.ink; ctx.fillRect(x - 1, y - 1, w + 2, h + 4);
    ctx.fillStyle = C.silver2; ctx.fillRect(x, y, w, h + 2); ctx.fillStyle = C.silver; ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = C.lcdInk; ctx.fillRect(x + 3, y + 3, w - 6, h - 4);
    ctx.fillStyle = o.urgent ? '#E7B3A8' : C.lcd; ctx.fillRect(x + 4, y + 4, w - 8, h - 6);
    ctx.fillStyle = 'rgba(56,49,63,0.12)'; for (let k = 0; k < tw; k += 2) ctx.fillRect(x + 7 + k, y + 5, 1, h - 8);
    HC.Font.draw(ctx, text, Math.round(cx), y + 5, { align: 'center', scale: sc, color: C.lcdInk });
    return { x, y, w, h };
  }
  // RACHA xN badge with a 4-frame pixel flame (ui-spec §6: 12 fps)
  function streakBadge(ctx, x, y, n, t, right) {
    const txt = 'X' + n, w = 22 + HC.Font.measure(txt) + HC.Font.measure(HC.t ? HC.t('streak_tag') : 'RACHA'), h = 12;
    const bx = right ? x - w : x;
    panel(ctx, bx, y, w, h, { fill: C.ink, shadow: 1, top: false });
    const f = Math.floor(t * 12) % 4, fx = bx + 2, fy = y - 3;
    const FL = [['..X..', '.XXX.', 'XXOXX', 'XOOOX', '.XOX.'], ['.X...', '.XX..', 'XXOX.', 'XOOOX', '.XOX.'], ['...X.', '..XX.', '.XOXX', 'XOOOX', '.XOX.'], ['..X..', '.XX..', 'XXOXX', 'XOOOX', '.XOX.']][f];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const c = FL[j][i]; if (c === '.') continue; ctx.fillStyle = c === 'X' ? C.coral : C.sun; ctx.fillRect(fx + i * 2, fy + j * 2 + 3, 2, 2); }
    HC.Font.draw(ctx, HC.t ? HC.t('streak_tag') : 'RACHA', bx + 13, y + 3, { color: C.paper });
    HC.Font.draw(ctx, txt, bx + w - 4, y + 3, { align: 'right', color: C.sun });
  }
  // VS burst medallion (coral/gold starburst, ink outline)
  function vsBurst(ctx, cx, cy, r, t, text) {
    burst(ctx, cx, cy, r * 0.62, r, 12, C.peach, t * 0.4, C.ink);
    burst(ctx, cx, cy, r * 0.48, r * 0.8, 12, C.sun2, t * 0.4 + 0.26, null);
    burst(ctx, cx, cy, r * 0.3, r * 0.52, 10, C.impact, -t * 0.3, null);
    if (text) title(ctx, text, cx, cy - Math.round(r * 0.32), Math.max(2, Math.round(r / 14)), 'hero');
  }
  // slanted plate (parallelogram, 1px step every 3 rows) — used for name plates and ribbons
  function plate(ctx, x, y, w, h, fill, dir, o) {
    o = o || {}; dir = dir || 1; x = Math.round(x); y = Math.round(y);
    const step = o.step || 3;
    for (let j = 0; j < h; j++) {
      const off = Math.floor((h - 1 - j) / step) * dir;
      ctx.fillStyle = (j === 0 || j === h - 1) ? C.ink : fill;
      ctx.fillRect(x + off + (dir > 0 ? 0 : 0), y + j, w, 1);
      ctx.fillStyle = C.ink; ctx.fillRect(x + off, y + j, 1, 1); ctx.fillRect(x + off + w - 1, y + j, 1, 1);
    }
    if (o.hi !== false) { const off = Math.floor((h - 2) / step) * dir; ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x + off + 2, y + 1, w - 4, 1); }
    if (o.shadow) { ctx.fillStyle = C.ink; for (let j = 1; j <= o.shadow; j++) ctx.fillRect(x + 2, y + h - 1 + j, w - 2, 1); }
  }
  // ---------- brand motifs (from the logo) ----------
  // 4-point sparkle with light centre
  function sparkle(ctx, x, y, r, col) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = C.ink; ctx.fillRect(x - r - 1, y - 1, r * 2 + 3, 3); ctx.fillRect(x - 1, y - r - 1, 3, r * 2 + 3);
    ctx.fillStyle = col || C.sun; ctx.fillRect(x - r, y, r * 2 + 1, 1); ctx.fillRect(x, y - r, 1, r * 2 + 1);
    if (r >= 3) { ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillStyle = C.paper; ctx.fillRect(x, y, 1, 1); }
  }
  // pastel speed rays entering from both sides toward (cx, cy)
  const RAY_COLS = ['#E8A6D1', '#B1C6E6', '#A9E2D1', '#FED892', '#D9AAD7', '#A9DDDF'];
  // o.tilt (radians) turns the whole fan around (cx, cy): negative = right side rises, left side falls
  function rays(ctx, cx, cy, t, o) {
    o = o || {}; const n = o.n || 10, len = o.len || 260, spread = o.spread || 70, tilt = o.tilt || 0;
    const ca = Math.cos(tilt), sa = Math.sin(tilt), seed = o.seed || 0;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, k = (i >> 1) / Math.max(1, (n >> 1) - 1);
      const y0 = cy - spread + k * spread * 2 + Math.sin(t * 2 + i + seed) * 2, th = 4 + ((i + seed) * 7) % 9;
      // with a tilt the outer end starts beyond the screen so the rotated ray still reaches the edge
      const reach = tilt ? Math.max(cx, HC.W - cx) / Math.max(0.5, ca) + 40 : 0;
      const x0 = tilt ? cx + side * reach : side < 0 ? 0 : HC.W, x1 = cx + side * (o.gap || 60), y1 = cy + (y0 - cy) * 0.25;
      ctx.fillStyle = RAY_COLS[i % RAY_COLS.length];
      const steps = Math.abs(x1 - x0);
      for (let s2 = 0; s2 < steps; s2 += 2) {
        const f = s2 / steps, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f, w = Math.max(1, Math.round(th * (1 - f * 0.9)));
        if (f > 0.75 && (s2 & 2)) continue;
        if (tilt) { const dx = x - cx, dy = y - cy, rx = cx + dx * ca - dy * sa, ry = cy + dx * sa + dy * ca; if (rx < -2 || rx > HC.W + 2) continue; ctx.fillRect(Math.round(rx), Math.round(ry - w / 2), 2, w); }
        else ctx.fillRect(Math.round(x), Math.round(y - w / 2), 2, w);
      }
    }
  }
  // banner with folded, notched tails (the "¡CHOQUE DE MANOS!" ribbon) + display text
  function banner(ctx, cx, y, text, o) {
    o = o || {}; const sc = o.scale || 2, variant = o.variant || 'hero';
    const tw = text ? HC.Font.measure(text, sc) : 60, w = Math.max(o.minW || 0, tw + 24), h = o.h || 7 * sc + 12;
    const x = Math.round(cx - w / 2); y = Math.round(y);
    const RB = { butter: [C.butter, '#F2BE6A', C.fold], lav: ['#DAA8E8', '#C68DD6', '#8E5AA6'], coral: [C.coral, C.rasp, C.crimson], mint: [C.mint, C.teal, C.tealD] }[o.kind || 'butter'];
    const fill = o.fill || RB[0], tail = o.tail || RB[1], td = Math.round(h * 0.3);
    // tails (behind), shifted down, with a V notch at the outer end
    const TL = 20, ND = 6, half = (h - 1) / 2;
    for (const side of [-1, 1]) {
      const ty = y + td;
      for (let j = -1; j <= h; j++) {
        const jj = U.clamp(j, 0, h - 1), notch = Math.round(ND * (1 - Math.abs(jj - half) / half));
        const len = TL - notch;
        const xs = side < 0 ? x - len : x + w - 4, xe = side < 0 ? x + 4 : x + w + len;
        ctx.fillStyle = C.ink; ctx.fillRect(xs - 1, ty + j, xe - xs + 2, 1);
        if (j >= 0 && j < h) { ctx.fillStyle = tail; ctx.fillRect(xs, ty + j, xe - xs, 1); }
      }
      ctx.fillStyle = RB[2]; ctx.fillRect(side < 0 ? x : x + w - 4, y + h + 1, 4, td - 1);   // fold
    }
    // body
    ctx.fillStyle = C.ink; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    if (o.kind === 'coral') dgrad(ctx, x, y, w, h, ['#FED160', '#FEC951', '#FE9F81', '#FE786E']);
    else { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
    ctx.fillStyle = o.kind === 'lav' ? '#F4EBF7' : C.cream; ctx.fillRect(x + 1, y + 1, w - 2, 1);
    ctx.fillStyle = o.edge || tail; ctx.fillRect(x + 1, y + h - 2, w - 2, 1);
    if (text) {
      if (o.plain) F(ctx, text, cx, y + Math.round((h - 7 * sc) / 2), { align: 'center', scale: sc, color: o.textColor || C.ink });
      else title(ctx, text, cx, y + Math.round((h - 7 * sc) / 2) - Math.floor(sc / 2), sc, variant);
    }
    return { x, y, w, h };
  }
  // legacy full-width ribbon API -> banner
  function ribbon(ctx, y, h, fill, text, o) {
    o = o || {}; const sc = o.scale || 2;
    const v = o.variant || variantFor(fill);
    const kind = o.kind || (v === 'draw' || v === 'neutral' ? 'lav' : 'butter');
    banner(ctx, HC.W / 2 + (o.dx || 0), y, text, { scale: sc, h: Math.max(h, 7 * sc + 10), minW: text ? 0 : 80, variant: v === 'neutral' ? 'draw' : v === 'hero' ? 'ribbon' : v, kind, fill: o.fillBg });
  }
  // ---------- display text: the logo recipe (gradient fill, butter highlight, plum outline, raspberry extrusion) ----------
  // brand §3: hero gradient #FFEEB1 -> #FED160 -> #FEC951 -> #FE9F81 (dither band) -> #FE786E, extrusion #BF4961
  const TV = {
    hero: { g: ['#FFEEB1', '#FED160', '#FEC951', '#FE9F81', '#FE786E'], ex: '#BF4961' },
    ribbon: { g: ['#FE9F81', '#FE786E', '#F0646A', '#D9566A', '#BF4961'], ex: '#8E5262' },
    rival: { g: ['#EEF3FC', '#C9D8F0', '#B1C6E6', '#97AEE0', '#7F9BD8'], ex: '#4F68A8' },
    boss: { g: ['#F7ECFA', '#E8C8F0', '#DAA8E8', '#C68DD6', '#AE74C2'], ex: '#7E4A94' },
    neutral: { g: ['#FFFCF4', '#F5EAD4', '#E8DCCB', '#DED4C6', '#CCB698'], ex: '#B0808A' },
    win: { g: ['#F2FBF8', '#C9EEE3', '#A9E2D1', '#8ED2C7', '#6FBFB9'], ex: '#50A0A2' },
    draw: { g: ['#FBF4FC', '#F0DDF0', '#E6C2E2', '#D9AAD7', '#C792C9'], ex: '#AE74C2' },
    paper: { g: ['#FFFCF4', '#FFF6D6', '#FFEEB1', '#FED160', '#FEC951'], ex: '#D98E32' },
  };
  function variantFor(col) {
    if (!col) return 'hero';
    if (col === C.p2 || col === C.p2d || col === C.blue || col === C.sky3) return 'rival';
    if (col === C.boss) return 'boss';
    if (col === C.grey || col === C.grey2 || col === C.ink2) return 'neutral';
    if (col === C.win || col === C.mint) return 'win';
    if (col === C.draw || col === C.lilac || col === C.lav) return 'draw';
    if (col === C.paper || col === '#ffffff' || col === '#FFFFFF') return 'paper';
    return 'hero';
  }
  const TCACHE = new Map();
  function titleCanvas(text, sc, variant) {
    const key = text + '|' + sc + '|' + variant; let cv = TCACHE.get(key); if (cv) return cv;
    if (TCACHE.size > 120) TCACHE.clear();
    const V = TV[variant] || TV.hero, depth = Math.max(1, Math.round(sc * 0.6)), pad = 2, top = 3 * sc;
    const tw = HC.Font.measure(text, sc), th = 7 * sc + top;
    const W = tw + pad * 2 + depth + 2, H = th + pad * 2 + depth + 2;
    const mk = () => { const c = HC.makeCanvas(W, H); return [c, c.getContext('2d')]; };
    const [M, mc] = mk(); HC.Font.draw(mc, text, pad + 1, pad + top + 1, { scale: sc, color: '#ffffff' });
    const tint = (col) => { const [T, tc] = mk(); tc.drawImage(M, 0, 0); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = col; tc.fillRect(0, 0, W, H); return T; };
    // gradient: rows from cap top to baseline, Bayer-dithered between stops
    const [G, gc] = mk(); const B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], y0 = pad + top + 1, hh = 7 * sc;
    for (let y = 0; y < H; y++) {
      const f = U.clamp((y - y0) / hh, 0, 0.999) * (V.g.length - 1), i = Math.floor(f), fr = f - i;
      for (let x = 0; x < W; x++) { gc.fillStyle = fr * 16 > B[y & 3][x & 3] + (y < y0 ? 16 : 0) ? V.g[Math.min(V.g.length - 1, i + 1)] : V.g[i]; gc.fillRect(x, y, 1, 1); }
    }
    const [F2, fc] = mk(); fc.drawImage(M, 0, 0); fc.globalCompositeOperation = 'source-in'; fc.drawImage(G, 0, 0);
    // highlight: top pixel row of each stroke in the lightest stop
    const [HL, hc] = mk(); hc.drawImage(tint(V.g[0]), 0, 0); hc.globalCompositeOperation = 'destination-out'; hc.drawImage(M, 0, Math.max(1, Math.floor(sc / 2)));
    const ink = tint(C.ink), ex = tint(V.ex);
    const [O, oc] = mk();
    for (let d = depth; d >= 0; d--) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) oc.drawImage(ink, d + ox, d + oy);
    for (let d = depth; d >= 1; d--) oc.drawImage(ex, d, d);
    oc.drawImage(F2, 0, 0); oc.drawImage(HL, 0, 0);
    cv = { c: O, w: tw, top: top + pad + 1, left: pad + 1 }; TCACHE.set(key, cv); return cv;
  }
  // draws display text; (x,y) = centre-x, cap-top y
  function title(ctx, text, x, y, sc, variant, align) {
    if (!text) return;
    const t = titleCanvas(String(text), sc || 3, variant || 'hero');
    const ax = align === 'left' ? x : align === 'right' ? x - t.w : x - t.w / 2;
    ctx.drawImage(t.c, Math.round(ax - t.left), Math.round(y - t.top));
  }
  // pixel starburst polygon
  function burst(ctx, cx, cy, r0, r1, n, fill, rot, outline) {
    const pts = []; rot = rot || 0;
    for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * Math.PI * 2, r = i % 2 ? r0 : r1; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    // scanline fill (crisp)
    const ys = pts.map(p => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    const fillScan = (col, grow) => {
      ctx.fillStyle = col;
      for (let y = y0 - grow; y <= y1 + grow; y++) {
        const xs = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          const ay = a[1], by = b[1];
          if ((y + 0.5 >= Math.min(ay, by)) && (y + 0.5 < Math.max(ay, by))) xs.push(a[0] + (y + 0.5 - ay) / (by - ay) * (b[0] - a[0]));
        }
        xs.sort((p, q) => p - q);
        for (let k = 0; k + 1 < xs.length; k += 2) ctx.fillRect(Math.round(xs[k]) - grow, y, Math.round(xs[k + 1]) - Math.round(xs[k]) + grow * 2, 1);
      }
    };
    if (outline) fillScan(outline, 1);
    fillScan(fill, 0);
  }
  // hexagon badge
  function hexBadge(ctx, cx, cy, w, h, fill) {
    const cut = Math.floor(h / 2);
    for (let j = 0; j < h; j++) {
      const inset = Math.abs(j - (h - 1) / 2) < h / 4 ? 0 : Math.round((Math.abs(j - (h - 1) / 2) - h / 4) * 0.9);
      ctx.fillStyle = C.ink; ctx.fillRect(Math.round(cx - w / 2 + inset), cy - cut + j, w - inset * 2, 1);
      if (j > 0 && j < h - 1) { ctx.fillStyle = fill; ctx.fillRect(Math.round(cx - w / 2 + inset + 1), cy - cut + j, w - inset * 2 - 2, 1); }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(Math.round(cx - w / 2 + 4), cy - cut + 2, w - 8, 1);
  }

  // ---------- move glyphs (9x9 pixel maps) ----------
  const GLYPH = {
    rock: ['..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..'],
    paper: ['XXXXXXX..', 'X.....XX.', 'X.XXX.XXX', 'X.......X', 'X.XXXXX.X', 'X.......X', 'X.XXXXX.X', 'X.......X', 'XXXXXXXXX'],
    scissors: ['XX.....XX', 'XXX...XXX', '.XXX.XXX.', '..XXXXX..', '...XXX...', '..XXXXX..', '.XXX.XXX.', 'XXX...XXX', 'XX.....XX'],
  };
  function glyph(ctx, move, x, y, color, outline) {
    const g = GLYPH[move]; if (!g) return;
    x = Math.round(x); y = Math.round(y);
    if (outline) { ctx.fillStyle = outline; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) if (g[j][i] === 'X') ctx.fillRect(x + i - 1, y + j - 1, 3, 3); }
    ctx.fillStyle = color || C.ink;
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) if (g[j][i] === 'X') ctx.fillRect(x + i, y + j, 1, 1);
  }
  // pattern texture per move (color-blind redundancy): rock dense dither, paper horizontal stripes, scissors diagonals
  function moveTexture(ctx, move, x, y, w, h, color) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (w <= 0 || h <= 0) return;
    const ox = ((x % 20) + 20) % 20, oy = ((y % 20) + 20) % 20;            // patterns repeat every 20 px
    ctx.drawImage(cached('t' + move + color + w + 'x' + h + '@' + ox + ',' + oy, w, h, (c) => moveTextureRaw(c, move, ox, oy, w, h, color, true)), x, y);
  }
  function moveTextureRaw(ctx, move, x, y, w, h, color, local) {
    ctx.fillStyle = color;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = x + i, Y = y + j; let on = false;
      if (move === 'rock') on = ((X + Y) % 2 === 0) && (Y % 4 < 2);
      else if (move === 'paper') on = Y % 4 === 0;
      else on = (X + Y) % 5 === 0;
      if (on) ctx.fillRect(local ? i : X, local ? j : Y, 1, 1);
    }
  }

  // ---------- menu (single focus, keyboard + pointer) ----------
  class Menu {
    constructor(items, opt) { this.items = items; this.opt = opt || {}; this.focus = this.firstEnabled(0); this.active = true; this.t = 0; }
    firstEnabled(i) { for (let k = 0; k < this.items.length; k++) { const j = (i + k) % this.items.length; if (!this.items[j].disabled && !this.items[j].skip) return j; } return 0; }
    move(d) {
      let j = this.focus;
      for (let k = 0; k < this.items.length; k++) { j = (j + d + this.items.length) % this.items.length; if (!this.items[j].skip && !this.items[j].hidden) break; }
      if (j !== this.focus) { this.focus = j; HC.Audio && HC.Audio.sfx('ui_hover'); }
    }
    hit(it) { if (it.offscreen) return false; return I.x >= it.x && I.x < it.x + it.w && I.y >= it.y && I.y < it.y + it.h; }
    update(dt) {
      this.t += dt; if (!this.active) return;
      const items = this.items, horiz = this.opt.horizontal;
      const nl = this.opt.noLetterNav;
      if (I.keyPressed(horiz ? 'ArrowLeft' : 'ArrowUp', nl ? '-' : horiz ? 'KeyA' : 'KeyW')) this.move(-1);
      if (I.keyPressed(horiz ? 'ArrowRight' : 'ArrowDown', nl ? '-' : horiz ? 'KeyD' : 'KeyS')) this.move(1);
      if (I.moved || I.pressed) for (let i = 0; i < items.length; i++) if (!items[i].skip && !items[i].hidden && this.hit(items[i])) { if (this.focus !== i) { this.focus = i; if (!items[i].disabled) HC.Audio && HC.Audio.sfx('ui_hover'); } }
      const it = items[this.focus]; if (!it || it.hidden) return;
      if (it.type === 'select' || it.type === 'slider') {
        let d = 0;
        if (!horiz && I.keyPressed('ArrowLeft', 'KeyA')) d = -1;
        if (!horiz && I.keyPressed('ArrowRight', 'KeyD')) d = 1;
        if (it.type === 'slider' && this.hit(it) && (I.pressed || (I.down && I.moved))) {
          // [-] button, 10-step bar (tap or drag to set), [+] button
          const L = sliderLayout(it);
          if (I.pressed && I.x < L.bx - 2) d = I.x >= L.mx ? -1 : 0;
          else if (I.pressed && I.x >= L.px) d = 1;
          else if (I.x >= L.bx - 2 && I.x < L.px) { const v = U.clamp(Math.ceil((I.x - L.bx + 1) / 6) / 10, 0, 1); if (v !== it.get()) { it.set(v); HC.Audio && HC.Audio.sfx('ui_click'); it.pressT = 0.08; } }
        } else if (I.pressed && this.hit(it)) d = I.x < it.x + it.w * 0.5 ? -1 : 1;
        if (I.keyPressed('Enter', 'Space') && it.type === 'select') d = 1;
        if (d) this.change(it, d);
      } else if (I.keyPressed('Enter', 'Space') || (I.pressed && this.hit(it))) this.activate(it);
    }
    change(it, d) {
      if (it.disabled) return;
      if (it.type === 'select') { const o = it.options; let k = o.findIndex(q => q.value === it.get()); k = (k + d + o.length) % o.length; it.set(o[k].value); }
      else it.set(U.clamp(Math.round((it.get() + d * 0.1) * 10) / 10, 0, 1));
      HC.Audio && HC.Audio.sfx('ui_click'); it.pressT = 0.08;
    }
    activate(it) {
      if (it.disabled) { HC.Audio && HC.Audio.sfx('ui_denied'); it.shakeT = 0.25; return; }
      it.pressT = 0.08; HC.Audio && HC.Audio.sfx(it.back ? 'ui_back' : 'ui_click'); it.onClick && it.onClick(it);
    }
    draw(ctx) {
      for (let i = 0; i < this.items.length; i++) drawItem(ctx, this.items[i], i === this.focus && this.active, this.t);
      for (const it of this.items) { if (it.pressT) it.pressT = Math.max(0, it.pressT - 1 / 60); if (it.shakeT) it.shakeT = Math.max(0, it.shakeT - 1 / 60); }
    }
  }
  const label = (it) => typeof it.label === 'function' ? it.label() : it.label;

  function drawItem(ctx, it, focused, t) {
    if (it.hidden) return;
    let x = it.x, y = it.y; const w = it.w, h = it.h;
    if (it.shakeT) x += Math.round(Math.sin(it.shakeT * 80) * 2);
    const pressed = it.pressT > 0;
    const blink = Math.floor(t * 4) % 2 === 0;
    if (it.type === 'button') {
      let kind = it.kind || (it.primary ? 'primary' : 'ghost');
      if (kind === 'normal') kind = 'ghost';
      if (it.disabled) kind = 'disabled';
      const state = it.disabled ? 'normal' : pressed ? 'pressed' : focused ? 'hover' : 'normal';
      const yy = button3d(ctx, x, y, w, h, kind, state);
      const B = BTN[kind] || BTN.ghost, sc = it.scale || 1, ic = it.icon ? 14 : 0;
      F(ctx, label(it), x + w / 2 + ic / 2 + (focused ? 2 : 0), yy + Math.floor((h - 7 * sc) / 2), { align: 'center', color: B.text, scale: sc, outline: B.outline ? C.ink : null });
      if (focused && !it.disabled && blink && it.cursor !== false) { ctx.fillStyle = C.ink; for (let k = 0; k < 4; k++) ctx.fillRect(x - 7 + k, yy + Math.floor(h / 2) - 3 + k, 1, 7 - k * 2); }
      if (it.tag) { const tw = HC.Font.measure(it.tag) + 6; ctx.fillStyle = C.ink; ctx.fillRect(x + w - tw - 3, y - 7, tw + 2, 11); ctx.fillStyle = C.coral; ctx.fillRect(x + w - tw - 2, y - 6, tw, 9); F(ctx, it.tag, x + w - tw / 2 - 2, y - 5, { align: 'center', color: C.paper }); }
      if (it.icon) it.icon(ctx, x, yy, w, h, focused);
    } else if (it.type === 'select' || it.type === 'slider') {
      panel(ctx, x, y, w, h, { fill: focused ? C.sunL : C.paper, shadow: focused ? 2 : 1 });
      if (focused) { ctx.fillStyle = C.coral; ctx.fillRect(x + 1, y + 1, 2, h - 2); sparkle(ctx, x + w - 3, y + 1, 2, C.sun2); }
      F(ctx, label(it), x + 8, y + Math.floor((h - 7) / 2), { color: C.ink });
      if (it.type === 'select') {
        const opt = it.options.find(o => o.value === it.get()) || it.options[0];
        const vx = x + w - (it.valueW || 78);
        F(ctx, '<', vx - 2, y + Math.floor((h - 7) / 2), { color: focused ? C.ink : C.grey2 });
        F(ctx, '>', x + w - 9, y + Math.floor((h - 7) / 2), { color: focused ? C.ink : C.grey2 });
        F(ctx, typeof opt.label === 'function' ? opt.label() : opt.label, (vx + x + w - 4) / 2, y + Math.floor((h - 7) / 2), { align: 'center', color: C.p1d });
      } else {
        const v = it.get(), L = sliderLayout(it), bx = L.bx, by = y + Math.floor((h - 12) / 2);
        // - / + buttons (also on keyboard: left/right)
        for (const [bx2, sym] of [[L.mx, '-'], [L.px, '+']]) {
          const press = it.pressT > 0 && HC.Input.down && Math.abs(HC.Input.x - (bx2 + 6)) < 8;
          button3d(ctx, bx2, by, 13, 12, focused ? 'secondary' : 'ghost', press ? 'pressed' : 'normal');
          F(ctx, sym, bx2 + 7, by + 3 + (press ? 1 : 0), { align: 'center', color: C.ink });
        }
        F(ctx, String(Math.round(v * 10)), L.mx - 4, y + Math.floor((h - 7) / 2), { align: 'right', color: C.ink2 });
        for (let i = 0; i < 10; i++) { const on = i < Math.round(v * 10); ctx.fillStyle = C.ink; ctx.fillRect(bx + i * 6 - 1, y + h - 5 - (2 + i) - 1, 6, 4 + i); ctx.fillStyle = on ? (i > 6 ? C.coral : i > 3 ? C.sun : C.teal) : C.sandL; ctx.fillRect(bx + i * 6, y + h - 5 - (2 + i), 4, 2 + i); }
      }
    } else if (it.type === 'custom') it.draw(ctx, x, y, w, h, focused);
  }

  function sliderLayout(it) { const r = it.x + it.w; return { mx: r - 96, bx: r - 79, px: r - 17 }; }

  // ---------- icons ----------
  function lock(ctx, x, y, col) {
    col = col || C.ink2; ctx.fillStyle = col;
    ctx.fillRect(x + 1, y, 3, 1); ctx.fillRect(x, y + 1, 1, 2); ctx.fillRect(x + 4, y + 1, 1, 2); ctx.fillRect(x - 1, y + 3, 7, 5);
    ctx.fillStyle = C.sun; ctx.fillRect(x + 2, y + 5, 1, 2);
  }
  function check(ctx, x, y, col) { ctx.fillStyle = col || C.win; [[0, 3], [1, 4], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1]].forEach(p => ctx.fillRect(x + p[0], y + p[1], 2, 2)); }
  function cross(ctx, x, y, col) { ctx.fillStyle = col || C.p1; for (let i = 0; i < 6; i++) { ctx.fillRect(x + i, y + i, 2, 1); ctx.fillRect(x + 5 - i, y + i, 2, 1); } }

  // speech bubble (paper, ink border, pixel tail)
  function bubble(ctx, text, x, y, o) {
    o = o || {};
    const lines = HC.Font.wrap(text, o.maxW || 150);
    const w = Math.max(...lines.map(l => HC.Font.measure(l))) + 12, h = lines.length * 10 + 8;
    const bx = Math.round(U.clamp(x - w / 2, 4, HC.W - w - 4)), by = Math.round(U.clamp(y - h, 4, HC.H - h - 4));
    panel(ctx, bx, by, w, h, { fill: C.paper, shadow: 2 });
    const tx = Math.round(U.clamp(x, bx + 6, bx + w - 8));
    for (let i = 0; i < 4; i++) { ctx.fillStyle = C.ink; ctx.fillRect(tx - 3 + i, by + h - 1 + i, 7 - i * 2, 1); }
    ctx.fillStyle = C.paper; for (let i = 0; i < 3; i++) ctx.fillRect(tx - 2 + i, by + h - 2 + i, 5 - i * 2, 1);
    lines.forEach((l, i) => F(ctx, l, bx + 6, by + 5 + i * 10, { color: o.color || C.ink }));
  }

  // typewriter dialog with name tab + optional portrait
  class Dialog {
    constructor(name, text, color, portrait) { this.name = name; this.text = text; this.color = color || C.p2; this.portrait = portrait; this.n = 0; this.t = 0; this.done = false; this.skip = false; }
    update(dt) {
      if (this.n < this.text.length) {
        this.t += dt; const step = 1 / 28;
        while (this.t > step && this.n < this.text.length) { this.t -= step; this.n++; if (this.n % 2 === 0 && this.text[this.n - 1] !== ' ') HC.Audio && HC.Audio.sfx('type', { pitch: 0.9 + Math.random() * 0.3 }); }
      }
      if (I.keyPressed('Escape')) { this.done = true; this.skip = true; return; }
      if (I.pressed || I.keyPressed('Enter', 'Space')) { if (this.n < this.text.length) this.n = this.text.length; else this.done = true; }
    }
    draw(ctx, y) {
      y = y || 196;
      panel(ctx, 4, y, HC.W - 8, 70, { fill: C.cream, shadow: 3 });
      let tx = 14;
      if (this.portrait) { panel(ctx, 10, y + 8, 46, 46, { fill: C.sky2, shadow: 0, border: this.color }); ctx.drawImage(this.portrait, 0, 0, this.portrait.width, this.portrait.height, 13, y + 11, 40, 40); tx = 64; }
      plate(ctx, tx - 4, y - 8, HC.Font.measure(this.name) + 16, 13, this.color, 1, { shadow: 1 });
      F(ctx, this.name, tx + 4, y - 5, { color: C.paper, outline: C.ink });
      F(ctx, this.text.slice(0, this.n), tx, y + 12, { color: C.ink, maxWidth: HC.W - tx - 20 });
      F(ctx, HC.t('dlg_hint'), HC.W - 14, y + 58, { align: 'right', color: C.grey2 });
      if (this.n >= this.text.length && Math.floor(HC.Time.t * 2) % 2) { ctx.fillStyle = this.color; ctx.fillRect(HC.W - 22, y + 48, 7, 1); ctx.fillRect(HC.W - 21, y + 49, 5, 1); ctx.fillRect(HC.W - 20, y + 50, 3, 1); ctx.fillRect(HC.W - 19, y + 51, 1, 1); }
    }
  }

  // ---------- logo (definitive "SHOOT FIRST" art, pixelized by tools/extract_logo_final.py) ----------
  const LOGO = {};
  if (HC.LOGO_SRC) for (const k in HC.LOGO_SRC) { const im = new Image(); im.src = HC.LOGO_SRC[k]; LOGO[k] = im; }
  HC.LOGO = LOGO;
  // size: 'poster' | 'l' | 'm' | 's'; x = centre, y = top
  function logo(ctx, x, y, t, size) {
    const art = size === 'poster' || size === 'boot', im = LOGO[art ? size : 'word_' + (size || 'l')];
    const bob = art ? 0 : Math.round(Math.sin(t * 2) * 1);
    if (im && im.complete && im.width) { ctx.drawImage(im, Math.round(x - im.width / 2), Math.round(y) + bob); return { w: im.width, h: im.height }; }
    if (size === 'boot') return null;      // caller draws its fallback
    title(ctx, 'SHOOT FIRST', x, y + 10, 4, 'hero'); return { w: 300, h: 40 };
  }
  function tagline(ctx, cx, y) { return banner(ctx, cx, y, HC.t('tagline'), { scale: 1, h: 15 }); }

  // flat dimmer (alpha overlay allowed for modal dimming)
  function dim(ctx, a) { ctx.fillStyle = `rgba(251,245,231,${a == null ? 0.6 : a})`; ctx.fillRect(0, 0, HC.W, HC.H); }
  // controls hint footer
  function hints(ctx, text) {
    if (!text || HC.Input.lastDevice === 'touch') return;
    F(ctx, text, HC.W / 2, HC.H - 10, { align: 'center', color: C.ink2, outline: C.paper });
  }
  // back button (top-left, consistent)
  function backButton(onClick) {
    return { type: 'button', x: 6, y: 6, w: 64, h: 15, label: () => '< ' + HC.t('back'), back: true, onClick };
  }


  // 3x5 micro font for small print (version, test-mode tag): uppercase, digits and . - : / !
  const MICRO = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
    G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
    M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
    S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
    Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
    4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
    '.': '000000000000010', '-': '000000111000000', ':': '000010000010000', '/': '001001010100100', '!': '010010010000010', ' ': '000000000000000',
  };
  const DEACC = { 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U', 'Ñ': 'N', 'Ü': 'U' };
  function micro(ctx, text, x, y, color, align) {
    const s = String(text).toUpperCase().split('').map(c => DEACC[c] || c), w = s.length * 4 - 1;
    let px = Math.round(align === 'right' ? x - w : align === 'center' ? x - w / 2 : x);
    ctx.fillStyle = color || C.muted;
    for (const ch of s) { const g = MICRO[ch] || MICRO[' ']; for (let i = 0; i < 15; i++) if (g[i] === '1') ctx.fillRect(px + (i % 3), y + ((i / 3) | 0), 1, 1); px += 4; }
    return w;
  }

  function logoImage(k) { return LOGO[k]; }
  HC.UI = { logoImage, micro, title, banner, sparkle, rays, tagline, variantFor, panel, plate, ribbon, burst, hexBadge, glyph, moveTexture, Menu, drawItem, lock, check, cross, bubble, Dialog, logo, dim, hints, backButton, hardShadow, rect, dgrad, button3d, star, lcd, streakBadge, vsBurst, BTN, C, F };
})(window.HC);

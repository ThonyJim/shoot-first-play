/* SHOOT FIRST! — boot, title (logo + demo clash + side menu), how-to, quick-match setup, settings (tabs) */
window.HC = window.HC || {};
(function (HC) {
  const U = HC.U, E = HC.Ease, A = (n, o) => HC.Audio && HC.Audio.sfx(n, o);
  const C = HC.COL, F = (...a) => HC.UI.F(...a);
  const MOVES = ['rock', 'paper', 'scissors'];
  const beats = (a, b) => (a === 'rock' && b === 'scissors') || (a === 'paper' && b === 'rock') || (a === 'scissors' && b === 'paper');
  const en = () => HC.Save.data.settings.lang === 'en';

  // ---------- shared demo-fight driver ----------
  function* demoFight(sc, P, R, y, gap, cx) {
    cx = cx || 240;
    const T = sc.tasks, restP = P.x, restR = R.x;
    while (true) {
      yield U.rand(0.8, 1.6);
      for (let s = 0; s < 3; s++) {
        HC.Hand.setPose(P, 'pump_up'); HC.Hand.setPose(R, 'pump_up');
        yield [T.tween(P, { y: y - 14 }, 0.12, E.outQuad), T.tween(R, { y: y - 14 }, 0.12, E.outQuad)];
        HC.Hand.setPose(P, 'pump_down'); HC.Hand.setPose(R, 'pump_down');
        yield [T.tween(P, { y: y + 4 }, 0.08, E.inQuad), T.tween(R, { y: y + 4 }, 0.08, E.inQuad)];
        if (sc.sound) A('count', { step: s, vol: 0.4 });
        yield 0.12;
      }
      const pm = U.pick(MOVES), rm = U.pick(MOVES);
      HC.Hand.setPose(P, pm + '_throw'); HC.Hand.setPose(R, rm + '_throw');
      yield [T.tween(P, { x: cx - HC.Hand.front(P, pm) - gap, y }, 0.09, E.inCubic), T.tween(R, { x: cx + HC.Hand.front(R, rm) + gap, y }, 0.09, E.inCubic)];
      HC.Hand.setPose(P, pm); HC.Hand.setPose(R, rm);
      const cy = y - 2, res = pm === rm ? 0 : beats(pm, rm) ? 1 : -1;
      const col = HC.MOVE_COL[res >= 0 ? pm : rm];
      HC.hitstop(0.08); HC.Cam.shake(0.4);
      HC.VFX.flare(cx, cy, { r: 48, color: col, dur: 0.4 });
      HC.VFX.ring(cx, cy, { r1: 70, th: 3, color: col, dur: 0.4 });
      HC.VFX.spark(cx, cy, 20, { colors: [col, C.paper], max: 260 });
      if (sc.sound) A(res === 0 ? 'clash_tie' : (res > 0 ? pm : rm) === 'rock' ? 'clash_rock' : (res > 0 ? pm : rm) === 'paper' ? 'clash_paper' : 'clash_scissors', { vol: 0.5 });
      sc.stage && sc.stage.excite(0.8);
      const L = res > 0 ? R : res < 0 ? P : null;
      if (L) { L.fx.flash = 1; T.tween(L.fx, { flash: 0 }, 0.3); HC.Hand.setPose(L, 'claw'); }
      yield [T.tween(P, { x: restP - (res <= 0 ? 20 : 0) }, 0.35, E.outCubic), T.tween(R, { x: restR + (res >= 0 ? 20 : 0) }, 0.35, E.outCubic)];
      yield 0.5;
      yield [T.tween(P, { x: restP, y }, 0.4, E.outCubic), T.tween(R, { x: restR, y }, 0.4, E.outCubic), HC.Hand.blendTo(T, P, 'idle', 0.4), HC.Hand.blendTo(T, R, 'idle', 0.4)];
    }
  }
  HC.demoFight = demoFight;

  // ---------- boot: user logo at 1x + tap to start (unlocks audio) ----------
  HC.scenes.boot = {
    enter() {
      this.t = 0; HC.wantFullscreen = HC.isTouch && HC.canFullscreen && HC.Save.data.settings.fullscreen !== false;
    },

    update(dt) {
      this.t += dt; HC.VFX.update(dt);
      if (HC.Input.anyPressed && this.t > 0.3) {
        HC.Audio && HC.Audio.init(); A('go');
        // invite link (?sala=CODE): straight to the join screen
        if (HC.pendingRoom) { const code = HC.pendingRoom; HC.pendingRoom = null; try { history.replaceState(null, '', location.pathname); } catch (e) { /* file:// */ } HC.go('online', { join: code }); }
        else HC.go('title');
      }
    },
    draw(ctx) {
      // full-screen start art: the poster with its rays and both forearms continued in pixels to the screen edges
      // (tools/extract_logo_final.py -> boot); falls back to the poster over in-game rays while it loads
      ctx.fillStyle = C.bg; ctx.fillRect(0, 0, HC.W, HC.H);
      // in-game pastel rays, tilted to follow the poster's own rays (up to the right, down to the left), behind the poster
      const rc = (HC.LOGO_META && HC.LOGO_META.poster.rays) || [133, 165], RX = 114 + rc[0], RY = 2 + rc[1];
      if ((HC.bootRays || 3) === 3) bootDeco(ctx, this.t, RX, RY);
      else if (HC.bootRays === 2) {
        // two bundles per side, one along each direction of the poster's rays
        HC.UI.rays(ctx, RX, RY, this.t, { n: 8, spread: 14, gap: 108, tilt: -0.17 });
        HC.UI.rays(ctx, RX, RY, this.t, { n: 8, spread: 14, gap: 108, tilt: -0.45, seed: 3 });
      } else HC.UI.rays(ctx, RX, RY, this.t, { n: 14, spread: 40, gap: 110, tilt: -0.3 });
      for (let k = 0; k < 4; k++) { const lv = 1 - k * 0.25; HC.Px.ditherRect(ctx, k * 4, 0, 4, HC.H, C.bg, lv); HC.Px.ditherRect(ctx, HC.W - (k + 1) * 4, 0, 4, HC.H, C.bg, lv); }
      HC.UI.logo(ctx, 240, 2, this.t, 'poster');
      if ((HC.bootRays || 3) !== 3) {
        const sp = [[46, 40, C.sun], [432, 30, C.coral], [104, 248, C.paperM], [380, 252, C.sun], [150, 22, C.coral], [336, 16, C.paperM]];
        sp.forEach(([x, y, c], i) => { if (Math.sin(this.t * 3 + i * 1.7) > -0.3) HC.UI.sparkle(ctx, x, y, 3 + (i % 2), c); });
      }
      HC.VFX.draw(ctx, 'world');
      if (Math.floor(this.t * 2) % 2 === 0) {
        const s = HC.t('press');
        const b = HC.UI.banner(ctx, 240, 244, s, { scale: 1, h: 15, plain: true, textColor: C.ink, kind: 'butter', minW: HC.Font.measure(s) + 44 });
        HC.UI.sparkle(ctx, b.x + 7, b.y + 7, 3, C.coral); HC.UI.sparkle(ctx, b.x + b.w - 8, b.y + 7, 3, C.coral);
      }
      footnote(ctx);
    },
  };
  // ---------- start screen decoration (no rays): scattered 4-point stars, crosses and slanted strokes, like the
  // poster's own sparkles and burst chips; placed once with a fixed seed, never over the poster art or the ribbon
  const DECO_COLS = [['#FE786E', '#FE9F81', '#FFEEB1'], ['#6FBFB9', '#A9DDDF', '#E4F2EF'], ['#FEC951', '#FED892', '#FFFCD2'],
    ['#D9AAD7', '#E8C8F0', '#FBF2FD'], ['#E8A6D1', '#F2C4E2', '#FCEFF8'], ['#7F9BD8', '#B1C6E6', '#E4ECF8']];
  let deco = null;
  function buildDeco(RX, RY) {
    const im = HC.UI.logoImage && HC.UI.logoImage('poster'); if (!im || !im.complete || !im.width) return null;
    const c = HC.makeCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const A = g.getImageData(0, 0, im.width, im.height).data, PX = 240 - (im.width >> 1), PY = 2;
    const solid = (x, y) => { x -= PX; y -= PY; return x >= 0 && y >= 0 && x < im.width && y < im.height && A[(y * im.width + x) * 4 + 3] > 0; };
    const clear = (x, y, r) => { for (let dy = -r; dy <= r; dy += 2) for (let dx = -r; dx <= r; dx += 2) if (solid(x + dx, y + dy)) return false; return true; };
    let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const items = [], taken = [];
    const free = (x, y, r) => taken.every(([tx, ty, tr]) => Math.hypot(tx - x, ty - y) > tr + r + 6);
    const banned = (x, y, r) => (y + r > 236 && x > 150 && x < 330) || (y > 254 && (x < 34 || x > 420)) || x < 6 + r || x > 474 - r || y < 4 + r || y > 266 - r;
    const want = [['star', 6, 6, 9], ['star', 9, 3, 5], ['cross', 12, 2, 3], ['chip', 16, 4, 6]];
    for (const [kind, n, r0, r1] of want) {
      let made = 0, tries = 0;
      while (made < n && tries++ < 600) {
        const x = Math.round(8 + rnd() * 464), y = Math.round(6 + rnd() * 258), r = Math.round(r0 + rnd() * (r1 - r0));
        if (banned(x, y, r) || !clear(x, y, r + 3) || !free(x, y, r)) continue;
        // strokes only around the clash, pointing away from it (like the burst chips in the poster)
        const ang = Math.atan2(y - RY, x - RX), dist = Math.hypot(x - RX, y - RY);
        if (kind === 'chip' && (dist < 120 || dist > 250)) continue;
        items.push({ kind, x, y, r, ang, col: DECO_COLS[Math.floor(rnd() * DECO_COLS.length)], ph: rnd() * 6.28, sp: 1.5 + rnd() * 2 });
        taken.push([x, y, r]); made++;
      }
    }
    return items;
  }
  // 4-point star like the poster's: pixels inside a fat astroid (|dx|^.62 + |dy|^.62 <= r^.62), darker rim, light core
  function star4(ctx, x, y, r, col) {
    const R = Math.ceil(r + 2), P = 0.62, q = (v) => Math.pow(v, P);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const v = q(Math.abs(dx)) + q(Math.abs(dy));
      if (v <= q(r * 0.4)) ctx.fillStyle = col[2];
      else if (v <= q(r)) ctx.fillStyle = col[1];
      else if (v <= q(r + 1.6)) ctx.fillStyle = col[0];
      else continue;
      ctx.fillRect(x + dx, y + dy, 1, 1);
    }
  }
  function bootDeco(ctx, t, RX, RY) {
    if (!deco) deco = buildDeco(RX, RY);
    if (!deco) return;
    for (const d of deco) {
      const tw = Math.sin(t * d.sp + d.ph);
      if (d.kind === 'star') { if (tw > -0.85) star4(ctx, d.x, d.y, Math.max(2, d.r - (tw < 0 ? 1 : 0)), d.col); }
      else if (d.kind === 'cross') {
        if (tw < -0.6) continue;
        ctx.fillStyle = d.col[0]; ctx.fillRect(d.x - d.r, d.y, d.r * 2 + 1, 1); ctx.fillRect(d.x, d.y - d.r, 1, d.r * 2 + 1);
        if (tw > 0.4) { ctx.fillStyle = d.col[2]; ctx.fillRect(d.x, d.y, 1, 1); }
      } else {
        // slanted stroke, 2 px thick, pointing away from the clash; drifts a little outwards and back
        const L = d.r * 2, off = Math.round((tw + 1) * 1.5), ca = Math.cos(d.ang), sa = Math.sin(d.ang);
        for (let k = 0; k < L; k++) {
          ctx.fillStyle = k >= L - 2 ? d.col[1] : d.col[0];
          ctx.fillRect(Math.round(d.x + (k + off) * ca), Math.round(d.y + (k + off) * sa), 2, 2);
        }
      }
    }
  }

  // small print in the bottom corners (3x5 micro font): version left, test-mode tag right
  function footnote(ctx) {
    HC.UI.micro(ctx, 'V0.4', 3, 263, C.grey2);
    if (HC.Save.data.settings.testAll) HC.UI.micro(ctx, en() ? 'TEST MODE' : 'MODO PRUEBAS', 477, 263, C.grey2, 'right');
  }
  HC.footnote = footnote;

  // 9x9 menu icons (brand/mockup-menu.png): fist, tower, watch, question, globe, gear
  const ICONS = {
    play: ['..XXXX...', '.XOOOOX..', 'XOOOOOOX.', 'XOXOXOXOX', 'XOOOOOOOX', 'XOOOOOOX.', '.XOOOOX..', '..XXXX...', '.........'],
    tower: ['...XXX...', '..XOOOX..', '..XOXOX..', '..XOOOX..', '.XOOOOOX.', '.XOXOXOX.', '.XOOOOOX.', 'XOOOOOOOX', 'XXXXXXXXX'],
    hand: ['..XXXXX..', '..XOOOX..', '.XXXXXXX.', '.XOOOOOX.', '.XOXOXOX.', '.XOOOOOX.', '.XXXXXXX.', '..XOOOX..', '..XXXXX..'],
    how: ['..XXXXX..', '.XOOOOOX.', '.XOX.XOX.', '....XOX..', '...XOX...', '...XOX...', '...XXX...', '...XOX...', '...XXX...'],
    online: ['..XXXXX..', '.XOXOXOX.', 'XOOXOXOOX', 'XXXXXXXXX', 'XOOXOXOOX', 'XXXXXXXXX', 'XOOXOXOOX', '.XOXOXOX.', '..XXXXX..'],
    settings: ['...XXX...', '.X.XOX.X.', '..XXOXX..', 'XXXOOOXXX', 'XOOO.OOOX', 'XXXOOOXXX', '..XXOXX..', '.X.XOX.X.', '...XXX...'],
  };
  const ICOL = { play: C.coral, tower: C.sky, hand: C.lcd, how: C.sun, online: C.mint, settings: C.lilac };
  function menuIcon(name) {
    return (ctx, x, y, w, h) => {
      const g = ICONS[name], ix = x + 8, iy = y + Math.floor((h - 9) / 2);
      for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const c = g[j][i]; if (c === '.') continue; ctx.fillStyle = c === 'X' ? C.ink : ICOL[name]; ctx.fillRect(ix + i, iy + j, 1, 1); }
    };
  }

  // ---------- title ----------
  HC.scenes.title = {
    enter() {
      this.t = 0; this.stage = new HC.Stage('arena'); this.sound = false;
      HC.Audio && HC.Audio.playMusic('menu');
      const y = 178;
      this.P = HC.Hand.create(HC.playerCos(), { x: 44, y, scale: 1.35 });
      const rc = U.chance(0.5) ? HC.renderCos(U.pick(HC.RIVALS).cos) : HC.randomCos();
      this.R = HC.Hand.create(rc, { x: 232, y, scale: 1.35, flip: true });
      this.P.x = -120; this.R.x = 400;
      this.tasks.tween(this.P, { x: 44 }, 0.5, E.outCubic); this.tasks.tween(this.R, { x: 232 }, 0.5, E.outCubic);
      this.tasks.run(function* (sc) { yield 0.55; yield* demoFight(sc, sc.P, sc.R, y, 3, 138); }(this));
      const S = HC.Save.data.settings;
      const B = (label, fn, o) => Object.assign({ type: 'button', label, onClick: fn }, o || {});
      const items = [
        B(() => HC.t('play'), () => HC.go(S.howSeen ? 'quick' : 'howto', { next: 'quick' }), { primary: true, icon: menuIcon('play'), scale: 2, h: 24 }),
        B(() => HC.t('tower'), () => HC.go('tower'), { kind: 'secondary', icon: menuIcon('tower') }),
        B(() => HC.t('myhand'), () => HC.go('workshop', { back: 'title' }), { kind: 'mint', icon: menuIcon('hand') }),
        B(() => HC.t('how_to'), () => HC.go('howto', { next: 'title' }), { icon: menuIcon('how') }),
        B(() => HC.t('online'), () => HC.go('online'), { kind: 'lav', icon: menuIcon('online') }),
        B(() => HC.t('settings'), () => HC.go('settings'), { icon: menuIcon('settings') }),
      ];
      let yy = 52;
      items.forEach((it) => { it.x = 304; it.y = yy; it.w = 158; it.h = it.h || 18; yy += it.h + 9; });
      this.menu = new HC.UI.Menu(items);
      this.onlineMsg = 0;
    },
    update(dt, rdt) {
      this.t += rdt; this.stage.update(dt); HC.VFX.update(dt);
      HC.Hand.update(this.P, dt); HC.Hand.update(this.R, dt);
      this.menu.update(rdt);
      const on = this.menu.focus === 4;
      this.onlineMsg = U.clamp(this.onlineMsg + (on ? rdt : -rdt) * 4, 0, 1);
    },
    draw(ctx) {
      const cam = HC.Cam;
      ctx.save(); ctx.translate(cam.ox, cam.oy);
      this.stage.draw(ctx);
      HC.Hand.draw(ctx, this.R); HC.Hand.draw(ctx, this.P);
      HC.VFX.draw(ctx, 'world');
      ctx.restore();
      HC.UI.logo(ctx, 142, 2, this.t, 'l');
      HC.UI.sparkle(ctx, 22, 30, 4, C.sun); HC.UI.sparkle(ctx, 266, 22, 3, C.coral); HC.UI.sparkle(ctx, 262, 120, 3, C.teal); HC.UI.sparkle(ctx, 284, 200, 3, C.sky);
      // menu panel (brand/mockup-menu.png): double frame, "MODO ARCADE" header with a dotted rule
      HC.UI.panel(ctx, 292, 26, 182, 212, { fill: C.paper, shadow: 4, double: true });
      F(ctx, HC.t('arcade_mode'), 383, 33, { align: 'center', color: C.muted });
      ctx.fillStyle = C.sand; for (let x = 300; x < 466; x += 3) ctx.fillRect(x, 43, 2, 1);
      this.menu.draw(ctx);
      const st = HC.Save.data.stats;
      const line = HC.t('stats') + ' ' + st.wins + '   ' + HC.t('best_streak') + ' ' + (st.bestStreak || 0);
      F(ctx, line, 383, 226, { align: 'center', color: C.muted });
      footnote(ctx);
      HC.VFX.draw(ctx, 'top');
    },
  };

  // ---------- how to play (3 steps) ----------
  HC.scenes.howto = {
    enter(p) { this.p = p || {}; this.page = 0; this.t = 0; this.stage = new HC.Stage('dojo'); },
    finish() { HC.Save.data.settings.howSeen = true; HC.Save.save(); HC.go(this.p.next || 'title'); },
    update(dt, rdt) {
      this.t += rdt; this.stage.update(dt);
      const I = HC.Input;
      if (I.keyPressed('Escape')) { A('ui_back'); HC.Save.data.settings.howSeen = true; HC.Save.save(); HC.go(this.p.next === 'settings' ? 'settings' : 'title'); return; }
      const backTap = I.pressed && I.x < 160 && this.page > 0;
      if (backTap || (I.keyPressed('ArrowLeft', 'KeyA') && this.page > 0)) { this.page--; this.t = 0; A('ui_back'); return; }
      if (I.pressed || I.keyPressed('Enter', 'Space', 'ArrowRight', 'KeyD')) { A('ui_click'); this.page++; this.t = 0; if (this.page > 2) this.finish(); }
    },
    draw(ctx) {
      this.stage.draw(ctx); HC.UI.dim(ctx, 0.5);
      const UI = HC.UI, page = Math.min(2, this.page);
      UI.panel(ctx, 40, 20, 400, 226, { fill: C.paper, shadow: 4, double: true, header: C.butter, headerH: 22 });
      HC.UI.title(ctx, HC.t('how_to') + '  ' + (page + 1) + '/3', 240, 25, 2, 'hero');
      if (page === 0) {
        // triangle of glyphs with arrows
        const pts = { rock: [240, 70], scissors: [320, 170], paper: [160, 170] };
        const big = (m, x, y) => { UI.panel(ctx, x - 22, y - 22, 44, 44, { fill: C.paper, shadow: 2 }); ctx.save(); ctx.translate(x - 13, y - 13); ctx.scale(3, 3); UI.glyph(ctx, m, 0, 0, HC.MOVE_COL[m], null); ctx.restore(); F(ctx, HC.t(m), x, y + 26, { align: 'center', color: C.ink }); };
        const arrow = (a, b) => { const [x0, y0] = pts[a], [x1, y1] = pts[b]; const mx = x0 + (x1 - x0) * 0.75, my = y0 + (y1 - y0) * 0.75; HC.Px.line(ctx, x0 + (x1 - x0) * 0.25, y0 + (y1 - y0) * 0.25, mx, my, C.ink, 2); HC.Px.disc(ctx, mx, my, 3, C.p1); };
        arrow('rock', 'scissors'); arrow('scissors', 'paper'); arrow('paper', 'rock');
        big('rock', ...pts.rock); big('scissors', ...pts.scissors); big('paper', ...pts.paper);
        F(ctx, HC.t('how1'), 240, 214, { align: 'center', color: C.ink, maxWidth: 380 });
      } else if (page === 1) {
        UI.hexBadge(ctx, 240, 90, 70, 40, C.sun);
        F(ctx, String(Math.max(1, 20 - Math.floor(this.t * 3) % 20)).padStart(2, '0'), 240, 79, { align: 'center', scale: 3, color: C.ink });
        for (let i = 0; i < 3; i++) { const x = 210 + i * 22, on = i < Math.floor(this.t) % 4; ctx.fillStyle = C.ink; ctx.fillRect(x - 1, 129, 16, 22); ctx.fillStyle = on ? C.sun : C.cloud; ctx.fillRect(x, 130, 14, 20); if (on) F(ctx, '!', x + 7, 136, { align: 'center', color: C.ink }); }
        F(ctx, HC.t('how2'), 240, 170, { align: 'center', color: C.ink, maxWidth: 360 });
      } else {
        const hist = [['rock', 'scissors', 'win'], ['paper', 'paper', 'tie'], ['scissors', 'paper', 'win'], ['rock', 'paper', 'lose']];
        hist.forEach((h, i) => { const x = 170 + i * 36, y = 70; ctx.fillStyle = C.ink; ctx.fillRect(x, y, 30, 16); ctx.fillStyle = h[2] === 'win' ? C.sun : h[2] === 'lose' ? '#C9D6FF' : C.cloud; ctx.fillRect(x + 1, y + 1, 28, 14); UI.glyph(ctx, h[0], x + 3, y + 4, HC.MOVE_COL[h[0]], null); UI.glyph(ctx, h[1], x + 17, y + 4, HC.MOVE_COL[h[1]], null); });
        UI.panel(ctx, 206, 100, 68, 16, { fill: C.sun, shadow: 2 }); F(ctx, 'X3 ' + HC.t('streak'), 240, 105, { align: 'center', color: C.ink });
        HC.UI.title(ctx, HC.t('s3'), 240, 128, 3, 'hero');
        F(ctx, HC.t('how3'), 240, 170, { align: 'center', color: C.ink, maxWidth: 360 });
      }
      if (Math.floor(HC.Time.t * 2) % 2) F(ctx, 'ENTER >>', 428, 232, { align: 'right', color: C.ink2 });
      F(ctx, 'ESC: ' + HC.t('back'), 52, 232, { color: C.ink2 });
    },
  };

  // ---------- quick match setup (3 columns) ----------
  HC.scenes.quick = {
    enter() {
      this.t = 0; this.stage = new HC.Stage('arena');
      HC.Audio && HC.Audio.playMusic('menu');
      const S = HC.Save.data.settings;
      this.pPort = HC.Hand.portrait(HC.playerCos(), 64, 64, false);
      this.reroll(true);
      const sel = (label, key, options, y) => ({ type: 'select', x: 140, y, w: 200, h: 20, valueW: 96, label, options, get: () => S[key], set: v => { S[key] = v; HC.Save.save(); } });
      const bo = n => () => (en() ? 'BEST OF ' : 'AL MEJOR DE ') + n;
      const items = [
        HC.UI.backButton(() => HC.go('title')),
        sel(() => HC.t('difficulty'), 'difficulty', [{ value: 'medium', label: () => HC.t('medium') }, { value: 'hard', label: () => HC.t('hard') }, { value: 'ultra', label: () => HC.t('ultra') }], 54),
        sel(() => HC.t('format'), 'format', [{ value: 3, label: bo(3) }, { value: 5, label: bo(5) }, { value: 7, label: bo(7) }], 80),
        sel(() => HC.t('timerule'), 'timeRule', [{ value: 'fault', label: () => HC.t('rule_fault') }, { value: 'random', label: () => HC.t('rule_random') }], 106),
        { type: 'button', x: 18, y: 152, w: 100, h: 18, label: () => HC.t('edit'), onClick: () => HC.go('workshop', { back: 'quick' }) },
        { type: 'button', x: 362, y: 152, w: 100, h: 18, label: () => '< ' + (en() ? 'NEW' : 'OTRO') + ' > (R)', onClick: () => { this.reroll(); A('ui_click'); } },
        { type: 'button', x: 170, y: 178, w: 140, h: 30, label: () => HC.t('fight'), primary: true, scale: 2, onClick: () => this.start() },
      ];
      this.menu = new HC.UI.Menu(items); this.menu.focus = 6;
    },
    reroll(first) {
      this.rivalCos = HC.randomCos(); this.rivalName = U.pick(HC.QUICK_NAMES);
      this.rPort = HC.Hand.portrait(this.rivalCos, 64, 64, true);
    },
    start() {
      const S = HC.Save.data.settings, lvl = S.difficulty;
      const rival = { id: 'quick_' + this.rivalName, name: { es: this.rivalName, en: this.rivalName }, short: this.rivalName, ai: lvl, pers: null, stage: 'arena', scale: 1, cos: this.rivalCos };
      HC.go('battle', { mode: 'quick', rival, difficulty: lvl, toWin: Math.ceil(S.format / 2), timeRule: S.timeRule });
    },
    update(dt, rdt) {
      this.t += rdt; this.stage.update(dt); HC.VFX.update(dt);
      this.menu.update(rdt);
      if (HC.Input.keyPressed('Escape')) { A('ui_back'); HC.go('title'); }
      if (HC.Input.keyPressed('KeyR')) { this.reroll(); A('ui_click'); }
    },
    draw(ctx) {
      const UI = HC.UI;
      this.stage.draw(ctx); UI.dim(ctx, 0.35);
      HC.UI.title(ctx, HC.t('config'), 240, 9, 2, 'hero');
      // player column
      UI.panel(ctx, 8, 32, 120, 144, { fill: C.paper, shadow: 3, header: C.p1, headerH: 14 });
      F(ctx, HC.t('you_name'), 68, 36, { align: 'center', color: C.paper, outline: C.ink });
      UI.panel(ctx, 34, 54, 68, 68, { fill: C.sky2, shadow: 2 }); ctx.drawImage(this.pPort, 36, 56);
      F(ctx, HC.t('myhand'), 68, 130, { align: 'center', color: C.ink });
      // rival column
      UI.panel(ctx, 352, 32, 120, 144, { fill: C.paper, shadow: 3, header: C.p2, headerH: 14 });
      F(ctx, 'RIVAL', 412, 36, { align: 'center', color: C.paper, outline: C.ink });
      UI.panel(ctx, 378, 54, 68, 68, { fill: C.sky2, shadow: 2 }); ctx.drawImage(this.rPort, 380, 56);
      F(ctx, this.rivalName, 412, 128, { align: 'center', color: C.ink });
      const lvl = HC.Save.data.settings.difficulty, stars = lvl === 'ultra' ? 3 : lvl === 'hard' ? 2 : 1;
      for (let i = 0; i < 3; i++) HC.UI.star(ctx, 396 + i * 12, 139, i < stars);
      // options column
      UI.panel(ctx, 134, 32, 212, 102, { fill: C.paper, shadow: 3, header: C.butter, headerH: 14 });
      F(ctx, en() ? 'RULES' : 'REGLAS', 240, 36, { align: 'center', color: C.ink });
      const desc = { medium: ['IA CASUAL CON SESGOS HUMANOS', 'CASUAL AI WITH HUMAN BIASES'], hard: ['LEE TUS PATRONES', 'READS YOUR PATTERNS'], ultra: ['ANALIZA TU PSICOLOGÍA', 'ANALYZES YOUR PSYCHOLOGY'] }[lvl][en() ? 1 : 0];
      F(ctx, desc, 240, 140, { align: 'center', color: C.ink, outline: C.paper });
      this.menu.draw(ctx);
      UI.hints(ctx, HC.t('menu_hints'));
      HC.VFX.draw(ctx, 'top');
    },
  };

  // ---------- settings (tabs) ----------
  const TABS = [['AUDIO', 'AUDIO'], ['PANTALLA', 'DISPLAY'], ['JUEGO', 'GAME'], ['DATOS', 'DATA']];
  HC.scenes.settings = {
    enter() { this.stage = new HC.Stage('arena'); this.credits = false; this.resetArm = 0; this.tab = 0; this.build(); },
    build() {
      const S = HC.Save.data.settings, save = () => HC.Save.save();
      const sel = (label, key, options, after) => ({ type: 'select', label, options, valueW: 100, get: () => S[key], set: v => { S[key] = v; save(); after && after(v); } });
      const onoff = [{ value: true, label: () => HC.t('on') }, { value: false, label: () => HC.t('off') }];
      const bo = n => () => (en() ? 'BEST OF ' : 'AL MEJOR DE ') + n;
      const tabs = [
        [{ type: 'slider', label: () => HC.t('music'), get: () => S.music, set: v => { S.music = v; HC.Audio && HC.Audio.setMusicVolume(v); save(); } },
         { type: 'slider', label: () => HC.t('sfx'), get: () => S.sfx, set: v => { S.sfx = v; HC.Audio && HC.Audio.setSfxVolume(v); A('point'); save(); } }],
        [sel(() => HC.t('language'), 'lang', [{ value: 'es', label: 'ESPAÑOL' }, { value: 'en', label: 'ENGLISH' }]),
         sel(() => HC.t('reduce_flash'), 'reduceFlash', onoff),
         sel(() => HC.t('screen_shake'), 'shake', onoff),
         sel(() => HC.t('crt'), 'crt', onoff, v => HC.applyCRT(v))]
          .concat(HC.canFullscreen ? [sel(() => (en() ? 'FULL SCREEN' : 'PANTALLA COMPLETA'), 'fullscreen', onoff, v => { if (v) { HC.wantFullscreen = true; HC.setFullscreen(true); } else HC.setFullscreen(false); })] : []),
        [sel(() => HC.t('format'), 'format', [{ value: 3, label: bo(3) }, { value: 5, label: bo(5) }, { value: 7, label: bo(7) }]),
         sel(() => HC.t('difficulty'), 'difficulty', [{ value: 'medium', label: () => HC.t('medium') }, { value: 'hard', label: () => HC.t('hard') }, { value: 'ultra', label: () => HC.t('ultra') }]),
         sel(() => HC.t('timerule'), 'timeRule', [{ value: 'fault', label: () => HC.t('rule_fault') }, { value: 'random', label: () => HC.t('rule_random') }]),
         sel(() => (en() ? 'TEST MODE' : 'MODO PRUEBAS'), 'testAll', onoff),
         { type: 'button', label: () => HC.t('how_to'), onClick: () => HC.go('howto', { next: 'settings' }) }],
        [{ type: 'button', label: () => HC.t('credits'), onClick: () => { this.credits = true; } },
         { type: 'button', kind: 'danger', label: () => this.resetArm > 0 ? HC.t('reset_q') : HC.t('reset'), onClick: () => {
           if (this.resetArm > 0) {
             HC.Save.reset(); this.resetArm = 0; A('fault_penalty'); HC.Cam.shake(0.4);
             const S2 = HC.Save.data.settings; HC.applyCRT(S2.crt);
             if (HC.Audio) { HC.Audio.setMusicVolume(S2.music); HC.Audio.setSfxVolume(S2.sfx); }
             const keep = this.tab; this.build(); this.tab = keep;
           } else { this.resetArm = 3; A('ui_denied'); }
         } }],
      ][this.tab];
      tabs.forEach((it, i) => { it.x = 130; it.y = 72 + i * 26; it.w = 220; it.h = 20; });
      const back = HC.UI.backButton(() => HC.go('title'));
      this.menu = new HC.UI.Menu([back].concat(tabs)); this.menu.focus = 1;
    },
    setTab(i) { this.tab = (i + TABS.length) % TABS.length; this.build(); A('ui_hover'); },
    update(dt, rdt) {
      this.stage.update(dt);
      if (this.resetArm > 0) this.resetArm = Math.max(0, this.resetArm - rdt);
      const I = HC.Input;
      if (this.credits) { if (I.pressed || I.keyPressed('Enter', 'Space', 'Escape')) { this.credits = false; A('ui_back'); } return; }
      if (I.keyPressed('KeyQ')) this.setTab(this.tab - 1);
      if (I.keyPressed('KeyE')) this.setTab(this.tab + 1);
      if (I.pressed) for (let i = 0; i < TABS.length; i++) { const x = 100 + i * 72; if (I.x >= x && I.x < x + 68 && I.y >= 38 && I.y < 54) { this.setTab(i); return; } }
      this.menu.update(rdt);
      if (I.keyPressed('Escape')) { A('ui_back'); HC.go('title'); }
    },
    draw(ctx) {
      const UI = HC.UI;
      this.stage.draw(ctx); UI.dim(ctx, 0.45);
      HC.UI.title(ctx, HC.t('settings'), 240, 11, 2, 'hero');
      UI.panel(ctx, 96, 52, 288, 150, { fill: C.paper, shadow: 4, double: true });
      for (let i = 0; i < TABS.length; i++) {
        const x = 100 + i * 72, on = i === this.tab;
        UI.panel(ctx, x, on ? 36 : 39, 68, on ? 17 : 14, { fill: on ? C.sun : C.paper, shadow: on ? 0 : 1, top: false });
        F(ctx, TABS[i][en() ? 1 : 0], x + 34, on ? 41 : 43, { align: 'center', color: C.ink });
      }
      F(ctx, 'Q <', 92, 42, { align: 'right', color: C.ink2, outline: C.paper }); F(ctx, '> E', 392, 42, { color: C.ink2, outline: C.paper });
      this.menu.draw(ctx);
      UI.hints(ctx, HC.t('menu_hints'));
      if (this.credits) {
        UI.dim(ctx, 0.6);
        UI.panel(ctx, 90, 38, 300, 222, { fill: C.paper, shadow: 4 });
        HC.UI.logo(ctx, 240, 46, 0, 'm');
        F(ctx, HC.t('credits_txt').split('\n').slice(1).join('\n'), 240, 144, { align: 'center', color: C.ink, maxWidth: 280 });
      }
    },
  };
})(window.HC);

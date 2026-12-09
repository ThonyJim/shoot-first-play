/* SHOOT FIRST! — El Taller de Manos: live preview, tabs (body, color, tattoo editor, nails, wrist), autosave */
window.HC = window.HC || {};
(function (HC) {
  const U = HC.U, E = HC.Ease, A = (n, o) => HC.Audio && HC.Audio.sfx(n, o);
  const C = HC.COL, F = (...a) => HC.UI.F(...a);
  // two rows of tabs: body / colour / tattoo / wrist, then the brand cosmetics (brand-guide §5)
  const TABS = ['base', 'tone', 'tattoo', 'wrist', 'nails', 'ring', 'bracelet', 'sleeve', 'trail'];
  const TAB_KEY = { base: 'body', tone: 'color', tattoo: 'tattoo', nails: 'nails', wrist: 'wrist', ring: 'ring', bracelet: 'bracelet', sleeve: 'sleeve', trail: 'trail' };
  const tabRect = (i) => i < 4 ? { x: 228 + i * 61, y: 28, w: 59, h: 14 } : { x: 228 + (i - 4) * 49, y: 43, w: 47, h: 13 };
  const DY = 12;                                   // content starts below the second tab row
  const GX = 234, GY = 52 + DY, CELL = 8, VIS = 12;
  // list scroll buttons (touch / mouse): up and down at the right edge of the list
  const SCR_UP = { x: 465, y: 50 + DY, w: 10, h: 14 }, SCR_DN = { x: 465, y: 223, w: 10, h: 14 };
  const inBox = (I, b) => I.x >= b.x - 2 && I.x < b.x + b.w + 2 && I.y >= b.y - 2 && I.y < b.y + b.h + 2;

  const STAMPS = {
    rayo: ['................', '.........kkkk...', '........kyyyk...', '.......kyyyk....', '......kyyyk.....', '.....kyyyykkk...', '....kyyyyyyyk...', '...kkkkyyyyk....', '......kyyyk.....', '.....kyyyk......', '....kyyyk.......', '...kyyk.........', '..kyk...........', '..kk............', '................', '................'],
    calavera: ['................', '.....kkkkkk.....', '...kkwwwwwwkk...', '..kwwwwwwwwwwk..', '..kwwwwwwwwwwk..', '.kwwkkkwwkkkwwk.', '.kwwkkkwwkkkwwk.', '.kwwkkkwwkkkwwk.', '..kwwwwkkwwwwk..', '...kwwwwwwwwk...', '....kwkwwkwk....', '....kwwwwwwk....', '.....kkkkkk.....', '................', '................', '................'],
    corazon: ['................', '................', '...kkk....kkk...', '..krrrk..krrrk..', '.krrwrrkkrrrrrk.', '.krwrrrrrrrrrrk.', '.krrrrrrrrrrrrk.', '.krrrrrrrrrrrrk.', '..krrrrrrrrrrk..', '...krrrrrrrrk...', '....krrrrrrk....', '.....krrrrk.....', '......krrk......', '.......kk.......', '................', '................'],
    tribal: ['................', '.k............k.', '.kk..........kk.', '..kk...kk...kk..', '..kkk.kkkk.kkk..', '...kkkkkkkkkk...', '....kkk..kkk....', '.....k....k.....', '....kk....kk....', '...kk..kk..kk...', '..kk..kkkk..kk..', '..k..kk..kk..k..', '.....k....k.....', '....kk....kk....', '................', '................'],
  };
  const SMAP = { '.': 0, k: 1, y: 6, w: 11, r: 4, R: 3 };
  const STAMP_NAMES = { rayo: { es: 'RAYO', en: 'BOLT' }, calavera: { es: 'CALAVERA', en: 'SKULL' }, corazon: { es: 'CORAZÓN', en: 'HEART' }, tribal: { es: 'TRIBAL', en: 'TRIBAL' } };

  HC.scenes.workshop = {
    enter(p) {
      this.back = (p && p.back) || 'title';
      this.t = 0; this.tab = 0; this.tool = 'pencil'; this.ink = 1; this.painting = false; this.listScroll = 0; this.undo = [];
      this.wheel = 0; this._wheel = (e) => { this.wheel += Math.sign(e.deltaY); };
      window.addEventListener('wheel', this._wheel, { passive: true });
      HC.Audio && HC.Audio.playMusic('menu');
      this.stage = new HC.Stage('dojo');
      const cos = HC.Save.data.cos;
      if (!cos.tattoo) cos.tattoo = new Uint8Array(256);
      this.hand = HC.Hand.create(HC.playerCos(), { x: 66, y: 132, scale: 2.7 });
      this.poseName = 'idle';
      this.buildMenu();
    },
    refresh() { this.hand.cos = HC.playerCos(); HC.Save.save(); },
    setPose(name) {
      const T = this.tasks;
      if (name === 'flex') { this.tasks.run(this.flex()); return; }
      // the whole throw from sheet 1 (idle, pump up, pump down, wind-up, throw, reveal), held on the reveal
      this.poseName = name; HC.Hand.play(this.hand, 'throw_' + name, { fps: 12 }); A('whoosh', { pitch: 1.6, vol: 0.5 });
    },
    *flex() {
      // threatening flex (sheet 4: challenge, crack, veins, shake, thrust, intro pose) + power flex (sheet 3)
      const T = this.tasks, h = this.hand, H = HC.Hand;
      const th = H.play(h, 'fist_threat', { fps: 8 });
      yield HC.waitUntil(() => th.t * th.fps >= 1); A('crack');
      yield HC.waitUntil(() => th.done);
      const pw = H.play(h, 'intro_power_flex', { fps: 10 }); A('power'); const p = H.pointOf(h, 30, -40);
      HC.VFX.flare(p[0], p[1], { r: 60, dur: 0.5 }); HC.VFX.embers(p[0], p[1], 16); HC.Cam.shake(0.3);
      for (let i = 0; i < 3; i++) { const a = U.rand(0, 6.28); HC.VFX.lightning(p[0], p[1], p[0] + Math.cos(a) * 44, p[1] + Math.sin(a) * 34, { dur: 0.3, glow: C.sun }); }
      yield HC.waitUntil(() => pw.done);
      yield 0.3;
      H.setPose(h, 'idle'); this.poseName = 'idle';
    },
    buildMenu() {
      const tab = TABS[this.tab], cos = HC.Save.data.cos;
      const items = [];
      if (tab === 'tattoo') {
        // tools + stamps as buttons
        const L = HC.Save.data.settings.lang;
        const tools = [['pencil', () => HC.t('pencil')], ['eraser', () => HC.t('eraser')]];
        tools.forEach(([id, lab], i) => items.push({ type: 'button', x: 370 + i * 50, y: 54 + DY, w: 46, h: 14, label: lab, tool: id, onClick: () => { this.tool = id; } }));
        Object.keys(STAMPS).forEach((s, i) => items.push({ type: 'button', x: 370 + (i % 2) * 50, y: 144 + DY + Math.floor(i / 2) * 18, w: 48, h: 14, label: () => STAMP_NAMES[s][HC.Save.data.settings.lang] || STAMP_NAMES[s].es, onClick: () => this.stamp(s) }));
        items.push({ type: 'button', x: 370, y: 186 + DY, w: 48, h: 14, label: () => (HC.Save.data.settings.lang === 'en' ? 'UNDO' : 'DESHACER'), onClick: () => this.doUndo() });
        items.push({ type: 'button', x: 420, y: 186 + DY, w: 48, h: 14, kind: 'danger', label: () => HC.t('clear'), onClick: () => { this.pushUndo(); cos.tattoo.fill(0); this.refresh(); A('stamp'); } });
      } else {
        const list = HC.CATALOG[tab];
        list.forEach((it, i) => {
          const unlocked = HC.Save.isUnlocked(it);
          items.push({
            type: 'custom', x: 232, y: 50 + DY + i * 14, w: 230, h: 13, item: it, disabled: !unlocked,
            onClick: () => this.equip(tab, it),
            draw: (ctx, x, y, w, h, focused) => this.drawRow(ctx, tab, it, x, y, w, h, focused, unlocked),
          });
        });
      }
      this.menu = new HC.UI.Menu(items); this.listScroll = 0;
      // nails and rings only show on an open hand: preview with paper
      if ((tab === 'nails' || tab === 'ring') && this.poseName !== 'paper' && this.poseName !== 'scissors' && this.hand) this.setPose('paper');
      if (tab !== 'tattoo') { const idx = HC.CATALOG[tab].findIndex(it => this.isEquipped(tab, it)); if (idx >= 0) this.menu.focus = idx; this.layoutList(); }
    },
    isEquipped(tab, it) {
      const cos = HC.Save.data.cos;
      if (tab === 'nails') return JSON.stringify(cos.nails) === JSON.stringify(it.v);
      return cos[tab] === it.id;
    },
    equip(tab, it) {
      const cos = HC.Save.data.cos;
      if (tab === 'nails') cos.nails = Object.assign({}, it.v); else cos[tab] = it.id;
      this.refresh();
      const p = HC.Hand.pointOf(this.hand, tab === 'wrist' || tab === 'bracelet' ? -8 : tab === 'sleeve' ? -24 : 20, -4);
      if (tab === 'trail') { HC.Hand.trail(it.id, p[0] + 30, p[1] - 10, 1); A('power', { vol: 0.5 }); this.savedT = 1.2; return; }
      HC.VFX.spark(p[0], p[1], 14, { colors: [C.paper, C.sun, C.paperM], max: 160, g: 120 });
      HC.VFX.ring(p[0], p[1], { r1: 40, th: 2, dur: 0.3, color: C.sun });
      this.savedT = 1.2;
    },
    pushUndo() { this.undo.push(Uint8Array.from(HC.Save.data.cos.tattoo)); if (this.undo.length > 30) this.undo.shift(); },
    doUndo() { const u = this.undo.pop(); if (!u) { A('ui_denied'); return; } HC.Save.data.cos.tattoo.set(u); this.refresh(); A('ui_back'); },
    stamp(name) {
      this.pushUndo();
      const cos = HC.Save.data.cos, rows = STAMPS[name];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = SMAP[(rows[y] || '')[x] || '.'] || 0; if (v) cos.tattoo[y * 16 + x] = v; }
      this.refresh(); A('stamp'); HC.Cam.shake(0.15);
    },
    drawRow(ctx, tab, it, x, y, w, h, focused, unlocked) {
      const eq = this.isEquipped(tab, it);
      ctx.fillStyle = C.ink; ctx.fillRect(x, y + h, w, 1);
      ctx.fillStyle = focused ? C.sun : eq ? '#D8F5E3' : unlocked ? C.paper : C.cloud;
      ctx.fillRect(x, y, w, h);
      if (focused) { ctx.fillStyle = C.ink; ctx.fillRect(x, y, 2, h); }
      // swatch for tones / nails
      let tx = x + 6;
      if (tab === 'tone' && HC.RAMPS[it.id]) { const r = HC.RAMPS[it.id]; for (let i = 1; i < 6; i++) { ctx.fillStyle = U.toHex(...r[i]); ctx.fillRect(x + 5 + (i - 1) * 3, y + 3, 3, 7); } tx = x + 24; }
      if (tab === 'nails') {
        const CM = HC.Hand.COSM || {}, rampOf = (c) => (CM.nail && CM.nail[c]) || HC.RAMPS['n_' + c] || HC.RAMPS.n_natural;
        if (it.v.style === 'holo') (CM.holo || []).forEach((c, k) => { if (k < 6) { ctx.fillStyle = U.toHex(...c); ctx.fillRect(x + 5 + k, y + 3, 1, 7); } });
        else { const r = it.v.style === 'goth' ? HC.RAMPS.n_negro : rampOf(it.v.style === 'natural' ? 'natural' : it.v.color); ctx.fillStyle = U.toHex(...r[3]); ctx.fillRect(x + 5, y + 3, 6, 7); }
        if (it.v.style === 'gradient') { ctx.fillStyle = U.toHex(...rampOf(it.v.color2)[3]); ctx.fillRect(x + 11, y + 3, 6, 7); }
        tx = x + 22;
      }
      const SW = HC.Hand.COSM && ({ ring: HC.Hand.COSM.ring, sleeve: HC.Hand.COSM.sleeve })[tab];
      if (SW && SW[it.id]) { for (let k = 1; k < 6; k++) { ctx.fillStyle = U.toHex(...SW[it.id][k]); ctx.fillRect(x + 5 + (k - 1) * 3, y + 3, 3, 7); } tx = x + 24; }
      if (tab === 'bracelet' && it.id !== 'none' && HC.Hand.COSM) { const B = it.id === 'trenza' ? HC.Hand.COSM.braid : it.id === 'cuentas' ? HC.Hand.COSM.beads : HC.Hand.COSM.scrunchie.slice(1); B.slice(0, 5).forEach((c, k) => { ctx.fillStyle = U.toHex(...c); ctx.fillRect(x + 5 + k * 3, y + 3, 3, 7); }); tx = x + 24; }
      if (tab === 'trail' && it.id !== 'none') { const col = { estrellas: C.sun, confeti: C.coral, rayos: C.mint }[it.id]; HC.UI.sparkle(ctx, x + 10, y + 6, 3, col); tx = x + 22; }
      F(ctx, HC.tn(it.name), tx, y + 3, { color: !unlocked ? C.grey2 : C.ink });
      if (eq) HC.UI.check(ctx, x + w - 12, y + 3, C.win);
      if (!unlocked) {
        const rv = HC.rivalById(it.unlock), qn = /^q(\d+)$/.exec(it.unlock || '');
        HC.UI.lock(ctx, x + w - 10, y + 3, C.ink2);
        F(ctx, qn ? qn[1] + (HC.Save.data.settings.lang === 'en' ? ' WINS' : ' VICT.') : (HC.Save.data.settings.lang === 'en' ? 'FLOOR ' : 'PISO ') + (rv ? HC.RIVALS.indexOf(rv) + 1 : '?'), x + w - 16, y + 3, { align: 'right', color: C.ink2 });
        if (focused) F(ctx, qn ? (HC.Save.data.stats.quickWins || 0) + '/' + qn[1] + HC.t('wins_n') : HC.t('unlock_by') + (rv ? rv.short : '?') + HC.t('in_tower'), 351, 254, { align: 'center', color: C.ink, outline: C.paper });
      }
    },
    update(dt, rdt) {
      this.t += rdt; this.stage.update(dt); if (this.savedT) this.savedT = Math.max(0, this.savedT - rdt); HC.VFX.update(dt); HC.Hand.update(this.hand, dt);
      const I = HC.Input;
      if (I.keyPressed('Escape')) { A('ui_back'); HC.go(this.back); return; }
      // back button
      if (I.pressed && I.x < 70 && I.y < 22) { A('ui_back'); HC.go(this.back); return; }
      // tabs
      let nt = this.tab;
      if (I.keyPressed('KeyQ', 'PageUp') || (TABS[this.tab] !== 'tattoo' && I.keyPressed('ArrowLeft'))) nt = (this.tab + TABS.length - 1) % TABS.length;
      if (I.keyPressed('KeyE', 'PageDown', 'Tab') || (TABS[this.tab] !== 'tattoo' && I.keyPressed('ArrowRight'))) nt = (this.tab + 1) % TABS.length;
      for (let i = 0; i < TABS.length; i++) { const r = tabRect(i); if (I.pressed && I.x >= r.x && I.x < r.x + r.w && I.y >= r.y && I.y < r.y + r.h + 2) nt = i; }
      if (nt !== this.tab) { this.tab = nt; A('card_flip'); this.buildMenu(); return; }
      // pose buttons
      const poses = ['rock', 'paper', 'scissors', 'flex'];
      poses.forEach((p, i) => { const x = 6 + i * 54; if (I.pressed && I.x >= x && I.x < x + 52 && I.y >= 236 && I.y < 252) { A('ui_click'); this.setPose(p); } });
      ['Digit1', 'Digit2', 'Digit3', 'Digit4'].forEach((k, i) => { if (I.keyPressed(k)) this.setPose(poses[i]); });
      // tattoo painting
      if (TABS[this.tab] === 'tattoo') {
        const cos = HC.Save.data.cos;
        // palette
        for (let i = 1; i < HC.INKS.length; i++) { const px = 370 + ((i - 1) % 5) * 13, py = 84 + DY + Math.floor((i - 1) / 5) * 13; if (I.pressed && I.x >= px && I.x < px + 11 && I.y >= py && I.y < py + 11) { this.ink = i; this.tool = 'pencil'; A('ui_click'); } }
        const gx = Math.floor((I.x - GX) / CELL), gy = Math.floor((I.y - GY) / CELL);
        const inGrid = gx >= 0 && gx < 16 && gy >= 0 && gy < 16;
        if (I.pressed && inGrid) { this.painting = true; this.pushUndo(); }
        if (I.keyPressed('KeyZ')) this.doUndo();
        if (!I.down) { if (this.painting) HC.Save.save(); this.painting = false; }
        if (this.painting && inGrid) {
          const v = this.tool === 'eraser' ? 0 : this.ink;
          if (cos.tattoo[gy * 16 + gx] !== v) { cos.tattoo[gy * 16 + gx] = v; this.hand.cos = HC.playerCos(); A('pencil'); }
        }
      }
      // scroll the list: tap the arrows (3 rows) or use the mouse wheel (1 row); focus stays inside the visible rows
      if (TABS[this.tab] !== 'tattoo' && this.menu.items.length > VIS) {
        let d = 0;
        if (I.pressed && inBox(I, SCR_UP)) { d = -3; I.pressed = false; }
        if (I.pressed && inBox(I, SCR_DN)) { d = 3; I.pressed = false; }
        if (this.wheel) { d += this.wheel; this.wheel = 0; }
        if (d) {
          const n = this.menu.items.length;
          this.listScroll = U.clamp(this.listScroll + d, 0, n - VIS);
          this.menu.focus = U.clamp(this.menu.focus, this.listScroll, this.listScroll + VIS - 1); A('ui_hover');
        }
      } else this.wheel = 0;
      this.menu.update(rdt);
      this.layoutList();
    },
    exit() { window.removeEventListener('wheel', this._wheel); },
    // scrolling list: 13 visible rows, keep the focused row in view
    layoutList() {
      if (TABS[this.tab] === 'tattoo') return;
      const n = this.menu.items.length, f = this.menu.focus;
      if (f < this.listScroll) this.listScroll = f;
      if (f >= this.listScroll + VIS) this.listScroll = f - VIS + 1;
      this.listScroll = U.clamp(this.listScroll, 0, Math.max(0, n - VIS));
      this.menu.items.forEach((it, i) => { const r = i - this.listScroll; it.y = 50 + DY + r * 14; it.offscreen = r < 0 || r >= VIS; });
    },
    draw(ctx) {
      const t = this.t, UI = HC.UI;
      this.stage.draw(ctx); UI.dim(ctx, 0.3);
      // preview pane
      UI.panel(ctx, 4, 26, 218, 206, { fill: C.sky2, shadow: 3 });
      ctx.save(); ctx.beginPath(); ctx.rect(6, 28, 214, 202); ctx.clip();
      HC.Px.ditherDisc(ctx, 110, 128, 80, C.paper, 0.35);
      ctx.fillStyle = 'rgba(79,168,232,0.5)'; for (let y = -3; y <= 3; y++) { const w = Math.round(80 * Math.sqrt(1 - y * y / 12)); ctx.fillRect(110 - w, 196 + y, w * 2, 1); }
      HC.Hand.draw(ctx, this.hand, [6, 28, 220, 230]);
      HC.VFX.draw(ctx, 'world');
      ctx.restore();
      if (this.savedT > 0) { UI.plate(ctx, 150, 34, 66, 12, C.win, 1, { shadow: 1 }); F(ctx, '+ ' + HC.t('saved'), 183, 37, { align: 'center', color: C.paper, outline: C.ink }); }
      // pose buttons
      const poses = [['rock', HC.t('rock')], ['paper', HC.t('paper')], ['scissors', HC.t('scissors')], ['flex', HC.t('flex')]];
      poses.forEach(([p, lab], i) => {
        const x = 6 + i * 54, act = this.poseName === p;
        UI.panel(ctx, x, 236, 52, 16, { fill: act ? C.sun : C.paper, shadow: act ? 1 : 2 });
        if (p !== 'flex' && HC.Font.measure(lab) <= 36) { UI.glyph(ctx, p, x + 3, 240, HC.MOVE_COL[p], null); F(ctx, lab, x + 14, 240, { color: C.ink }); }
        else if (p !== 'flex') F(ctx, lab, x + 26, 240, { align: 'center', color: C.ink });
        else F(ctx, lab, x + 26, 240, { align: 'center', color: C.ink });
      });
      // header
      UI.panel(ctx, 4, 4, 64, 17, { fill: C.paper, shadow: 2 });
      F(ctx, '< ' + HC.t('back'), 36, 9, { align: 'center', color: C.ink });
      HC.UI.title(ctx, HC.t('workshop'), 78, 6, 2, 'hero', 'left');
      // tabs
      TABS.forEach((tb, i) => {
        const r = tabRect(i), act = i === this.tab, brand = i >= 4;
        UI.panel(ctx, r.x, r.y - (act ? 2 : 0), r.w, r.h + (act ? 2 : 0), { fill: act ? C.sun : brand ? '#F4EBF7' : C.paper, shadow: act ? 0 : 1, top: false });
        F(ctx, HC.t(TAB_KEY[tb]), r.x + r.w / 2, r.y + (r.h - 7) / 2 - (act ? 1 : 0), { align: 'center', color: C.ink, maxWidth: r.w - 2 });
      });
      UI.panel(ctx, 226, 44 + DY + 1, 250, 206 - DY - 1, { fill: C.cream, shadow: 3 });
      if (TABS[this.tab] === 'tattoo') this.drawTattoo(ctx);
      else {
        ctx.save(); ctx.beginPath(); ctx.rect(228, 48 + DY, 246, 184 - DY); ctx.clip(); this.menu.draw(ctx); ctx.restore();
        const n = this.menu.items.length;
        if (n > VIS) {
          // arrow buttons + track
          const tTop = SCR_UP.y + SCR_UP.h + 2, tH = SCR_DN.y - 2 - tTop;
          ctx.fillStyle = C.grey; ctx.fillRect(469, tTop, 2, tH); ctx.fillStyle = C.ink2; ctx.fillRect(469, tTop + Math.round(tH * this.listScroll / n), 2, Math.max(4, Math.round(tH * VIS / n)));
          [[SCR_UP, -1, this.listScroll > 0], [SCR_DN, 1, this.listScroll + VIS < n]].forEach(([b, dir, on]) => {
            const yy = UI.button3d(ctx, b.x, b.y, b.w, b.h - 2, on ? 'secondary' : 'disabled', 'normal', { sparkles: false });
            ctx.fillStyle = on ? C.ink : C.grey2; const cy = yy + 4;
            for (let k = 0; k < 3; k++) ctx.fillRect(b.x + 5 - k, dir < 0 ? cy + k : cy + 2 - k, 1 + k * 2, 1);
          });
        }
      }
      F(ctx, 'Q < > E', 474, 9, { align: 'right', color: C.ink2, outline: C.paper });
      HC.VFX.draw(ctx, 'top');
    },
    drawTattoo(ctx) {
      const cos = HC.Save.data.cos, I = HC.Input;
      // grid
      ctx.fillStyle = C.ink; ctx.fillRect(GX - 2, GY - 2, 16 * CELL + 4, 16 * CELL + 4);
      const tone = HC.RAMPS[cos.tone] || HC.RAMPS.medio;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const v = cos.tattoo[y * 16 + x];
        ctx.fillStyle = v ? HC.INKS[v] : ((x + y) & 1 ? U.toHex(...tone[3]) : U.toHex(...tone[4]));
        ctx.fillRect(GX + x * CELL, GY + y * CELL, CELL, CELL);
      }
      const gx = Math.floor((I.x - GX) / CELL), gy = Math.floor((I.y - GY) / CELL);
      if (gx >= 0 && gx < 16 && gy >= 0 && gy < 16) { ctx.fillStyle = C.ink; ctx.fillRect(GX + gx * CELL, GY + gy * CELL, CELL, 1); ctx.fillRect(GX + gx * CELL, GY + gy * CELL + CELL - 1, CELL, 1); ctx.fillRect(GX + gx * CELL, GY + gy * CELL, 1, CELL); ctx.fillRect(GX + gx * CELL + CELL - 1, GY + gy * CELL, 1, CELL); }
      F(ctx, '16×16   Z: ' + (HC.Save.data.settings.lang === 'en' ? 'UNDO' : 'DESHACER'), GX + 64, GY + 16 * CELL + 6, { align: 'center', color: C.ink2 });
      // palette
      F(ctx, HC.Save.data.settings.lang === 'en' ? 'INK' : 'TINTA', 370, 74 + DY, { color: C.ink2 });
      for (let i = 1; i < HC.INKS.length; i++) {
        const px = 370 + ((i - 1) % 5) * 13, py = 84 + DY + Math.floor((i - 1) / 5) * 13;
        ctx.fillStyle = C.ink; ctx.fillRect(px - 1, py - 1, 13, 13);
        ctx.fillStyle = HC.INKS[i]; ctx.fillRect(px, py, 11, 11);
        if (i === this.ink && this.tool === 'pencil') { ctx.fillStyle = C.p1; ctx.fillRect(px - 2, py - 2, 15, 1); ctx.fillRect(px - 2, py + 12, 15, 1); ctx.fillRect(px - 2, py - 2, 1, 15); ctx.fillRect(px + 12, py - 2, 1, 15); }
      }
      F(ctx, HC.t('stamps'), 370, 134 + DY, { color: C.ink2 });
      this.menu.draw(ctx);
      const ti = this.menu.items.find(it => it.tool === this.tool);
      if (ti) { ctx.fillStyle = C.win; ctx.fillRect(ti.x, ti.y + ti.h + 2, ti.w, 2); }
      F(ctx, HC.Save.data.settings.lang === 'en' ? 'DRAW ON THE BACK OF YOUR HAND' : 'DIBUJA EN EL DORSO DE TU MANO', 351, 238, { align: 'center', color: C.ink2, maxWidth: 240 });
    },
  };
})(window.HC);

/* SHOOT FIRST! — Modo Torre "Ascenso a la Palma": 7-floor map, rival preview, dialog, unlocks */
window.HC = window.HC || {};
(function (HC) {
  const U = HC.U, E = HC.Ease, A = (n, o) => HC.Audio && HC.Audio.sfx(n, o);
  const C = HC.COL, F = (...a) => HC.UI.F(...a);
  const FLOOR_H = 26, BASE_Y = 246, TX = 60, TW = 118;

  function iconFor(cos, w, h, scale, flip) {
    if (HC.Hand.icon) return HC.Hand.icon(cos, 'idle', w, h, flip);
    const cv = HC.makeCanvas(w, h), cx = cv.getContext('2d');
    const st = HC.Hand.create(cos, { x: flip ? w - 6 : 6, y: Math.round(h / 2) + 1, scale, flip });
    st.breathe = false; HC.Hand.setPose(st, 'idle'); HC.Hand.draw(cx, st, [0, 0, w, h]);
    return cv;
  }
  function silhouette(src) {
    const cv = HC.makeCanvas(src.width, src.height), cx = cv.getContext('2d');
    const redo = () => { cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(src, 0, 0); cx.globalCompositeOperation = 'source-in'; cx.fillStyle = '#8B86A6'; cx.fillRect(0, 0, cv.width, cv.height); cx.globalCompositeOperation = 'source-over'; };
    redo(); setTimeout(redo, 120); setTimeout(redo, 600); return cv;
  }

  HC.scenes.tower = {
    enter(p) {
      p = p || {};
      this.t = 0; this.dialog = null;
      HC.Audio && HC.Audio.playMusic('tower');
      this.stage = new HC.Stage('cosmos');
      const beaten = HC.Save.data.tower.beaten;
      this.sel = U.clamp(p.autoFloor != null ? p.autoFloor : beaten, 0, HC.RIVALS.length - 1);
      this.icons = HC.RIVALS.map(r => { const ic = iconFor(HC.renderCos(r.cos), 56, 22, 0.42 * (r.scale || 1), true); return { ic, sil: silhouette(ic) }; });
      this.preview = null; this.buildPreview();
      // the Primordial Hand atop the tower
      this.topPort = HC.Hand.portrait({ base: 'titan', tone: 'dorado', wrist: 'none', nails: { style: 'natural' } }, 40, 40, false, 'paper');
      this.ports = HC.RIVALS.map(r => HC.Hand.portrait(HC.renderCos(r.cos), 64, 64, true));
      const items = [
        HC.UI.backButton(() => HC.go('title')),
        { type: 'button', x: 330, y: 226, w: 140, h: 24, label: () => HC.t('climb') + ' >', primary: true, scale: 1, onClick: () => this.fight() },
      ];
      this.menu = new HC.UI.Menu(items, { horizontal: true }); this.menu.focus = 1;
      if (p.autoFloor != null) this.camY = 0;
    },
    buildPreview() {
      const r = HC.RIVALS[this.sel];
      this.previewIn = 0;
    },
    available(i) { return !!HC.Save.data.settings.testAll || i <= HC.Save.data.tower.beaten; },
    fight() {
      const r = HC.RIVALS[this.sel];
      if (!this.available(this.sel)) { A('ui_denied'); return; }
      if ((HC.Save.data.tower.attempts[r.id] || 0) > 0) { A('go'); this.launch(true); return; }
      this.dialog = new HC.UI.Dialog(HC.tn(r.name), HC.tn(r.intro), r.boss ? C.boss : C.p2, this.ports[this.sel]);
      if (r.boss) { A('boss_roar'); HC.Cam.shake(0.6); }
    },
    launch(short) {
      const r = HC.RIVALS[this.sel];
      HC.go('battle', { mode: 'tower', rival: r, difficulty: r.ai, toWin: r.boss ? 5 : Math.ceil(r.format / 2), timeRule: HC.Save.data.settings.timeRule, short });
    },
    update(dt, rdt) {
      this.t += rdt; this.stage.update(dt); HC.VFX.update(dt);
      this.previewIn = Math.min(1, (this.previewIn || 0) + rdt * 4);
      if (Math.random() < 0.15) HC.VFX.motes(TX + TW / 2 - 20, 6, 40, 30, 1, U.pick(HC.GEM_COLORS));
      if (this.dialog) {
        this.dialog.update(rdt);
        if (this.dialog.done) {
          A('go'); this.launch(false); this.dialog = null;
        }
        return;
      }
      const I = HC.Input, n = HC.RIVALS.length;
      let ns = this.sel;
      if (I.keyPressed('ArrowUp', 'KeyW')) ns = Math.min(n - 1, this.sel + 1);
      if (I.keyPressed('ArrowDown', 'KeyS')) ns = Math.max(0, this.sel - 1);
      for (let i = 0; i < n; i++) { const y = BASE_Y - (i + 1) * FLOOR_H; if (I.pressed && I.x >= TX && I.x < TX + TW && I.y >= y && I.y < y + FLOOR_H) { if (ns === i && this.available(i)) { this.fight(); return; } ns = i; } }
      if (ns !== this.sel) { this.sel = ns; A('ui_hover'); this.buildPreview(); }
      if (I.keyPressed('Escape')) { A('ui_back'); HC.go('title'); return; }
      this.menu.items[1].disabled = !this.available(this.sel);
      this.menu.update(rdt);
    },
    draw(ctx) {
      const t = this.t, beaten = HC.Save.data.tower.beaten, UI = HC.UI, n = HC.RIVALS.length;
      const en = HC.Save.data.settings.lang === 'en';
      ctx.save(); ctx.translate(HC.Cam.ox, HC.Cam.oy);
      this.stage.draw(ctx);
      // the Primordial Palm atop the tower
      const tp = [TX + TW / 2, BASE_Y - n * FLOOR_H - 28];
      UI.burst(ctx, tp[0], tp[1], 16, 28, 12, C.coral, t * 0.3, C.ink); UI.burst(ctx, tp[0], tp[1], 12, 20, 12, C.sunL, t * 0.3 + 0.2, null);
      UI.panel(ctx, tp[0] - 22, tp[1] - 22, 44, 44, { fill: C.cloud, shadow: 2, border: C.boss });
      ctx.drawImage(this.topPort, tp[0] - 20, tp[1] - 20);
      // tower body
      ctx.fillStyle = C.ink; ctx.fillRect(TX - 7, BASE_Y - n * FLOOR_H - 3, TW + 14, n * FLOOR_H + 4);
      ctx.fillStyle = '#B8C4E0'; ctx.fillRect(TX - 6, BASE_Y - n * FLOOR_H - 2, TW + 12, n * FLOOR_H + 2);
      for (let i = 0; i < n; i++) {
        const r = HC.RIVALS[i], y = BASE_Y - (i + 1) * FLOOR_H, av = this.available(i), done = i < beaten, selected = i === this.sel;
        UI.panel(ctx, TX, y + 1, TW, FLOOR_H - 2, { fill: selected ? C.sun : done ? '#D8F5E3' : av ? C.paper : C.grey, shadow: 0, top: av });
        F(ctx, String(i + 1), TX + 9, y + 9, { color: r.boss ? C.boss : C.ink, align: 'center' });
        ctx.drawImage(av ? this.icons[i].ic : this.icons[i].sil, TX + TW - 60, y + 2);
        if (done) UI.check(ctx, TX + 18, y + 8, C.win);
        else if (!av) { UI.lock(ctx, TX + 20, y + 8, C.ink2); F(ctx, '???', TX + 34, y + 9, { color: C.ink2 }); }
        else { const tight = HC.Font.measure(r.short) > 40; F(ctx, r.short, TX + 18, y + 9, { color: C.ink, spacing: tight ? 0 : 1, outline: selected ? C.sun : C.paper }); }
        if (selected) { const ax = TX - 13 + Math.round(Math.sin(t * 6) * 2); ctx.fillStyle = C.ink; for (let k = 0; k < 5; k++) ctx.fillRect(ax + k, y + 7 + k, 1, 10 - k * 2); }
      }
      // ground
      ctx.fillStyle = C.ink; ctx.fillRect(0, BASE_Y, HC.W, 1);
      ctx.fillStyle = '#E8E0FF'; ctx.fillRect(0, BASE_Y + 1, HC.W, HC.H - BASE_Y);
      HC.VFX.draw(ctx, 'world');
      ctx.restore();
      // title + progress
      HC.UI.title(ctx, HC.t('tower_title'), 316, 7, 2, 'hero');
      const prog = HC.t('tower_progress') + Math.min(n, beaten + 1) + '/' + n;
      F(ctx, prog, 250, 26, { color: C.ink, outline: C.paper });
      for (let i = 0; i < n; i++) { const x = 320 + i * 11; ctx.fillStyle = C.ink; ctx.fillRect(x, 25, 9, 9); ctx.fillStyle = i < beaten ? C.win : i === beaten ? C.sun : C.cloud; ctx.fillRect(x + 1, 26, 7, 7); }
      if (beaten >= n) F(ctx, HC.t('tower_done'), 316, 38, { align: 'center', color: C.boss, outline: C.paper });
      // rival card
      const r = HC.RIVALS[this.sel], av = this.available(this.sel), k = E.outCubic(this.previewIn || 0);
      const px = 196 + Math.round((1 - k) * 30);
      UI.panel(ctx, px, 48, 276, 170, { fill: C.paper, shadow: 4, double: true, header: r.boss ? C.boss : C.p2, headerH: 14 });
      F(ctx, r.boss ? HC.t('boss') : HC.t('floor') + ' ' + (this.sel + 1), px + 8, 52, { color: C.paper, outline: C.ink });
      UI.panel(ctx, px + 8, 70, 68, 68, { fill: C.sky2, shadow: 2 });
      if (av) ctx.drawImage(this.ports[this.sel], px + 10, 72);
      else { F(ctx, '?', px + 42, 92, { align: 'center', scale: 4, color: C.grey2 }); }
      F(ctx, av ? HC.tn(r.name) : '???', px + 84, 72, { color: C.ink, maxWidth: 184 });
      if (av) {
        const stars = r.ai === 'ultra' ? 3 : r.ai === 'hard' ? 2 : 1;
        for (let i = 0; i < 3; i++) UI.star(ctx, px + 86 + i * 12, 94, i < stars);
        F(ctx, HC.t(r.ai), px + 126, 95, { color: C.ink2 });
        F(ctx, r.boss ? (en ? 'FIRST TO 5' : 'PRIMERO A 5') : (en ? 'BEST OF ' : 'AL MEJOR DE ') + r.format, px + 86, 110, { color: C.ink });
        const rec = HC.Save.data.records[r.id], att = HC.Save.data.tower.attempts[r.id] || 0;
        F(ctx, HC.t('attempts') + ' ' + att + (rec ? '   ' + HC.t('vs_record') + rec.w + '-' + rec.l : ''), px + 86, 124, { color: C.ink2 });
        const T = HC.AI.TELLS[r.pers] || {}, hon = T.honesty || 0;
        const tl = T.kind === 'scan' ? (en ? 'TELLS: SCANS YOU' : 'SEÑALES: TE ESCANEA') : (en ? 'TELLS: ' : 'SEÑALES: ') + (hon >= 0.8 ? (en ? 'VERY RELIABLE' : 'MUY FIABLES') : hon >= 0.65 ? (en ? 'RELIABLE' : 'FIABLES') : hon > 0.5 ? (en ? 'DOUBTFUL' : 'DUDOSAS') : (en ? 'TRICKY' : 'TRAMPOSAS'));
        F(ctx, tl, px + 86, 135, { color: hon >= 0.65 || T.kind === 'scan' ? C.win : C.rasp });
        const rewards = [];
        for (const cat of ['base', 'tone', 'wrist']) for (const it of HC.CATALOG[cat]) if (it.unlock === r.id) rewards.push(HC.tn(it.name));
        UI.panel(ctx, px + 8, 146, 260, 30, { fill: C.paper, shadow: 1, top: false });
        UI.burst(ctx, px + 22, 161, 4, 8, 6, C.sun, 0, C.ink);
        F(ctx, HC.t('reward'), px + 36, 150, { color: C.ink2 });
        F(ctx, rewards.length ? rewards.join(' + ') : '-', px + 36, 162, { color: C.p1d, maxWidth: 226 });
        if (this.sel < beaten) { UI.plate(ctx, px + 180, 184, 86, 13, C.win, 1, { shadow: 1 }); F(ctx, en ? 'DEFEATED' : 'DERROTADO', px + 223, 187, { align: 'center', color: C.paper, outline: C.ink }); }
      } else {
        UI.lock(ctx, px + 86, 96, C.ink2);
        F(ctx, en ? 'CLEAR THE FLOOR BELOW' : 'SUPERA EL PISO ANTERIOR', px + 98, 98, { color: C.ink2 });
      }
      this.menu.draw(ctx);
      UI.hints(ctx, en ? 'ARROWS: FLOOR   ENTER: CLIMB   ESC: BACK' : 'FLECHAS: PISO   ENTER: SUBIR   ESC: VOLVER');
      if (this.dialog) { UI.dim(ctx, 0.5); this.dialog.draw(ctx, 194); }
      HC.VFX.draw(ctx, 'top');
    },
  };
})(window.HC);

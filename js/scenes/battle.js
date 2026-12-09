/* SHOOT FIRST! — Battle scene v2 ("Arcade Pop" HUD, fast pacing, readable impacts, streaks). */
window.HC = window.HC || {};
(function (HC) {
  const U = HC.U, E = HC.Ease, V = () => HC.VFX, A = (n, o) => HC.Audio && HC.Audio.sfx(n, o);
  const C = HC.COL, F = (...a) => HC.UI.F(...a);
  const MOVES = ['rock', 'paper', 'scissors'];
  const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
  const beats = (a, b) => BEATS[a] === b;
  const REST_Y = 132;
  const ONO = { rock: '¡CRASH!', paper: '¡FWOOM!', scissors: '¡ZAS!' };
  const CARD_X = [124, 204, 284], CARD_Y = 182, CARD_W = 72, CARD_H = 84;
  const flashOff = () => HC.Save.data.settings.reduceFlash;
  const PAUSE_BTN = { x: 6, y: 246, w: 16, h: 16 };
  const en = () => HC.Save.data.settings.lang === 'en';

  const S = HC.scenes.battle = {
    enter(p) {
      this.online = !!p.online; this.game = p.game | 0;
      if (this.online) {
        // online: the rival is the other player (their hand comes from the room hello); no AI, fault rule only
        p = Object.assign({}, p, { timeRule: 'fault', rival: { id: 'online', name: { es: 'RIVAL', en: 'RIVAL' }, short: 'RIVAL', ai: 'medium', pers: null, stage: p.stage || 'arena', cos: p.rcos || {} } });
        this.netLost = null; this.rematch = [false, false];
        this.netOffs = [
          HC.Net.on('close', (e) => { if (!this.netLost) { this.netLost = { reason: e.reason, t: 0 }; A('ui_denied'); } }),
          HC.Net.on('rematch', () => { this.rematch[1] = true; this.tryRematch(); }),
          HC.Net.on('start', (m) => HC.scenes.online.launch(m)),
        ];
      }
      this.p = p; this.mode = p.mode || 'quick'; this.rival = p.rival; this.toWin = p.toWin || 3; this.timeRule = p.timeRule || 'fault';
      this.stage = new HC.Stage(this.rival.stage || 'arena'); this.stage.showSign = true;
      this.brain = this.online
        ? { choose: () => 'rock', thinkTime: () => 1e9, hint: () => null, observe() {}, taunt: () => null, report: () => ({}) }
        : HC.AI.create(p.difficulty || this.rival.ai || 'medium', this.rival.pers);
      const pc = HC.playerCos(), rc = HC.renderCos(this.rival.cos);
      this.P = HC.Hand.create(pc, { x: -200, y: REST_Y, scale: 1.35 });
      this.R = HC.Hand.create(rc, { x: 700, y: REST_Y, scale: 1.35, flip: true });
      this.P.visible = this.R.visible = false;
      this.restP = { x: 130, y: REST_Y }; this.restR = { x: 350, y: REST_Y };
      this.sideCol = [C.p1, this.rival.boss ? C.boss : C.p2];
      this.names = [HC.t('you_name'), this.rival.short || 'RIVAL'];
      this.portraits = [HC.Hand.portrait(pc, 36, 36, false), HC.Hand.portrait(rc, 36, 36, true)];
      this.portraitsBig = [HC.Hand.portrait(pc, 56, 56, false), HC.Hand.portrait(rc, 56, 56, true)];
      // VS screen: each side plays a front-facing entrance from sheet 2 (entry, landing, reveal, tense, flex, power pose)
      const vsMove = U.pick(MOVES);
      this.vsArt = [HC.Hand.animFrames(pc, 'rock_entrance', 116, 76), HC.Hand.animFrames(rc, vsMove + '_entrance', 116, 76)];
      this.cards = MOVES.map(m => ({ move: m, art: HC.Hand.animFrames(pc, m + '_idle', CARD_W - 8, 54, { dy: 14 }), lift: 0, dim: 0, squash: 0 }));
      this.score = [0, 0]; this.faults = [0, 0]; this.streak = [0, 0]; this.bestStreak = 0; this.history = []; this.round = 0;
      this.phase = 'intro'; this.timer = 20; this.timerDelay = 0; this.cardsY = 100; this.locked = null; this.aiLocked = false; this.sel = 1; this.hover = -1;
      this.status = ['', '']; this.ribbon = null; this.result = null; this.labels = null; this.pipPop = null; this.endMenu = null;
      this.paused = false; this.confirm = null; this.buffer = null; this.bubble = null; this.vs = null; this.foulFly = null; this.endBanner = null; this.skipped = false;
      this.R.gems = 0;
      this.tell = null; this.roundTell = null; this.reads = { read: 0, fooled: 0 }; this.maxDeficit = 0; this.cracks = []; this.heartT = 0; this.heartPulse = 0; this.momentText = null;
      HC.Audio && HC.Audio.playMusic(this.rival.boss ? 'boss' : 'battle');
      const B = (label, fn, o) => Object.assign({ type: 'button', x: 166, w: 148, h: 18, label, onClick: fn }, o || {});
      this.pauseMenu = new HC.UI.Menu([
        B(() => HC.t('continue'), () => { this.paused = false; }, { y: 112, primary: true }),
        B(() => HC.t('restart'), () => { this.paused = false; HC.go('battle', Object.assign({}, this.p, { short: true })); }, { y: 136 }),
        B(() => HC.t('surrender'), () => { this.confirm = { text: HC.t('surrender_q'), yes: () => this.surrender() }; this.confirmMenu = this.buildConfirm(); }, { y: 160, kind: 'danger' }),
      ]);
      this.mainTask = this.tasks.run(this.main());
    },
    exit() { (this.netOffs || []).forEach(off => off()); this.netOffs = []; },
    // online overlays: "waiting for rival" while the other side decides, the room code, and a lost-connection modal
    drawOnline(ctx) {
      const UI = HC.UI, enL = HC.Save.data.settings.lang === 'en';
      F(ctx, (enL ? 'ONLINE ROOM ' : 'SALA ') + (HC.Net.code || ''), 240, 262, { align: 'center', color: C.muted, outline: C.paper });
      if (this.phase === 'wait' && !this.netLost) {
        const dots = '.'.repeat(1 + Math.floor(HC.Time.t * 3) % 3);
        UI.panel(ctx, 160, 222, 160, 16, { fill: C.paper, shadow: 2 });
        F(ctx, (enL ? 'WAITING FOR RIVAL' : 'ESPERANDO AL RIVAL') + dots, 240, 226, { align: 'center', color: C.ink });
      }
      if (this.endMenu && this.rematch[1] && !this.rematch[0]) {
        UI.panel(ctx, 150, 223, 180, 11, { fill: C.mint, shadow: 1 });
        F(ctx, enL ? 'YOUR RIVAL WANTS A REMATCH!' : '¡TU RIVAL QUIERE REVANCHA!', 240, 225, { align: 'center', color: C.ink });
      }
      if (this.netLost) {
        UI.dim(ctx, 0.55);
        UI.panel(ctx, 120, 92, 240, 86, { fill: C.paper, shadow: 4, double: true });
        const why = { cheat: enL ? 'THE RIVAL SENT AN INVALID MOVE' : 'EL RIVAL ENVIÓ UNA JUGADA INVÁLIDA', left: enL ? 'YOUR RIVAL LEFT THE MATCH' : 'TU RIVAL ABANDONÓ LA PARTIDA', timeout: enL ? 'YOUR RIVAL STOPPED RESPONDING' : 'TU RIVAL DEJÓ DE RESPONDER' }[this.netLost.reason] || (enL ? 'THE CONNECTION WAS LOST' : 'SE PERDIÓ LA CONEXIÓN');
        UI.banner(ctx, 240, 100, enL ? 'DISCONNECTED' : 'DESCONECTADO', { kind: 'coral', scale: 1 });
        F(ctx, why, 240, 128, { align: 'center', color: C.ink, maxWidth: 220 });
        F(ctx, enL ? 'TAP TO GO BACK' : 'TOCA PARA VOLVER', 240, 156, { align: 'center', color: C.ink2 });
      }
    },
    leaveOnline() { HC.Net.leave(); HC.go('online'); },
    tryRematch() {
      if (!this.online || !this.rematch[0] || !this.rematch[1] || this.netLost) return;
      if (HC.Net.role === 'host') { const m = { toWin: this.toWin, game: this.game + 1 }; HC.Net.send('start', m); HC.scenes.online.launch(m); }
    },
    buildConfirm() {
      const m = new HC.UI.Menu([
        { type: 'button', x: 166, y: 150, w: 70, h: 18, label: () => HC.t('no_btn'), back: true, onClick: () => { this.confirm = null; } },
        { type: 'button', x: 244, y: 150, w: 70, h: 18, label: () => HC.t('yes_btn'), kind: 'danger', onClick: () => { const c = this.confirm; this.confirm = null; c && c.yes(); } },
      ], { horizontal: true });
      m.focus = 0; return m;
    },
    surrender() {
      const save = HC.Save.data; save.stats.losses++; this.recordResult(false); HC.Save.save();
      if (this.online) { this.paused = false; this.leaveOnline(); return; }
      this.paused = false; HC.go(this.mode === 'tower' ? 'tower' : 'title');
    },
    recordResult(won) {
      const rec = HC.Save.data.records[this.rival.id] = HC.Save.data.records[this.rival.id] || { w: 0, l: 0 };
      if (won) rec.w++; else rec.l++;
    },

    // ---------- helpers ----------
    dirOf(st) { return st.flip ? -1 : 1; },
    rest(st) { return st === this.P ? this.restP : this.restR; },
    say(text) { if (text) this.bubble = { text, t: 2.6 }; },
    toRest(st, dur) {
      const r = this.rest(st), T = this.tasks; st.fx.tremble = 0;
      const tw = [T.tween(st, { x: r.x, y: r.y, rot: 0 }, dur || 0.3, E.outCubic), T.tween(st.fx, { tintA: 0, veins: 0, flash: 0 }, dur || 0.3)];
      HC.Hand.setPose(st, 'idle'); return tw;
    },
    pipPos(side, i) { return side === 0 ? [44 + i * 11 + 4, 27] : [436 - (this.toWin - 1 - i) * 11 - 4, 27]; },

    *main() {
      const intro = this.tasks.run(this.intro());
      this.introTask = intro;
      yield HC.waitUntil(() => intro.done || this.skipped);
      this.stage.showSign = false;
      while (true) {
        this.round++;
        const mp = [this.score[0] === this.toWin - 1, this.score[1] === this.toWin - 1];
        this.matchPoint = mp;
        const both = mp[0] && mp[1];
        this.ribbon = { text: both ? HC.t('sudden') : HC.t('round') + ' ' + this.round, sub: !both && (mp[0] || mp[1]) ? HC.t('match_point') : null, t: 0, fill: both ? C.p1 : C.ink2 };
        A('ui_click');
        this.history.push({ cur: true });
        const res = yield* this.selection();
        const cur = this.history[this.history.length - 1]; cur.cur = false;
        if (res.fault || res.rfault) {
          cur.res = 'fault';
          if (res.fault) yield* this.foul(0, cur);
          if (res.rfault) yield* this.foul(1, cur);
          if (this.score[0] >= this.toWin || this.score[1] >= this.toWin) break;
          continue;
        }
        const pm = res.p, rm = res.r;
        HC.Save.data.stats.moves[pm] = (HC.Save.data.stats.moves[pm] || 0) + 1;
        const result = pm === rm ? 'tie' : beats(pm, rm) ? 'win' : 'lose';
        const decisive = (result === 'win' && this.score[0] + 1 >= this.toWin) || (result === 'lose' && this.score[1] + 1 >= this.toWin);
        yield* this.reveal(pm, rm);
        yield* this.clash(pm, rm, result, decisive);
        this.brain.observe(pm, rm, result === 'win' ? 'lose' : result === 'lose' ? 'win' : 'tie');
        this.judgeTell(pm, result);
        if (result === 'lose' && this.rival.boss) yield* this.gemUp();
        if (decisive) break;
        // round result ribbon + rule line
        const wm = result === 'win' ? pm : result === 'lose' ? rm : pm;
        this.phase = 'result';
        this.result = { kind: result === 'win' ? 'win' : result === 'lose' ? 'lose' : 'draw', text: result === 'win' ? HC.t('win_round') : result === 'lose' ? HC.t('lose_round') : HC.t('tie'), fill: result === 'win' ? C.p1 : result === 'lose' ? this.sideCol[1] : C.grey2, rule: result === 'tie' ? HC.t('rule_tie') : HC.t('rule_' + wm), t: 0 };
        A(result === 'win' ? 'round_win' : result === 'lose' ? 'round_lose' : 'ui_click');
        if (result !== 'tie') { this.stage.excite(0.8); A('crowd'); }
        const tnt = this.brain.taunt(result === 'win' ? 'lose' : result === 'lose' ? 'win' : 'tie');
        if (tnt && Math.random() < 0.6) this.say(tnt);
        yield 0.6;
        yield this.toRest(this.P, 0.28).concat(this.toRest(this.R, 0.28));
        this.result = null; this.labels = null;
        yield 0.08;
      }
      yield* this.ending(this.score[0] >= this.toWin);
    },

    // a side ran out the clock: fault; 3 faults = point to the other side
    *foul(side, cur) {
      const other = 1 - side, col = side === 0 ? C.p1 : this.sideCol[1];
      this.faults[side]++;
      if (this.streak[side] >= 3) V().text(HC.t('streak_broken'), side === 0 ? 120 : 360, 104, { scale: 2, color: col, outline: C.ink, dur: 1 });
      this.streak[side] = 0;
      A('fault'); HC.Cam.shake(0.3);
      V().text((side === 1 ? 'RIVAL: ' : '') + HC.t('fault') + ' ' + this.faults[side] + '/3', 240, 92, { scale: 3, color: C.sun, outline: C.ink, shadow: C.ink, dur: 1, shake: 2 });
      V().text(HC.t('time_up'), 240, 118, { scale: 1, color: C.ink, outline: C.paper, shadow: null, dur: 1, pop: false });
      if (side === 0) this.foulFly = { t: 0, n: this.faults[0] };
      yield 0.95;
      if (this.faults[side] >= 3) {
        this.faults[side] = 0; this.score[other]++; cur.res = 'fault3';
        A('fault_penalty');
        V().text(HC.t('faults3').split('!')[0] + '!', 240, 92, { scale: 2, color: col, outline: C.ink, dur: 1.3 });
        V().text(HC.t('point_for') + this.names[other], 240, 112, { scale: 1, color: C.ink, outline: C.paper, dur: 1.3, pop: false });
        const pp = this.pipPos(other, this.score[other] - 1); V().chip('+1', 240, 100, pp[0], pp[1], { color: other === 0 ? C.p1 : this.sideCol[1] });
        this.pipPop = { side: other, t: -0.35 }; this.trackDeficit();
        if (other === 1 && this.rival.boss) yield* this.gemUp();
        yield 1.2;
      }
    },
    trackDeficit() { this.maxDeficit = Math.max(this.maxDeficit, this.score[1] - this.score[0]); },
    // your points crack the Titan's gauntlet (symmetry with its gems lighting up)
    crackGauntlet() {
      const ox = U.rand(-6, 36), oy = U.rand(-12, 8), segs = [[ox, oy]];
      for (let i = 0; i < 4; i++) { const l = segs[segs.length - 1]; segs.push([l[0] + U.rand(-7, 7), l[1] + U.rand(3, 6) * (i % 2 ? -1 : 1)]); }
      this.cracks.push(segs);
      const p = HC.Hand.pointOf(this.R, ox, oy);
      this.tasks.run(function* (sc) { yield 0.12; A('crack'); V().text('¡CRACK!', p[0], p[1] - 22, { scale: 2, color: C.sun, dur: 0.8 }); V().shards(p[0], p[1], 10, { colors: [C.sun, C.paper, C.butter] }); }(this));
    },
    // did the human use (or get fooled by) the rival's tell?
    judgeTell(pm, result) {
      const t = this.roundTell; this.roundTell = null;
      if (!t) return;
      if (t.kind === 'scan') {   // beat Mark-99 at level 2: you played what beats its counter of its prediction
        if (result === 'win' && pm === HC.AI.counter(HC.AI.counter(t.predict))) { this.reads.read++; this.moment(HC.t('lvl2'), 'win'); }
        return;
      }
      const trusted = pm === HC.AI.counter(t.move);
      if (trusted && t.honest && result === 'win') { this.reads.read++; this.moment(HC.t('read_it'), 'win'); }
      else if (trusted && !t.honest && result === 'lose') { this.reads.fooled++; this.moment(HC.t('fooled'), this.rival.boss ? 'boss' : 'rival'); }
    },
    moment(text, variant) { V().text(text, 240, 104, { scale: 2, variant, dur: 1.1, color: C.sun }); A('unlock'); },

    *gemUp() {
      const R = this.R; R.gems = Math.min(5, this.score[1]);
      const gp = R._gemPos && R._gemPos[R.gems - 1];
      if (gp) { const p = HC.Hand.pointOf(R, gp[0], gp[1]); A('gem', { step: R.gems - 1 }); V().flare(p[0], p[1], { r: 30, color: HC.GEM_COLORS[R.gems - 1], dur: 0.5 }); HC.Cam.shake(0.3); }
      yield 0.4;
    },

    // ---------- intro ----------
    *intro() {
      this.phase = 'intro';
      const short = !!this.p.short;
      this.vs = { t: 0 };
      A('whoosh'); yield 0.2; A('hit_heavy'); HC.Cam.shake(0.4);
      if (this.rival.boss) { A('boss_roar'); HC.Cam.shake(0.7); }
      yield short ? 0.45 : 1.15;
      this.vs.out = true; A('whoosh', { pitch: 1.3 }); yield 0.2; this.vs = null;
      if (short) { const a = this.tasks.run(this.enterHand(this.P, this.restP, true)); const b = this.tasks.run(this.enterHand(this.R, this.restR, true)); yield [a, b]; }
      else { const a = this.tasks.run(this.enterHand(this.P, this.restP)); yield 0.35; const b = this.tasks.run(this.enterHand(this.R, this.restR)); yield [a, b]; }
      yield 0.1;
    },
    skipIntro() {
      this.skipped = true; this.introTask && this.introTask.cancel();
      for (const h of this.tasks.list) if (h !== this.mainTask) h.done = true;
      this.tasks.tweens = [];
      for (const h of [this.P, this.R]) { const r = this.rest(h); h.x = r.x; h.y = r.y; h.rot = 0; h.visible = true; h.fx.tremble = 0; h.fx.veins = 0; h.fx.flash = 0; h.fx.tintA = 0; HC.Hand.setPose(h, 'idle'); }
      this.vs = null; V().clear(); A('ui_click');
    },
    // play one of the sheet animations on a hand and wait for it (world time: hitstop/slow-mo apply)
    *anim(h, name, opts) { const a = HC.Hand.play(h, name, opts); yield HC.waitUntil(() => a.done); },
    slamFx(h, d, x) {
      A('slam'); HC.Cam.shake(0.5); HC.hitstop(0.05);
      V().dust(x, HC.FLOOR - 2, 8, { dir: d, speed: 150 }); V().dust(x, HC.FLOOR - 2, 6, { dir: -d, speed: 110 });
      V().debris(x, HC.FLOOR - 4, 8, { floor: HC.FLOOR + 2 }); V().shockwaveFloor(x, HC.FLOOR + 1, { w: 140 });
      this.stage.excite(0.5);
    },
    // entrances, frame by frame from the sheets: you get the full intro of sheet 3 (entry, impact, curl, clench,
    // squeeze, power flex), the rival the entrance + threatening flex of sheet 4
    *enterHand(h, rest, short) {
      const T = this.tasks, d = this.dirOf(h), H = HC.Hand;
      h.visible = true; h.x = rest.x - d * 300; h.y = rest.y; h.rot = 0;
      A('whoosh'); V().speedLines(rest.y - 30, rest.y + 20, d, 10, C.ink2);
      if (h === this.P) {
        H.play(h, 'intro_entry', { fps: 16 });
        yield T.tween(h, { x: rest.x }, short ? 0.2 : 0.3, E.outCubic);
        const imp = H.play(h, 'intro_impact', { fps: 14 });
        yield 0.13; this.slamFx(h, d, rest.x + d * 40);
        yield HC.waitUntil(() => imp.done);
        if (short) { yield* this.anim(h, 'intro_clench', { fps: 18 }); H.setPose(h, 'idle'); return; }
        yield* this.anim(h, 'intro_curl', { fps: 12 });
        A('whoosh', { pitch: 1.8, vol: 0.5 });
        yield* this.anim(h, 'intro_clench', { fps: 12 });
        A('crack'); const kp = H.pointOf(h, 24, -36);
        V().text('¡CRACK!', kp[0] + d * 8, kp[1] - 6, { scale: 1, color: C.sun, outline: C.ink, dur: 0.6 });
        yield* this.anim(h, 'intro_squeeze', { fps: 10 });
        A('power'); HC.Cam.shake(0.35); this.stage.excite(0.6);
        yield* this.anim(h, 'intro_power_flex', { fps: 10 });
        yield 0.12;
        H.setPose(h, 'idle');
        return;
      }
      const en2 = H.play(h, 'fist_entrance', { fps: short ? 12 : 8 });
      yield T.tween(h, { x: rest.x }, short ? 0.2 : 0.26, E.outCubic);
      yield HC.waitUntil(() => en2.t * en2.fps >= 1.2);
      this.slamFx(h, d, rest.x + d * 46);
      yield HC.waitUntil(() => en2.done);
      if (short) { H.setPose(h, 'idle'); return; }
      const th = H.play(h, 'fist_threat', { fps: 7 });
      yield HC.waitUntil(() => th.t * th.fps >= 1);
      A('crack');
      yield HC.waitUntil(() => th.t * th.fps >= 5);
      A('power'); HC.Cam.shake(0.35); this.stage.excite(0.6);
      yield HC.waitUntil(() => th.done);
      yield 0.12;
      H.setPose(h, 'idle');
    },

    // ---------- selection ----------
    *selection() {
      if (this.online) return yield* this.selectionOnline();
      this.phase = 'select';
      this.timer = 20; this.timerDelay = 0.4; this.aiLocked = false; this.selDone = false; this.secLast = 21;
      this.aiMove = this.brain.choose({ round: this.round, myScore: this.score[1], oppScore: this.score[0], toWin: this.toWin });
      this.aiThink = this.brain.thinkTime();
      this.tell = this.brain.hint(this.aiMove); this.roundTell = this.tell;
      if (this.tell) { this.tell.t = 0; this.bubble = null; }
      this.heartT = 0;
      this.status = [HC.t('choosing'), HC.t('st_thinking')];
      this.cards.forEach(c => { c.lift = 0; c.dim = 0; });
      this.locked = null;
      const buf = this.buffer; this.buffer = null;
      yield this.tasks.tween(this, { cardsY: 0 }, 0.2, E.outBack);
      if (buf) this.pick(MOVES.indexOf(buf));
      yield HC.waitUntil(() => this.selDone);
      const fault = !this.locked;
      yield 0.1;
      yield this.tasks.tween(this, { cardsY: 100 }, 0.15, E.inBack);
      this.phase = 'wait';
      return fault ? { fault: true } : { p: this.locked, r: this.aiMove };
    },
    // online round: both players lock a hidden move (hash), then both reveal; the round waits for the slower side
    *selectionOnline() {
      const N = HC.Net, g = this.game, r = this.round;
      this.phase = 'select';
      this.timer = 20; this.timerDelay = 0.4; this.aiLocked = false; this.selDone = false; this.secLast = 21; this.commit = null; this.sentLock = false;
      this.tell = null; this.roundTell = null; this.heartT = 0;
      this.status = [HC.t('choosing'), HC.t('st_thinking')];
      this.cards.forEach(c => { c.lift = 0; c.dim = 0; });
      this.locked = null;
      const buf = this.buffer; this.buffer = null;
      yield this.tasks.tween(this, { cardsY: 0 }, 0.2, E.outBack);
      if (buf) this.pick(MOVES.indexOf(buf));
      yield HC.waitUntil(() => this.selDone || this.netLost);
      if (!this.sentLock) { this.sentLock = true; N.send('lock', { g, r, fault: true }); }      // ran out of time
      const mine = this.locked;
      yield 0.1;
      yield this.tasks.tween(this, { cardsY: 100 }, 0.15, E.inBack);
      this.phase = 'wait';
      if (!N.take('lock', g, r)) this.status[1] = HC.t('st_thinking');
      const t0 = performance.now();
      yield HC.waitUntil(() => !!N.take('lock', g, r) || this.netLost || performance.now() - t0 > 40000);
      const theirs = N.take('lock', g, r);
      if (!theirs || this.netLost) { if (!this.netLost) { this.netLost = { reason: 'timeout', t: 0 }; N.drop('timeout'); } yield HC.waitUntil(() => false); }
      if (mine) N.send('reveal', { g, r, m: mine, n: this.commit.nonce });
      let rm = null;
      if (!theirs.fault) {
        const t1 = performance.now();
        yield HC.waitUntil(() => !!N.take('reveal', g, r) || this.netLost || performance.now() - t1 > 40000);
        const rv = N.take('reveal', g, r);
        if (!rv && !this.netLost) { this.netLost = { reason: 'timeout', t: 0 }; N.drop('timeout'); }
        if (this.netLost) yield HC.waitUntil(() => false);
        if (!N.verify(theirs, rv)) { this.netLost = { reason: 'cheat', t: 0 }; N.leave(); yield HC.waitUntil(() => false); }
        rm = rv.m;
      }
      this.aiMove = rm;
      return { fault: !mine, rfault: !rm, p: mine, r: rm };
    },
    pick(i) {
      if (this.phase !== 'select' || this.locked || i < 0) return;
      this.locked = MOVES[i]; this.sel = i; this.status[0] = HC.t('st_ready');
      if (this.online) { this.commit = HC.Net.commit(this.locked); this.sentLock = true; HC.Net.send('lock', { g: this.game, r: this.round, h: this.commit.h }); }
      this.aiThink = Math.min(this.aiThink, this.rival.pers === 'bolo' ? 1.5 : U.rand(0.35, 0.6));
      A('card_select'); A('card_flip');
      const c = this.cards[i]; c.squash = 1;
      V().spark(CARD_X[i] + CARD_W / 2, CARD_Y, 12, { colors: [HC.MOVE_COL[c.move], C.sun, C.paper], dir: -Math.PI / 2, spread: 1.2, max: 200, g: 300 });
    },
    updateSelect(dt) {
      const I = HC.Input;
      if (!this.locked) {
        [['Digit1', 'Numpad1'], ['Digit2', 'Numpad2'], ['Digit3', 'Numpad3']].forEach((ks, i) => { if (I.keyPressed(...ks)) this.pick(i); });
        if (I.keyPressed('ArrowLeft', 'KeyA')) { this.sel = (this.sel + 2) % 3; A('ui_hover'); }
        if (I.keyPressed('ArrowRight', 'KeyD')) { this.sel = (this.sel + 1) % 3; A('ui_hover'); }
        if (I.keyPressed('Enter', 'Space')) this.pick(this.sel);
        this.hover = -1;
        for (let i = 0; i < 3; i++) { const x = CARD_X[i] - 4, y = CARD_Y - 6 - this.cards[i].lift; if (I.x >= x && I.x < x + CARD_W + 8 && I.y >= y && I.y < 270) this.hover = i; }
        if (this.hover >= 0 && I.moved && this.sel !== this.hover) { this.sel = this.hover; A('ui_hover'); }
        if (I.pressed && this.hover >= 0) this.pick(this.hover);
      }
      if (this.online) {
        if (!this.aiLocked && HC.Net.take('lock', this.game, this.round)) { this.aiLocked = true; this.status[1] = HC.t('st_ready'); A('card_select', { vol: 0.6 }); }
      } else if (!this.aiLocked) {
        this.aiThink -= dt;
        if (this.aiThink <= 0 && this.timer < 19.7) {
          this.aiLocked = true; this.status[1] = HC.t('st_ready'); A('card_select', { vol: 0.6 });
          if (!this.locked) this.timer = Math.min(this.timer, 8);
        }
      }
      if (this.timerDelay > 0) this.timerDelay -= dt;
      else if (!(this.locked && this.aiLocked)) {
        this.timer -= dt;
        const sec = Math.ceil(this.timer);
        if (sec < this.secLast) { this.secLast = sec; if (sec <= 5 && sec > 0) { A('tick_urgent'); this.timerPulse = 1; } else if (sec > 0) A('tick'); }
        if (this.timer <= 0) {
          this.timer = 0;
          if (!this.locked && this.timeRule === 'random') this.pick(U.randi(0, 2));
          if (!this.online) this.aiLocked = true;
          this.selDone = true;
        }
      }
      if (this.locked && (this.aiLocked || this.online) && !this.selDone) this.selDone = true;
      this.cards.forEach((c, i) => {
        const target = this.locked ? (this.locked === c.move ? 12 : -8) : (i === this.sel ? 6 : 0);
        c.lift += (target - c.lift) * Math.min(1, dt * 16);
        c.dim += ((this.locked && this.locked !== c.move ? 1 : 0) - c.dim) * Math.min(1, dt * 12);
        c.squash = Math.max(0, c.squash - dt * 11);
      });
      if (this.timerPulse) this.timerPulse = Math.max(0, this.timerPulse - dt * 3);
      if (this.tell) {
        const t0 = this.tell.t; this.tell.t += dt;
        if (this.tell.kind === 'twitch') {          // nervous rookie: the hand flashes its move for a moment
          if (t0 < 1.0 && this.tell.t >= 1.0) HC.Hand.setPose(this.R, this.tell.move);
          if (t0 < 1.16 && this.tell.t >= 1.16) HC.Hand.setPose(this.R, 'idle');
        }
        if (this.tell.kind === 'say' && t0 < 0.9 && this.tell.t >= 0.9) this.say(HC.t('tell_say_b').replace('{M}', HC.t(this.tell.move)));
        if (this.tell.kind === 'creak' && t0 < 0.95 && this.tell.t >= 0.95) { A('crack', { vol: 0.5 }); const p = HC.Hand.pointOf(this.R, 10, -8); V().text(HC.t('tell_creak_' + this.tell.move), p[0], p[1] - 24, { scale: 1, plain: true, color: C.ink, outline: C.paper, dur: 0.9, pop: false }); }
        if (this.tell.kind === 'watch' && Math.floor(t0 * 2) !== Math.floor(this.tell.t * 2)) A('tick', { vol: 0.5 });
      }
      if (this.matchPoint && (this.matchPoint[0] || this.matchPoint[1])) {
        this.heartT -= dt; this.heartPulse = Math.max(0, this.heartPulse - dt * 2.5);
        if (this.heartT <= 0) { A('heart'); this.heartPulse = 1; this.heartT = this.timer <= 5 ? 0.6 : 1; }
      }
    },

    // ---------- reveal ----------
    *reveal(pm, rm) {
      this.phase = 'reveal';
      if (this.tell && this.tell.kind === 'twitch') HC.Hand.setPose(this.R, 'idle');
      this.tell = null;
      if (this.matchPoint && (this.matchPoint[0] || this.matchPoint[1])) HC.Audio && HC.Audio.duck(0.65, 1.4);
      const T = this.tasks, P = this.P, R = this.R, H = HC.Hand;
      for (let s = 0; s < 3; s++) {
        H.setPose(P, 'pump_up'); H.setPose(R, 'pump_up');
        yield [T.tween(P, { y: REST_Y - 16 }, 0.1, E.outQuad), T.tween(R, { y: REST_Y - 16 }, 0.1, E.outQuad)];
        H.setPose(P, 'pump_down'); H.setPose(R, 'pump_down');
        yield [T.tween(P, { y: REST_Y + 6 }, 0.07, E.inQuad), T.tween(R, { y: REST_Y + 6 }, 0.07, E.inQuad)];
        A('count', { step: s }); HC.Cam.shake([0.3, 0.38, 0.46][s]);
        V().text(String(s + 1), 240, 84, { scale: 5 + s, color: s === 2 ? C.sun : C.paper, outline: C.ink, shadow: C.ink, dur: 0.3, shake: s });
        this.stage.excite(0.15);
        yield 0.13;
      }
      H.setPose(P, pm + '_wind'); H.setPose(R, rm + '_wind');
      yield [T.tween(P, { x: this.restP.x - 16, y: REST_Y - 6 }, 0.12, E.outQuad), T.tween(R, { x: this.restR.x + 16, y: REST_Y - 6 }, 0.12, E.outQuad)];
      A('go'); A('whoosh', { pitch: 1.4 });
      V().text(HC.t('yes'), 240, 84, { scale: 6, color: C.p1, outline: C.ink, shadow: C.ink, dur: 0.3, shake: 4 });
      V().speedLines(REST_Y - 40, REST_Y + 30, 1, 10, C.ink); V().speedLines(REST_Y - 40, REST_Y + 30, -1, 10, C.ink);
      H.setPose(P, pm + '_throw'); H.setPose(R, rm + '_throw');
      const px = 240 - HC.Hand.front(P, pm) + 3, rx = 240 + HC.Hand.front(R, rm) - 3;
      yield [T.tween(P, { x: px, y: REST_Y }, 0.09, E.inCubic), T.tween(R, { x: rx, y: REST_Y }, 0.09, E.inCubic)];
      H.setPose(P, pm); H.setPose(R, rm);
    },

    // ---------- scoring (called at impact) ----------
    award(result, pm, rm) {
      const cur = this.history[this.history.length - 1]; cur.p = pm; cur.r = rm; cur.res = result;
      if (result === 'tie') return;
      const side = result === 'win' ? 0 : 1, other = 1 - side;
      this.score[side]++;
      if (this.streak[other] >= 3) V().text(side === 0 ? HC.t('streak_breaker') : HC.t('streak_broken'), side === 0 ? 120 : 360, 104, { scale: 2, color: this.sideCol[side], outline: C.ink, dur: 1 });
      this.streak[side]++; this.streak[other] = 0;
      this.trackDeficit();
      if (side === 0 && this.rival.boss) this.crackGauntlet();
      if (side === 0) {
        this.bestStreak = Math.max(this.bestStreak, this.streak[0]);
        if (this.streak[0] >= 2) V().text(HC.t('s' + Math.min(5, this.streak[0])), 96, 58, { scale: 2, color: C.sun, outline: C.ink, shadow: C.ink, dur: 1.1 });
      }
      const pp = this.pipPos(side, this.score[side] - 1);
      V().chip('+1', 240, REST_Y - 20, pp[0], pp[1], { color: side === 0 ? C.sun : this.sideCol[1] });
      this.pipPop = { side, t: -0.35 };
      this.tasks.run(function* () { yield 0.35; A('point'); });
    },

    // ---------- clash ----------
    *clash(pm, rm, result, decisive) {
      this.phase = 'clash';
      V().clearText(HC.t('yes'));
      const T = this.tasks, P = this.P, R = this.R, cx = 240, cy = REST_Y - 4;
      this.labels = { pm, rm };
      const winFlash = result === 'win' ? C.sun : result === 'lose' ? this.sideCol[1] : C.grey;
      if (result === 'tie') {
        A('clash_tie');
        P.fx.tremble = R.fx.tremble = 0.6;
        for (let i = 0; i < 3; i++) { const a = U.rand(0, 6.28); V().lightning(cx, cy, cx + Math.cos(a) * 40, cy + Math.sin(a) * 30, { dur: 0.15, glow: C.sky }); A('zap'); yield 0.06; }
        HC.hitstop(0.06); HC.Cam.shake(0.45); HC.Cam.doFlash(flashOff() ? 0 : 0.25, C.cloud);
        V().text('¡CLANG!', cx, 64, { scale: 3, color: C.grey, outline: C.ink, shadow: C.ink, dur: 0.8, shake: 2 });
        if (HC.PFX && HC.PFX.on()) {
          // pixelfx: two edges meet — X flash, four-point star, ring breaking into arcs, sparks raining down
          HC.PFX.play('parry', cx, cy + 30, { palette: HC.PFX.RAMPS.tie, height: 30, seed: U.randi(1, 999) }, { hot: HC.PFX.HOT.tie });
        } else {
          V().flare(cx, cy, { r: 50, spikes: 10, color: C.sky, dur: 0.4 });
          V().spark(cx, cy, 18, { colors: [C.paper, C.sky], max: 260 });
        }
        this.award('tie', pm, rm);
        [P, R].forEach(h => { if (h.cos && h.cos.trail) HC.Hand.trail(h.cos.trail, cx, cy - 6, 0.5, this.dirOf(h)); });
        P.fx.tremble = R.fx.tremble = 0;
        V().dust(P.x, HC.FLOOR - 2, 5, { dir: -1, speed: 160 }); V().dust(R.x, HC.FLOOR - 2, 5, { dir: 1, speed: 160 });
        yield [T.tween(P, { x: this.restP.x - 24 }, 0.3, E.outCubic), T.tween(R, { x: this.restR.x + 24 }, 0.3, E.outCubic)];
        return;
      }
      const W = result === 'win' ? P : R, L = result === 'win' ? R : P;
      const wm = result === 'win' ? pm : rm, d = this.dirOf(W), lrest = this.rest(L);
      const wcol = result === 'win' ? C.p1 : this.sideCol[1];
      const impact = (stop, shake, part) => {
        HC.hitstop(decisive ? 0.2 : stop);
        HC.Cam.shake(shake * (decisive ? 1.6 : 1)); HC.Cam.kick(d * 5, 2); HC.Cam.punch(decisive ? 1.12 : 1.06);
        if (!flashOff()) { HC.Cam.doFlash(0.35, winFlash); this.ifr = { t0: HC.Time.t, W, L, col: winFlash }; }
        V().text(ONO[wm], cx + d * 40, 62, { scale: 4, color: wcol, outline: C.ink, shadow: C.ink, dur: 0.85, shake: 3 });
        L.fx.flash = 1; T.tween(L.fx, { flash: 0 }, 0.25);
        this.award(result, pm, rm);
        this.stage.excite(1);
        part();
        if (W.cos && W.cos.trail) HC.Hand.trail(W.cos.trail, cx - d * 6, cy - 6, decisive ? 1.5 : 1, d);   // brand impact trail cosmetic
        if (decisive) { V().text(HC.t('final_point'), cx, 104, { scale: 2, color: C.sun, outline: C.ink, shadow: C.ink, dur: 1.2 }); HC.slowmo(0.6, 0.25); HC.Audio && HC.Audio.duck(0.6, 1); }
      };
      if (wm === 'rock') {
        A('clash_rock');
        impact(0.09, 0.6, () => {
          if (HC.PFX && HC.PFX.on()) {
            // pixelfx prototype (F8 toggles): comic burst behind the ¡CRASH!, crit hit with sparks and shards
            // thrown along the blow that fall and bounce on the stage floor
            const PR = HC.PFX.RAMPS, seed = U.randi(1, 999);
            HC.PFX.play('cartoonPow', cx, cy, { palette: PR.rockBurst, text: '', seed }, { hot: HC.PFX.HOT.rock, layer: 'back' });
            HC.PFX.play('critHit', cx, HC.FLOOR, { palette: PR.rock, height: HC.FLOOR - cy, flip: d < 0, seed }, { hot: HC.PFX.HOT.rock });
            V().debris(cx, cy + 10, 6, { floor: HC.FLOOR + 2 });
            return;
          }
          V().flare(cx, cy, { r: 56, spikes: 12, color: C.sun, dur: 0.4 });
          V().ring(cx, cy, { r1: 80, th: 3, color: C.sun, dur: 0.35 });
          V().spark(cx, cy, 30, { dir: d > 0 ? 0 : Math.PI, spread: 1.3, max: 340 });
          V().shards(cx, cy, 12, { dir: d > 0 ? 0 : Math.PI });
          V().debris(cx, cy + 10, 8, { floor: HC.FLOOR + 2 });
        });
        T.tween(W, { x: W.x + d * 12 }, 0.1, E.outQuad);
        HC.Hand.setPose(L, 'claw');
        yield T.tween(L, { x: lrest.x + d * 44, y: REST_Y + 8 }, 0.35, E.outCubic);
      } else if (wm === 'paper') {
        A('clash_paper');
        yield T.tween(W, { x: W.x + d * 12, y: REST_Y - 6 }, 0.2, E.outQuad);
        impact(0.09, 0.55, () => {
          for (let i = 0; i < 3; i++) V().ring(cx, cy, { r1: 70 + i * 45, th: 3 - i * 0.6, color: i ? C.paperM : C.paper, dur: 0.45 + i * 0.06, r0: 6 + i * 6 });
          V().shockwaveFloor(cx, HC.FLOOR + 1, { w: 220, dur: 0.6 });
          V().dust(cx, HC.FLOOR - 2, 10, { dir: d, speed: 220 }); V().dust(cx, HC.FLOOR - 2, 6, { dir: -d, speed: 160 });
          // pixelfx: a puff that throws sheets of paper, which brake and sway down like real paper
          if (HC.PFX && HC.PFX.on()) HC.PFX.play('featherBurst', cx, cy, { palette: HC.PFX.RAMPS.paperSheets, glow: C.sunL, seed: U.randi(1, 999) }, { hot: HC.PFX.HOT.paper, alphaMin: 160, layer: 'back' });
          else V().paperBits(cx, cy, 16);
        });
        HC.Hand.setPose(L, 'claw');
        yield [T.tween(L, { x: lrest.x + d * 40, y: REST_Y + 14 }, 0.4, E.outCubic), T.tween(W, { y: REST_Y }, 0.3)];
      } else {
        A('clash_scissors');
        const lp = HC.Hand.pointOf(L, 30, 0);
        const pfx = HC.PFX && HC.PFX.on();
        if (pfx) {
          // pixelfx: a down cut, then an up cut that crosses it — the X (local 34,-23) closes on the loser's hand
          // at t = 0.16 s, which is when the impact lands
          HC.PFX.play('doubleSlash', lp[0] - d * 34, lp[1] + 23, { palette: HC.PFX.RAMPS.scissors, sparks: HC.PFX.RAMPS.scissorsSparks, flip: d < 0, seed: U.randi(1, 999) }, { hot: HC.PFX.HOT.scissors });
          T.tween(W, { x: W.x + d * 10 }, 0.06, E.outQuad);
          yield 0.16;
        } else {
          V().slash(lp[0] - d * 40, lp[1] - 46, lp[0] + d * 26, lp[1] + 40, { w: 7, bend: 16 * d, dur: 0.45, color: C.paper, glow: C.scissors });
          T.tween(W, { x: W.x + d * 10 }, 0.06, E.outQuad);
          yield 0.04;
        }
        impact(0.08, 0.55, () => {
          if (pfx) { V().paperBits(lp[0], lp[1], 22); return; } // confetti, not a puff: the X must stay readable
          V().paperBits(lp[0], lp[1], 26);
          V().spark(lp[0], lp[1], 16, { colors: [C.paper, C.scissors], max: 280, g: 200 });
          V().ring(lp[0], lp[1], { r1: 54, th: 2, color: C.scissors, dur: 0.3 });
        });
        if (!decisive) HC.slowmo(0.25, 0.35);
        HC.Hand.setPose(L, 'claw');
        yield T.tween(L, { x: lrest.x + d * 40, y: REST_Y + 6 }, 0.4, E.outCubic);
      }
    },

    // ---------- ending ----------
    *ending(won) {
      this.phase = 'end';
      const T = this.tasks, W = won ? this.P : this.R, L = won ? this.R : this.P;
      const save = HC.Save.data;
      if (won) save.stats.wins++; else save.stats.losses++;
      save.stats.bestStreak = Math.max(save.stats.bestStreak || 0, this.bestStreak);
      this.recordResult(won);
      if (this.mode === 'tower') save.tower.attempts[this.rival.id] = (save.tower.attempts[this.rival.id] || 0) + 1;
      HC.Save.save();
      yield 0.25;
      L.fx.tint = C.grey2; HC.Hand.setPose(L, 'entry');
      T.tween(L, { y: HC.FLOOR - 26 }, 0.7, E.inQuad); T.tween(L.fx, { tintA: 0.35 }, 0.7);
      yield T.tween(W, { x: this.rest(W).x + this.dirOf(W) * 26, y: REST_Y - 8 }, 0.3, E.outBack);
      HC.Hand.play(W, 'intro_squeeze', { fps: 10 }); T.tween(W.fx, { tremble: 0.25 }, 0.35); A('power');
      yield 0.6;
      HC.Hand.play(W, 'intro_power_flex', { fps: 10 });
      const fp = HC.Hand.pointOf(W, 26, -6);
      W.fx.flash = flashOff() ? 0 : 0.8; T.tween(W.fx, { flash: 0, tremble: 0, veins: 0 }, 0.5);
      V().flare(fp[0], fp[1], { r: 80, spikes: 16, color: won ? C.sun : this.sideCol[1], dur: 0.6 });
      V().ring(fp[0], fp[1], { r1: 150, th: 4, dur: 0.6, color: won ? C.sun : this.sideCol[1] });
      HC.Cam.shake(0.7); this.stage.excite(1); A('crowd');
      const perfect = this.score[won ? 1 : 0] === 0, comeback = won && this.maxDeficit >= 2;
      this.endBanner = { text: won ? HC.t('victory') : HC.t('defeat'), sub: comeback ? HC.t('comeback') : won && perfect ? HC.t('perfect') : null, fill: won ? C.p1 : C.ink2, t: 0 };
      this.report = this.brain.report();
      if (won) { A('victory'); for (let i = 0; i < 4; i++) V().confetti(60 + i * 120, -6, 26, { dir: Math.PI / 2, spread: 0.8, speed: 140 }); }
      else A('defeat');
      const line = this.mode === 'tower' ? HC.tn(won ? this.rival.win : this.rival.lose) : this.brain.taunt(won ? 'lose' : 'win');
      this.endQuote = line || null;
      yield 1.2;
      this.unlocks = null;
      if (won && this.mode === 'quick') {
        save.stats.quickWins = (save.stats.quickWins || 0) + 1;
        for (const [n, id] of [[3, 'q3'], [10, 'q10'], [25, 'q25']]) if (save.stats.quickWins >= n && !save.unlocked[id]) {
          save.unlocked[id] = true;
          const items = []; for (const cat of Object.keys(HC.CATALOG)) for (const it of HC.CATALOG[cat]) if (it.unlock === id) items.push(HC.tn(it.name));
          this.unlocks = { items, t: 0 }; A('unlock');
        }
        HC.Save.save();
      }
      if (won && this.mode === 'tower') {
        const idx = HC.RIVALS.indexOf(this.rival);
        if (!save.unlocked[this.rival.id]) {
          save.unlocked[this.rival.id] = true;
          const items = [];
          for (const cat of Object.keys(HC.CATALOG)) for (const it of HC.CATALOG[cat]) if (it.unlock === this.rival.id) items.push(HC.tn(it.name));
          this.unlocks = { items, t: 0 }; A('unlock');
        }
        if (idx === save.tower.beaten) save.tower.beaten = idx + 1;
        HC.Save.save();
      }
      this.buildEndMenu(won);
    },
    buildEndMenu(won) {
      const items = [];
      const B = (label, fn, o) => items.push(Object.assign({ type: 'button', w: 140, h: 22, label, onClick: fn }, o || {}));
      if (this.online) {
        B(() => this.rematch[0] ? (HC.Save.data.settings.lang === 'en' ? 'WAITING...' : 'ESPERANDO...') : HC.t('rematch') + ' (R)', () => { if (this.rematch[0]) return; this.rematch[0] = true; HC.Net.send('rematch'); A('card_select'); this.tryRematch(); }, { primary: true });
        B(() => HC.t('change_hand'), () => { HC.Net.leave(); HC.go('workshop', { back: 'online' }); });
        B(() => HC.Save.data.settings.lang === 'en' ? 'LEAVE ROOM' : 'SALIR DE LA SALA', () => this.leaveOnline(), { back: true });
      } else if (this.mode === 'tower') {
        const idx = HC.RIVALS.indexOf(this.rival);
        if (won && idx < HC.RIVALS.length - 1) B(() => HC.t('next_floor'), () => HC.go('tower', { autoFloor: idx + 1 }), { primary: true });
        if (!won) B(() => HC.t('retry') + ' (R)', () => HC.go('battle', Object.assign({}, this.p, { short: true })), { primary: true });
        B(() => HC.t('to_map'), () => HC.go('tower'), { back: true });
        B(() => HC.t('change_hand'), () => HC.go('workshop', { back: 'tower' }));
      } else {
        B(() => HC.t('rematch') + ' (R)', () => HC.go('battle', Object.assign({}, this.p, { short: true })), { primary: true });
        B(() => HC.t('change_hand'), () => HC.go('workshop', { back: 'quick' }));
        B(() => HC.t('menu'), () => HC.go('title'), { back: true });
      }
      const tw = items.length * 150 - 10; items.forEach((it, i) => { it.x = 240 - tw / 2 + i * 150; it.y = 236; });
      this.endMenu = new HC.UI.Menu(items, { horizontal: true }); this.endMenu.focus = 0;
      this.endT = 0;
    },

    // ---------- frame ----------
    update(dt, rdt) {
      const I = HC.Input;
      if (this.confirm) {
        this.confirmMenu.update(rdt); if (I.keyPressed('Escape')) this.confirm = null;
        if (!this.online) return;
        I.pressed = false; I.keysPressed.clear();     // online: the match keeps running (and the clock ticking) under the dialog
      }
      // on-screen pause button (touch screens have no Escape key): same as pressing Escape
      const pb = PAUSE_BTN, pauseTap = I.pressed && !this.paused && this.phase !== 'end' && this.phase !== 'intro' && I.x >= pb.x - 3 && I.x < pb.x + pb.w + 3 && I.y >= pb.y - 3 && I.y < pb.y + pb.h + 3;
      if (pauseTap) { I.pressed = false; I.keysPressed.add('Escape'); }
      if (this.online && this.netLost) { this.netLost.t += rdt; if (this.netLost.t > 0.4 && (I.pressed || I.keyPressed('Enter', 'Space', 'Escape'))) { HC.Net.leave(true); HC.go('online', { error: { type: this.netLost.reason } }); } return; }
      if (this.online && I.keyPressed('Escape') && this.phase !== 'end') { this.confirm = { text: HC.Save.data.settings.lang === 'en' ? 'LEAVE THE ONLINE MATCH?' : '¿ABANDONAR LA PARTIDA ONLINE?', yes: () => this.surrender() }; this.confirmMenu = this.buildConfirm(); return; }
      if (I.keyPressed('Escape') && this.phase !== 'end' && this.phase !== 'intro') { this.paused = !this.paused; A(this.paused ? 'ui_click' : 'ui_back'); if (this.paused) this.pauseMenu.focus = 0; }
      if (this.paused) { this.pauseMenu.update(rdt); return; }
      if (this.phase === 'intro' && !this.skipped && (I.pressed || I.keyPressed('Enter', 'Space', 'Escape'))) this.skipIntro();
      HC.Hand.update(this.P, dt); HC.Hand.update(this.R, dt);
      this.stage.update(dt); V().update(dt); if (HC.PFX) HC.PFX.update(dt);
      if (this.phase === 'select') this.updateSelect(dt);
      if ((this.phase === 'result' || this.phase === 'clash') && !this.buffer) {
        [['Digit1', 'Numpad1'], ['Digit2', 'Numpad2'], ['Digit3', 'Numpad3']].forEach((ks, i) => { if (I.keyPressed(...ks)) { this.buffer = MOVES[i]; A('ui_hover'); } });
      }
      if (this.bubble) { this.bubble.t -= rdt; if (this.bubble.t <= 0) this.bubble = null; }
      if (this.vs) this.vs.t += rdt;
      if (this.ribbon) { this.ribbon.t += rdt; if (this.ribbon.t > 0.85) this.ribbon = null; }
      if (this.result) this.result.t += rdt;
      if (this.endBanner) this.endBanner.t += rdt;
      if (this.foulFly) { this.foulFly.t += rdt; if (this.foulFly.t > 0.6) this.foulFly = null; }
      if (this.pipPop) { this.pipPop.t += rdt; if (this.pipPop.t > 0.6) this.pipPop = null; }
      if (this.unlocks) this.unlocks.t += rdt;
      if (this.endMenu) { this.endT += rdt; if (this.endT > 0.3) { this.endMenu.update(rdt); if (I.keyPressed('KeyR')) this.endMenu.activate(this.endMenu.items[0]); } }
      if (this.R.cos.base === 'titan' && this.R.visible && Math.random() < 0.12) { const p = HC.Hand.pointOf(this.R, U.rand(-30, 30), U.rand(-14, 14)); V().motes(p[0], p[1], 2, 2, 1, U.pick(HC.GEM_COLORS)); }
    },

    draw(ctx) {
      const cam = HC.Cam;
      ctx.save();
      if (cam.zoom > 1.001) { ctx.translate(240, 135); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-240, -135); }
      ctx.translate(cam.ox, cam.oy);
      this.stage.draw(ctx);
      // hard elliptical shadows
      for (const h of [this.R, this.P]) if (h.visible) {
        const sx = Math.round(h.x + this.dirOf(h) * 26), hgt = U.clamp((HC.FLOOR - h.y) / 80, 0, 1), w = Math.round(40 - hgt * 12);
        ctx.fillStyle = 'rgba(150,120,175,0.35)';
        for (let y = -3; y <= 3; y++) { const ww = Math.round(w * Math.sqrt(1 - (y * y) / 12) / 2); ctx.fillRect(sx - ww, HC.FLOOR + 6 + y, ww * 2, 1); }
      }
      if (HC.PFX) HC.PFX.draw(ctx, 'back');
      HC.Hand.draw(ctx, this.R); HC.Hand.draw(ctx, this.P);
      if (this.cracks.length && this.R.visible) this.drawCracks(ctx);
      if (this.tell && this.tell.t > 0.85) this.drawTellWorld(ctx);
      if (HC.PFX) HC.PFX.draw(ctx, 'front');
      V().draw(ctx, 'world');
      ctx.restore();
      if (this.ifr && HC.Time.t - this.ifr.t0 < 0.05) this.drawImpactFrame(ctx, cam);

      if (this.heartPulse > 0 || (this.matchPoint && (this.matchPoint[0] || this.matchPoint[1]) && this.phase === 'select')) this.drawVignette(ctx);
      if (this.labels) this.drawLabels(ctx);
      if (this.tell && this.tell.t > 0.85 && this.phase === 'select') this.drawTellChip(ctx);
      if (!this.vs && !this.endBanner) this.drawHUD(ctx);
      if (this.phase === 'select' || this.cardsY < 99) this.drawCards(ctx);
      if (this.foulFly) this.drawFoulFly(ctx);
      if (this.ribbon) this.drawRoundRibbon(ctx);
      if (this.result) this.drawResult(ctx);
      if (this.bubble) { const p = HC.Hand.pointOf(this.R, 0, -24); HC.UI.bubble(ctx, this.bubble.text, U.clamp(p[0], 70, 410), Math.max(74, p[1] - 6), { maxW: 170 }); }
      if (this.vs) this.drawVS(ctx);
      V().draw(ctx, 'top');
      V().draw(ctx, 'iframe');
      if (this.endBanner) this.drawEnd(ctx);
      if (this.phase === 'intro' && this.P.visible && Math.floor(HC.Time.t * 2) % 2) F(ctx, 'ENTER >>', 472, 258, { align: 'right', color: C.ink, outline: C.paper });
      if (this.paused) this.drawPause(ctx);
      if (this.confirm) this.drawConfirm(ctx);
      if (this.online) this.drawOnline(ctx);
      if (this.phase !== 'end' && this.phase !== 'intro' && !this.paused && !this.confirm && !(this.online && this.netLost)) {
        const pb = PAUSE_BTN, yy = HC.UI.button3d(ctx, pb.x, pb.y, pb.w, pb.h, 'ghost', 'normal');
        ctx.fillStyle = C.ink; ctx.fillRect(pb.x + 6, yy + 4, 2, pb.h - 8); ctx.fillRect(pb.x + pb.w - 8, yy + 4, 2, pb.h - 8);
      }
    },

    // art-directed impact frame: ink screen, winner as white silhouette, loser in result colour (3 frames)
    drawImpactFrame(ctx, cam) {
      const f = this.ifr;
      if (!this._ifc) this._ifc = HC.makeCanvas(HC.W, HC.H);
      const oc = this._ifc.getContext('2d');
      ctx.fillStyle = C.ink; ctx.fillRect(0, 0, HC.W, HC.H);
      HC.UI.burst(ctx, 240, REST_Y - 4, 30, 90, 14, f.col, 0.2, null);
      for (const [h, col] of [[f.L, f.col === C.sun ? C.p2 : C.sun], [f.W, C.paper]]) {
        oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalCompositeOperation = 'source-over'; oc.clearRect(0, 0, HC.W, HC.H);
        if (cam.zoom > 1.001) { oc.translate(240, 135); oc.scale(cam.zoom, cam.zoom); oc.translate(-240, -135); }
        oc.translate(cam.ox, cam.oy);
        const fl = h.fx.flash; h.fx.flash = 0; HC.Hand.draw(oc, h); h.fx.flash = fl;
        oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalCompositeOperation = 'source-in'; oc.fillStyle = col; oc.fillRect(0, 0, HC.W, HC.H);
        ctx.drawImage(this._ifc, 0, 0);
      }
    },

    drawCracks(ctx) {
      for (const segs of this.cracks) {
        const pts = segs.map(([x, y]) => HC.Hand.pointOf(this.R, x, y));
        for (let i = 0; i < pts.length - 1; i++) { HC.Px.line(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], C.ink, 2); HC.Px.line(ctx, pts[i][0] - 1, pts[i][1] - 1, pts[i + 1][0] - 1, pts[i + 1][1] - 1, C.butter, 1); }
      }
    },
    drawVignette(ctx) {
      const mine = this.matchPoint[0] && !this.matchPoint[1], col = mine ? C.sun : this.rival.boss ? C.boss : C.rose;
      const th = 6 + Math.round(this.heartPulse * 6), lv = 0.45 + this.heartPulse * 0.4;
      HC.Px.ditherRect(ctx, 0, 0, HC.W, th, col, lv); HC.Px.ditherRect(ctx, 0, HC.H - th, HC.W, th, col, lv);
      HC.Px.ditherRect(ctx, 0, th, th, HC.H - th * 2, col, lv); HC.Px.ditherRect(ctx, HC.W - th, th, th, HC.H - th * 2, col, lv);
    },
    // world-space part of the tell (on the rival's hand)
    drawTellWorld(ctx) {
      const t = this.tell, mcol = HC.MOVE_COL[t.move];
      if (t.kind === 'spray') { const p = HC.Hand.pointOf(this.R, 4, -2); [[0, 0, 5], [6, -3, 3], [-5, 4, 2], [9, 5, 2], [-2, -7, 2]].forEach(([dx, dy, r]) => { HC.Px.disc(ctx, p[0] + dx, p[1] + dy, r + 1, C.ink); HC.Px.disc(ctx, p[0] + dx, p[1] + dy, r, mcol); }); }
      if (t.kind === 'gem') { const p = HC.Hand.pointOf(this.R, 12, -4), k = (Math.sin(t.t * 8) + 1) / 2; HC.Px.ring(ctx, p[0], p[1], 10 + k * 5, 2, mcol); HC.UI.sparkle(ctx, p[0] + 12, p[1] - 10, 3, mcol); }
      if (t.kind === 'scan') { const p = HC.Hand.pointOf(this.R, 30, 0), y = Math.round(p[1] - 16 + ((t.t * 40) % 32)); ctx.fillStyle = C.rose; ctx.fillRect(Math.round(p[0] - 50), y, 60, 1); }
    },
    // the readable chip: what the tell says
    drawTellChip(ctx) {
      const t = this.tell, UI = HC.UI, k = Math.min(1, (t.t - 0.85) / 0.15);
      let label;
      if (t.kind === 'scan') label = HC.t('tell_scan').replace('{P}', t.pct);
      else label = HC.t('tell_' + t.kind);
      const mv = t.kind === 'scan' ? t.predict : t.move;
      const w = HC.Font.measure(label) + HC.Font.measure(HC.t(mv)) + 30, x = Math.round(352 - w / 2), y = 58 - Math.round((1 - E.outBack(k)) * 8);
      UI.panel(ctx, x, y, w, 15, { fill: t.kind === 'scan' ? '#FBD3D6' : C.paper, shadow: 2, border: this.rival.boss ? C.boss : C.ink });
      // eye icon
      ctx.fillStyle = C.ink; ctx.fillRect(x + 4, y + 7, 7, 1); ctx.fillRect(x + 5, y + 5, 5, 1); ctx.fillRect(x + 5, y + 9, 5, 1); ctx.fillStyle = this.sideCol[1]; ctx.fillRect(x + 7, y + 6, 2, 3);
      F(ctx, label, x + 14, y + 4, { color: C.ink });
      const gx = x + 16 + HC.Font.measure(label);
      UI.glyph(ctx, mv, gx, y + 3, HC.MOVE_COL[mv], null);
      F(ctx, HC.t(mv), gx + 11, y + 4, { color: C.ink2 });
    },

    // ---------- HUD (brand/mockup-gameplay.png + ui-kit.png §03) ----------
    // player panels: portrait, P1/P2 tag, name, stars (rounds to win), last move tag; centre: RONDA ribbon + LCD timer
    drawHUD(ctx) {
      const t = HC.Time.t, UI = HC.UI, MV = HC.MOVE;
      for (let side = 0; side < 2; side++) {
        const right = side === 1, col = this.sideCol[side];
        const pw = 170, px = right ? HC.W - 4 - pw : 4, py = 4, ph = 34;
        UI.panel(ctx, px, py, pw, ph, { fill: C.paper, shadow: 3 });
        // portrait window
        const fx = right ? px + pw - 32 : px + 4;
        ctx.fillStyle = C.ink; ctx.fillRect(fx - 1, py + 3, 30, 28); ctx.fillStyle = right ? '#F4EBF7' : C.sky2; ctx.fillRect(fx, py + 4, 28, 26);
        ctx.drawImage(this.portraits[side], 4, 4, 28, 28, fx, py + 4, 28, 26);
        // P1 / P2 tag + name
        const tag = HC.t(side ? 'p2_tag' : 'p1_tag'), tw = HC.Font.measure(tag) + 6;
        const tx = right ? fx - 6 - tw : fx + 34;
        ctx.fillStyle = C.ink; ctx.fillRect(tx - 1, py + 4, tw + 2, 11); ctx.fillStyle = col; ctx.fillRect(tx, py + 5, tw, 9);
        F(ctx, tag, tx + tw / 2, py + 6, { align: 'center', color: C.paper });
        F(ctx, this.names[side], right ? tx - 5 : tx + tw + 5, py + 6, { align: right ? 'right' : 'left', color: C.ink, maxWidth: 80 });
        // stars (one per round to win) / boss gems
        for (let i = 0; i < this.toWin; i++) {
          const [cx, cy] = this.pipPos(side, i);
          const filled = i < this.score[side];
          const pop = this.pipPop && this.pipPop.side === side && i === this.score[side] - 1 && this.pipPop.t > 0 ? Math.round((1 - this.pipPop.t / 0.6) * 2) : 0;
          const mpPulse = this.matchPoint && this.matchPoint[side] && i === this.toWin - 1 && !filled && Math.floor(t * 4) % 2;
          if (this.rival.boss && side === 1) {
            ctx.fillStyle = C.ink; for (let k = -5; k <= 5; k++) ctx.fillRect(cx - (5 - Math.abs(k)), cy + k, (5 - Math.abs(k)) * 2 + 1, 1);
            ctx.fillStyle = filled ? HC.GEM_COLORS[i % 5] : C.sandL; for (let k = -4; k <= 4; k++) ctx.fillRect(cx - (4 - Math.abs(k)), cy + k, (4 - Math.abs(k)) * 2 + 1, 1);
          } else UI.star(ctx, cx - 4, cy - 4 - pop, filled || mpPulse, mpPulse && !filled ? C.peach : C.sun);
        }
        F(ctx, this.score[side] + '/' + this.toWin, right ? px + 8 : px + pw - 8, py + 23, { align: right ? 'left' : 'right', color: C.muted });
        // fouls: three small cards under the panel
        const fx0 = right ? px + pw - 30 : px + 2;
        for (let i = 0; i < 3; i++) {
          const on = i < this.faults[side], x = fx0 + i * 9, y = py + ph + 3, warn = this.faults[side] === 2 && Math.floor(t * 4) % 2;
          if (!on && !this.faults[side]) continue;
          ctx.fillStyle = C.ink; ctx.fillRect(x - 1, y - 1, 8, 11);
          ctx.fillStyle = on ? C.sun : (warn ? C.sunL : C.sandL); ctx.fillRect(x, y, 6, 9);
          if (on) { ctx.fillStyle = C.ink; ctx.fillRect(x + 2, y + 2, 2, 3); ctx.fillRect(x + 2, y + 6, 2, 1); }
        }
        // last revealed move tag (mockup: PIEDRA / TIJERA chips)
        const last = [...this.history].reverse().find(h => h.res && (side ? h.r : h.p));
        const lm = last && (side ? last.r : last.p);
        if (lm) {
          const lt = HC.t(lm), lw = HC.Font.measure(lt) + 8, lx = right ? px + 6 : px + pw - 6 - lw;
          ctx.fillStyle = C.ink; ctx.fillRect(lx - 1, py + 4, lw + 2, 11); ctx.fillStyle = MV[lm].bg; ctx.fillRect(lx, py + 5, lw, 9); ctx.fillStyle = MV[lm].p; ctx.fillRect(lx, py + 12, lw, 2);
          F(ctx, lt, lx + lw / 2, py + 6, { align: 'center', color: MV[lm].d });
        }
        // status chip (choosing / ready)
        if (this.phase === 'select' || this.phase === 'wait') {
          const ready = this.status[side] === HC.t('st_ready');
          const txt = ready ? '+ ' + this.status[side] : this.status[side] + (side === 1 && !ready ? '.'.repeat(1 + Math.floor(t * 4) % 3) : '');
          const sw = HC.Font.measure(txt) + 12, sx = right ? px + pw - sw - 34 : px + 36;
          UI.panel(ctx, sx, py + ph + 3, sw, 11, { fill: ready ? C.win : C.paper, shadow: 1, top: false });
          F(ctx, txt, sx + sw / 2, py + ph + 5, { align: 'center', color: ready ? C.paper : C.muted, outline: ready ? C.ink : null });
        }
        // streak badge (RACHA xN) and match point
        const sk = this.streak[side];
        if (sk >= 2) UI.streakBadge(ctx, right ? px + pw : px, py + ph + 17, sk, t, right);
        if (this.matchPoint && this.matchPoint[side] && this.phase === 'select') {
          const mt = HC.t('match_point'), mw = HC.Font.measure(mt) + 10, mx = right ? px + pw - mw : px;
          const my = py + ph + (sk >= 2 ? 31 : 17);
          ctx.fillStyle = C.ink; ctx.fillRect(mx - 1, my - 1, mw + 2, 12); ctx.fillStyle = Math.floor(t * 4) % 2 ? C.coral : C.rasp; ctx.fillRect(mx, my, mw, 10);
          F(ctx, mt, mx + mw / 2, my + 2, { align: 'center', color: C.paper });
        }
      }
      // centre: RONDA ribbon + Casio LCD timer
      UI.banner(ctx, 240, 3, (HC.t('round') + ' ' + Math.max(1, this.round)), { scale: 1, h: 15, minW: 74, variant: 'ribbon', kind: 'butter' });
      if (this.phase === 'select' || this.phase === 'wait') {
        const sec = Math.max(0, Math.ceil(this.timer)), urgent = sec <= 5 && Math.floor(t * 6.6) % 2;
        UI.lcd(ctx, 240, 23 - Math.round(this.timerPulse || 0), '00:' + String(sec).padStart(2, '0'), { scale: 1, urgent });
        if (this.locked && !this.aiLocked) F(ctx, HC.t('waiting'), 240, 54, { align: 'center', color: C.ink, outline: C.paper });
      } else UI.lcd(ctx, 240, 23, '--:--', { scale: 1 });
      // round history (last 6)
      const hist = this.history.slice(-6);
      if (hist.length) {
        const hx = 240 - hist.length * 10, hy = 40;
        hist.forEach((h, i) => {
          const x = hx + i * 20, y = hy;
          if (h.cur) { if (Math.floor(t * 3) % 2) { ctx.fillStyle = C.ink2; ctx.fillRect(x, y, 18, 1); ctx.fillRect(x, y + 9, 18, 1); ctx.fillRect(x, y, 1, 10); ctx.fillRect(x + 17, y, 1, 10); } return; }
          const bg = h.res === 'win' ? C.sunL : h.res === 'lose' ? '#FDE8E6' : h.res && h.res.indexOf('fault') === 0 ? C.sandL : '#F4EBF7';
          ctx.fillStyle = C.ink; ctx.fillRect(x, y, 18, 10); ctx.fillStyle = bg; ctx.fillRect(x + 1, y + 1, 16, 8);
          if (h.res && h.res.indexOf('fault') === 0) { F(ctx, 'F', x + 9, y + 2, { align: 'center', color: C.ink }); return; }
          if (h.p) miniGlyph(ctx, h.p, x + 2, y + 2, MV[h.p].d);
          if (h.r) miniGlyph(ctx, h.r, x + 10, y + 2, MV[h.r].d);
        });
      }
    },
    // action cards (ui-spec §3.4): number badge, animated front-facing hand (sheet 2 '<move>_idle'), title band
    drawCards(ctx) {
      const t = HC.Time.t, UI = HC.UI, MV = HC.MOVE;
      for (let i = 0; i < 3; i++) {
        const c = this.cards[i], mv = MV[c.move];
        const focused = !this.locked && i === this.sel, chosen = this.locked === c.move;
        const sq = c.squash > 0 ? Math.round(Math.sin(c.squash * Math.PI) * 2) : 0;
        const x = CARD_X[i], y = Math.round(CARD_Y - c.lift + this.cardsY + c.dim * 8 + sq);
        const urgent = !this.locked && this.timer <= 5 && this.phase === 'select' && Math.floor(t * 4) % 2;
        // halo (selected: double gold / coral)
        if (focused || chosen) { ctx.fillStyle = C.coral; ctx.fillRect(x - 3, y - 3, CARD_W + 6, CARD_H + 6); ctx.fillStyle = C.sun; ctx.fillRect(x - 2, y - 2, CARD_W + 4, CARD_H + 4); }
        UI.panel(ctx, x, y, CARD_W, CARD_H, { fill: C.paper, border: urgent ? C.coral : C.ink, shadow: focused || chosen ? 4 : 2 });
        // art window: move badge colour with the move's pattern (colour-blind redundancy)
        ctx.fillStyle = C.ink; ctx.fillRect(x + 3, y + 3, CARD_W - 6, 56);
        ctx.fillStyle = chosen ? MV[c.move].l : mv.bg; ctx.fillRect(x + 4, y + 4, CARD_W - 8, 54);
        UI.moveTexture(ctx, c.move, x + 4, y + 4, CARD_W - 8, 54, U.mix(mv.p, mv.bg, 0.55));
        const fr = c.art[Math.floor(t * (c.art.fps || 6) + i * 2) % c.art.length];
        if (fr) ctx.drawImage(fr, x + 4, y + 4 + (focused ? Math.round(Math.sin(t * 6)) : 0));
        UI.glyph(ctx, c.move, x + CARD_W - 15, y + 6, mv.p, C.ink);
        // title band
        ctx.fillStyle = C.ink; ctx.fillRect(x + 3, y + 59, CARD_W - 6, 1);
        ctx.fillStyle = chosen || focused ? C.coral : C.sandL; ctx.fillRect(x + 3, y + 60, CARD_W - 6, 11);
        F(ctx, HC.t(c.move), x + CARD_W / 2, y + 62, { align: 'center', color: chosen || focused ? C.paper : C.ink, outline: chosen || focused ? C.ink : null });
        // beats line
        const bt = HC.t('beats_short'), bm = BEATS[c.move], bw = HC.Font.measure(bt) + 11;
        F(ctx, bt, x + CARD_W / 2 - bw / 2, y + 73, { color: C.muted });
        UI.glyph(ctx, bm, x + CARD_W / 2 - bw / 2 + HC.Font.measure(bt) + 2, y + 72, MV[bm].p, null);
        // key badge (ink square, gold number)
        ctx.fillStyle = C.ink; ctx.fillRect(x - 3, y - 3, 12, 12); ctx.fillStyle = focused || chosen ? C.sun : C.paper; ctx.fillRect(x - 2, y - 2, 10, 10);
        F(ctx, String(i + 1), x + 3, y, { align: 'center', color: C.ink });
        if (focused && Math.floor(t * 2) % 2) { ctx.fillStyle = C.ink; for (let k = 0; k < 4; k++) ctx.fillRect(x + CARD_W / 2 - 3 + k, y - 12 + k, 7 - k * 2, 1); }
        if (chosen) { const ct = HC.t('chosen_tag'), cw = HC.Font.measure(ct) + 10; ctx.fillStyle = C.ink; ctx.fillRect(x + CARD_W / 2 - cw / 2 - 1, y - 10, cw + 2, 12); ctx.fillStyle = C.rasp; ctx.fillRect(x + CARD_W / 2 - cw / 2, y - 9, cw, 10); F(ctx, ct, x + CARD_W / 2, y - 8, { align: 'center', color: C.paper }); }
        if (c.dim > 0.05) HC.Px.ditherRect(ctx, x, y, CARD_W, CARD_H, C.grey, c.dim * 0.75);
      }
      if (this.buffer) F(ctx, '> ' + HC.t(this.buffer), 240, 172, { align: 'center', color: C.ink, outline: C.paper });
    },
    drawLabels(ctx) {
      const { pm, rm } = this.labels, UI = HC.UI, MV = HC.MOVE;
      const lab = (move, x) => {
        const w = HC.Font.measure(HC.t(move)) + 22, lx = Math.round(x - w / 2);
        UI.panel(ctx, lx, 162, w, 14, { fill: MV[move].bg, shadow: 2, top: false });
        ctx.fillStyle = MV[move].p; ctx.fillRect(lx + 1, 173, w - 2, 2);
        UI.glyph(ctx, move, lx + 3, 164, MV[move].p, null); F(ctx, HC.t(move), lx + 15, 165, { color: MV[move].d });
      };
      lab(pm, 156); lab(rm, 324);
    },
    drawFoulFly(ctx) {
      const f = this.foulFly, k = Math.min(1, f.t / 0.4), e = E.inOutCubic(k);
      const tx = 46 + this.toWin * 11 + 6 + (f.n - 1) * 9, ty = 16;
      const x = Math.round(240 + (tx - 240) * e), y = Math.round(120 + (ty - 120) * e - Math.sin(e * Math.PI) * 30);
      const s = Math.round(3 - 2 * e);
      ctx.fillStyle = C.ink; ctx.fillRect(x - 1, y - 1, 7 * s + 2, 10 * s + 2); ctx.fillStyle = C.sun; ctx.fillRect(x, y, 7 * s, 10 * s);
    },
    drawRoundRibbon(ctx) {
      const r = this.ribbon, k = Math.min(1, r.t / 0.15), out = r.t > 0.7 ? (r.t - 0.7) / 0.15 : 0;
      ctx.save(); ctx.beginPath(); ctx.rect(Math.round(-HC.W * out * 1.2), 0, HC.W, HC.H); ctx.clip();
      const h = Math.round(26 * E.outBack(k));
      if (h > 2) HC.UI.ribbon(ctx, 86, h, r.fill, k >= 1 ? r.text : null, { scale: 2, kind: r.fill === C.p1 ? 'coral' : 'butter', variant: r.fill === C.p1 ? 'paper' : 'ribbon' });
      if (r.sub && k >= 1) F(ctx, r.sub, 240, 116, { align: 'center', color: C.sun, outline: C.ink, shadow: C.ink });
      ctx.restore();
    },
    drawResult(ctx) {
      const r = this.result, k = Math.min(1, r.t / 0.18);
      const h = Math.round(24 * E.outBack(k));
      const rk = r.kind || 'win';
      if (h > 2) HC.UI.ribbon(ctx, 184, h, r.fill, k >= 1 ? r.text : null, { scale: 2, kind: rk === 'draw' ? 'lav' : rk === 'lose' ? 'coral' : 'butter', variant: rk === 'draw' ? 'draw' : rk === 'lose' ? 'paper' : 'ribbon' });
      if (k >= 1) { const w = HC.Font.measure(r.rule) + 14; HC.UI.panel(ctx, 240 - w / 2, 214, w, 13, { fill: C.paper, shadow: 1, top: false }); F(ctx, r.rule, 240, 217, { align: 'center', color: C.ink }); }
    },
    drawVS(ctx) {
      const v = this.vs, k = Math.min(1, v.t / 0.22), out = v.out ? 1 : 0, UI = HC.UI;
      const sl = Math.round((1 - E.outCubic(k)) * -300 - out * 320), sr = -sl;
      ctx.fillStyle = 'rgba(251,245,231,0.78)'; ctx.fillRect(0, 0, HC.W, HC.H);
      HC.UI.rays(ctx, 240, 132, v.t, { n: 14, spread: 90, gap: 50 });
      const fi = Math.min(5, Math.floor(v.t * 6));
      // P1 band (coral, dithered into gold at the top edge)
      for (let j = 0; j < 62; j++) { const c0 = j < 2 || j > 59 ? C.ink : j < 8 ? (j % 2 ? C.peach : C.sun) : j > 54 ? C.rasp : C.p1; ctx.fillStyle = c0; ctx.fillRect(sl - 20 + Math.floor(j / 3), 64 + j, 290, 1); }
      UI.panel(ctx, sl + 10, 60, 120, 68, { fill: C.sky2, shadow: 3 });
      const a0 = this.vsArt && this.vsArt[0][fi]; if (a0) ctx.drawImage(a0, sl + 12, 62, 116, 64);
      HC.UI.title(ctx, this.names[0], sl + 140, 80, 3, 'paper', 'left');
      // P2 band
      const rc = this.sideCol[1], rcd = this.rival.boss ? C.lavD : C.p2d;
      for (let j = 0; j < 62; j++) { ctx.fillStyle = j < 2 || j > 59 ? C.ink : j > 54 ? rcd : rc; ctx.fillRect(sr + 210 - Math.floor(j / 3), 140 + j, 290, 1); }
      UI.panel(ctx, sr + 350, 136, 120, 68, { fill: '#F4EBF7', shadow: 3 });
      const a1 = this.vsArt && this.vsArt[1][fi]; if (a1) { ctx.save(); ctx.translate(sr + 468, 138); ctx.scale(-1, 1); ctx.drawImage(a1, 0, 0, 116, 64); ctx.restore(); }
      F(ctx, HC.tn(this.rival.name) || this.rival.short, sr + 340, 150, { scale: 1, color: C.paper, outline: C.ink, align: 'right', maxWidth: 180 });
      const lvl = this.rival.ai === 'ultra' ? 3 : this.rival.ai === 'hard' ? 2 : 1;
      for (let i = 0; i < 3; i++) UI.star(ctx, sr + 300 + i * 12 - 4, 166, i < lvl);
      const rec = HC.Save.data.records[this.rival.id];
      if (rec) F(ctx, HC.t('vs_record') + rec.w + '-' + rec.l, sr + 340, 186, { align: 'right', color: C.paper, outline: C.ink });
      if (v.t > 0.22 && !v.out) {
        const s = v.t < 0.3 ? 9 : 7;
        HC.UI.vsBurst(ctx, 240, 132, 52, v.t, null);
        HC.UI.title(ctx, 'VS', 240, 132 - s * 3.5, s, 'hero');
        HC.UI.sparkle(ctx, 196, 104, 4, C.sun); HC.UI.sparkle(ctx, 288, 162, 3, C.teal); HC.UI.sparkle(ctx, 300, 100, 2, C.pink);
      }
    },
    drawEnd(ctx) {
      const b = this.endBanner, UI = HC.UI, k = Math.min(1, b.t / 0.2);
      const h = Math.round(40 * E.outBack(k));
      if (h > 2) UI.ribbon(ctx, 6, h, b.fill, k >= 1 ? b.text : null, { scale: 4, kind: b.fill === C.p1 ? 'butter' : 'lav', variant: b.fill === C.p1 ? 'ribbon' : 'draw' });
      if (b.sub && k >= 1) { UI.panel(ctx, 186, 50, 108, 13, { fill: C.mint, shadow: 2, top: false }); F(ctx, b.sub, 240, 53, { align: 'center', color: C.ink }); UI.sparkle(ctx, 182, 50, 3, C.sun); UI.sparkle(ctx, 298, 62, 3, C.teal); }
      if (!this.endMenu) return;
      const e = E.outCubic(Math.min(1, this.endT / 0.3)), y0 = Math.round(66 + (1 - e) * 120);
      UI.panel(ctx, 70, y0, 340, 158, { fill: C.paper, shadow: 4, double: true });
      // score line with portraits
      UI.panel(ctx, 80, y0 + 8, 40, 40, { fill: C.sky2, shadow: 2 }); ctx.drawImage(this.portraits[0], 82, y0 + 10);
      UI.panel(ctx, 360, y0 + 8, 40, 40, { fill: C.sky2, shadow: 2 }); ctx.drawImage(this.portraits[1], 362, y0 + 10);
      F(ctx, this.names[0], 128, y0 + 12, { color: C.p1, outline: null });
      F(ctx, this.names[1], 352, y0 + 12, { align: 'right', color: this.sideCol[1] });
      HC.UI.title(ctx, this.score[0] + ' - ' + this.score[1], 240, y0 + 20, 3, this.score[0] > this.score[1] ? 'hero' : 'rival');
      // rounds row
      F(ctx, HC.t('rounds'), 84, y0 + 56, { color: C.ink2 });
      this.history.filter(h => h.res).slice(-12).forEach((h, i) => {
        const x = 84 + i * 26, y = y0 + 68;
        const bg = h.res === 'win' ? C.sunL : h.res === 'lose' ? '#FDE8E6' : h.res.indexOf('fault') === 0 ? C.sandL : '#F4EBF7';
        ctx.fillStyle = C.ink; ctx.fillRect(x, y, 24, 14); ctx.fillStyle = bg; ctx.fillRect(x + 1, y + 1, 22, 12);
        if (h.res.indexOf('fault') === 0) { F(ctx, 'F', x + 12, y + 4, { align: 'center', color: C.ink }); return; }
        UI.glyph(ctx, h.p, x + 2, y + 3, HC.MOVE_COL[h.p], null); UI.glyph(ctx, h.r, x + 13, y + 3, HC.MOVE_COL[h.r], null);
        if (h.res === 'win') UI.check(ctx, x + 18, y - 4, C.win);
      });
      // stats
      const mv = { rock: 0, paper: 0, scissors: 0 }; this.history.forEach(h => { if (h.p) mv[h.p]++; });
      const fav = Object.keys(mv).sort((a, b2) => mv[b2] - mv[a])[0];
      // reading report
      const r = this.report || {};
      UI.panel(ctx, 84, y0 + 86, 312, 32, { fill: C.sunL, shadow: 1, top: false });
      F(ctx, HC.t('report'), 90, y0 + 89, { color: C.rasp });
      F(ctx, HC.t('best_streak') + ' ' + this.bestStreak, 390, y0 + 89, { align: 'right', color: C.ink2 });
      const l1 = this.online ? (HC.Save.data.settings.lang === 'en' ? 'ONLINE MATCH - ROUNDS PLAYED: ' : 'PARTIDA ONLINE - RONDAS JUGADAS: ') + this.history.filter(h => h.p).length : HC.t('rep_read').replace('{A}', r.aiWins || 0).replace('{D}', r.decided || 0) + (r.tells ? '   ' + HC.t('rep_tells').replace('{H}', r.honestTells).replace('{T}', r.tells) : '');
      let l2;
      if (r.winStay != null && r.winStay >= 60) l2 = HC.t('rep_winstay').replace('{P}', r.winStay);
      else if (r.loseShift != null && r.loseShift >= 70) l2 = HC.t('rep_loseshift').replace('{P}', r.loseShift);
      else l2 = HC.t('rep_fav').replace('{M}', HC.t(r.fav || fav)).replace('{P}', r.favPct || Math.round(100 * mv[fav] / Math.max(1, mv.rock + mv.paper + mv.scissors)));
      if (this.reads.read || this.reads.fooled) l2 += '   ' + HC.t('rep_reads').replace('{R}', this.reads.read).replace('{F}', this.reads.fooled);
      F(ctx, l1, 90, y0 + 99, { color: C.ink }); F(ctx, l2, 90, y0 + 108, { color: C.ink });
      if (this.endQuote && !this.unlocks) {
        UI.panel(ctx, 84, y0 + 122, 312, 28, { fill: C.paper, shadow: 2 });
        F(ctx, '"' + this.endQuote + '"  - ' + this.names[1], 240, y0 + 126, { align: 'center', color: C.ink, maxWidth: 300 });
      }
      if (this.unlocks) {
        const u = this.unlocks, lines = HC.Font.wrap(u.items.join(' - '), 290).slice(0, 3), uh = 18 + lines.length * 9;
        UI.panel(ctx, 90, y0 + 122, 300, uh, { fill: C.sun, shadow: 2 });
        F(ctx, HC.t('unlocked'), 240, y0 + 126, { align: 'center', color: C.ink });
        lines.forEach((s, i) => F(ctx, s, 240, y0 + 136 + i * 9, { align: 'center', color: C.p1d }));
        UI.sparkle(ctx, 96, y0 + 124, 3, C.paper); UI.sparkle(ctx, 384, y0 + 124, 3, C.paper);
      }
      this.endMenu.draw(ctx);
    },
    drawPause(ctx) {
      HC.UI.dim(ctx, 0.75);
      HC.UI.panel(ctx, 150, 50, 180, 140, { fill: C.paper, shadow: 4, double: true, header: true, headerH: 22 });
      HC.UI.title(ctx, en() ? 'PAUSE' : 'PAUSA', 240, 56, 2, 'ribbon');
      HC.UI.logo(ctx, 240, 192, HC.Time.t, 's');
      F(ctx, HC.t('round') + ' ' + this.round + '   ' + this.score[0] + ' - ' + this.score[1], 240, 82, { align: 'center', color: C.ink });
      if (HC.Input.lastDevice !== 'touch') F(ctx, HC.t('battle_hints'), 240, 261, { align: 'center', color: C.ink2, outline: C.paper });
      this.pauseMenu.draw(ctx);
    },
    drawConfirm(ctx) {
      HC.UI.dim(ctx, 0.8);
      HC.UI.panel(ctx, 120, 100, 240, 80, { fill: C.paper, shadow: 4, double: true });
      F(ctx, this.confirm.text, 240, 116, { align: 'center', color: C.ink, maxWidth: 220 });
      this.confirmMenu.draw(ctx);
    },
  };

  function miniGlyph(ctx, move, x, y, col) {
    // 7x6 tiny version
    const G = { rock: ['.XXXXX.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.'], paper: ['XXXXXX.', 'X....XX', 'X.XX..X', 'X.....X', 'XXXXXXX'], scissors: ['XX...XX', '.XX.XX.', '..XXX..', '.XX.XX.', 'XX...XX'] }[move];
    if (!G) return;
    ctx.fillStyle = col; for (let j = 0; j < G.length; j++) for (let i = 0; i < 7; i++) if (G[j][i] === 'X') ctx.fillRect(x + i, y + j + 1, 1, 1);
  }
})(window.HC);

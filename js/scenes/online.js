/* SHOOT FIRST — online lobby: create a room (one-time 6-character code, 10 min, single guest) or join one by code.
 * Once both sides are connected and have swapped hands, the host sends 'start' and both jump into the battle. */
window.HC = window.HC || {};
(function (HC) {
  const U = HC.U, A = (n, o) => HC.Audio && HC.Audio.sfx(n, o);
  const C = HC.COL, F = (...a) => HC.UI.F(...a);
  const en = () => HC.Save.data.settings.lang === 'en';
  const L = (es, eng) => () => (en() ? eng : es);
  const KEYS = HC.Net.ALPHA.split('');                      // on-screen keypad (works on touch screens)
  const ERR = {
    'no-room': L('CÓDIGO NO ENCONTRADO O CADUCADO', 'CODE NOT FOUND OR EXPIRED'),
    'full': L('ESA SALA YA ESTÁ COMPLETA', 'THAT ROOM IS ALREADY FULL'),
    'bad-code': L('EL CÓDIGO TIENE 6 CARACTERES', 'THE CODE HAS 6 CHARACTERS'),
    'timeout': L('NO SE PUDO CONECTAR CON TU RIVAL', 'COULD NOT REACH YOUR RIVAL'),
    'expired': L('EL CÓDIGO CADUCÓ (10 MIN)', 'THE CODE EXPIRED (10 MIN)'),
    'closed': L('TU RIVAL SE DESCONECTÓ', 'YOUR RIVAL DISCONNECTED'),
    'left': L('TU RIVAL SALIÓ DE LA SALA', 'YOUR RIVAL LEFT THE ROOM'),
    'browser-incompatible': L('TU NAVEGADOR NO SOPORTA WEBRTC', 'YOUR BROWSER DOES NOT SUPPORT WEBRTC'),
    'nolib': L('NO SE CARGÓ EL MÓDULO DE RED', 'THE NETWORK MODULE DID NOT LOAD'),
  };
  const errText = (e) => (ERR[e && e.type] || L('SIN CONEXIÓN CON EL SERVIDOR DE SALAS', 'NO CONNECTION TO THE ROOM SERVER'))();

  HC.scenes.online = {
    enter(p) {
      p = p || {};
      this.t = 0; this.stage = new HC.Stage('arena'); this.toast = null; this.typed = ''; this.startT = -1;
      this.pPort = HC.Hand.portrait(HC.playerCos(), 56, 56, false); this.rPort = null;
      this._gesture = (e) => this.onGesture(e);
      ['pointerup', 'click', 'keydown'].forEach(t => window.addEventListener(t, this._gesture));
      HC.Audio && HC.Audio.playMusic('menu');
      const N = HC.Net;
      this.offs = [
        N.on('open', () => { A('unlock'); this.view = 'lobby'; this.build(); }),
        N.on('hello', () => { this.rPort = HC.Hand.portrait(HC.renderCos(N.remote.cos), 56, 56, true); if (N.role === 'host') this.startT = 1.4; }),
        N.on('start', (m) => this.launch(m)),
        N.on('error', (e) => this.showError(e)),
        N.on('close', (e) => { if (this.view !== 'error') this.showError({ type: e.reason }); }),
      ];
      if (!N.available()) { this.showError({ type: 'nolib' }); return; }
      if (p.error) { this.showError(p.error); return; }
      if (p.join) { this.typed = HC.Net.cleanCode(p.join); this.view = 'join'; this.build(); this.doJoin(); return; }
      this.view = 'menu'; this.build();
    },
    exit() {
      (this.offs || []).forEach(off => off()); this.offs = [];
      ['pointerup', 'click', 'keydown'].forEach(t => window.removeEventListener(t, this._gesture));
      window.removeEventListener('paste', this._paste);
    },
    // ---------- actions ----------
    doHost() {
      this.view = 'hosting'; this.build(); A('ui_click');
      HC.Net.host().then(() => { A('card_flip'); }).catch(() => { /* error event shows it */ });
    },
    doJoin() {
      if (this.typed.length !== HC.Net.CODE_LEN) { A('ui_denied'); this.flashToast(ERR['bad-code']()); return; }
      this.view = 'connecting'; this.build(); A('ui_click');
      HC.Net.join(this.typed).catch(() => { /* error event shows it */ });
    },
    cancel(to) { HC.Net.leave(); A('ui_back'); if (to === 'title') { HC.go('title'); return; } this.view = 'menu'; this.build(); },
    showError(e) { if (HC.Net.state !== 'connected') HC.Net.leave(true); this.err = errText(e); this.view = 'error'; this.build(); A('ui_denied'); },
    launch(m) {
      const N = HC.Net; if (!N.remote) return;
      const params = { mode: 'online', online: true, toWin: U.clamp(m.toWin | 0, 1, 4), game: m.game | 0, stage: 'arena', rcos: N.remote.cos, short: false };
      HC.go('battle', params);
    },
    // Clipboard writes are only allowed inside a real user gesture. Menu buttons fire a frame after pointerdown, and on
    // touch screens pointerdown isn't even a gesture, so the copy buttons run from these window listeners instead:
    // pointerup / click (finger or mouse released) and keydown (Enter/Space on the focused button).
    copyTargets() { return this.view === 'hosting' && this.menu ? this.menu.items.filter(it => it.copy && !it.hidden) : []; },
    onGesture(e) {
      const its = this.copyTargets(); if (!its.length || !HC.Net.code) return;
      let it = null;
      if (e.type === 'keydown') { if (e.code === 'Enter' || e.code === 'Space') { const f = this.menu.items[this.menu.focus]; if (f && f.copy) it = f; } }
      else it = its.find(i => this.menu.hit(i));
      if (!it) return;
      const now = performance.now(); if (now - (this.lastCopy || 0) < 400) return;      // pointerup + click: copy once
      this.lastCopy = now;
      this.copyNow(it.copy(), it.done());
    },
    copyNow(text, label) {
      let ok = false;
      // 1) legacy path, synchronous inside the gesture: works on http, file://, old Safari and in-app webviews
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px';
        document.body.appendChild(ta); ta.focus({ preventScroll: true }); ta.select(); ta.setSelectionRange(0, text.length);
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
      if (ok) { A('unlock'); this.flashToast(label); }
      // 2) async Clipboard API (secure contexts); also the only path on some newer browsers
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => { if (!ok) { A('unlock'); this.flashToast(label); } }, () => { if (!ok) this.manualCopy(text); });
      } else if (!ok) this.manualCopy(text);
    },
    // last resort: show it in a native prompt, already selected, so the player can copy it by hand
    manualCopy(text) { this.flashToast(text); setTimeout(() => { try { window.prompt(L('COPIA ESTE TEXTO:', 'COPY THIS TEXT:')(), text); } catch (e) { /* ignore */ } }, 30); },
    flashToast(text) { this.toast = { text, t: 2.2 }; },
    typeKey(ch) { if (this.typed.length < HC.Net.CODE_LEN) { this.typed += ch; A('ui_hover'); } },
    // ---------- menus per view ----------
    build() {
      const B = (label, fn, o) => Object.assign({ type: 'button', label, onClick: fn }, o || {});
      let items = [];
      window.removeEventListener('paste', this._paste);
      if (this.view === 'menu') {
        items = [
          HC.UI.backButton(() => HC.go('title')),
          B(L('CREAR SALA', 'CREATE ROOM'), () => this.doHost(), { primary: true, x: 150, y: 120, w: 180, h: 24, scale: 2 }),
          B(L('UNIRME CON CÓDIGO', 'JOIN WITH CODE'), () => { this.typed = ''; this.view = 'join'; this.build(); A('ui_click'); }, { kind: 'mint', x: 150, y: 154, w: 180, h: 20 }),
          B(L('EDITAR MI MANO', 'EDIT MY HAND'), () => HC.go('workshop', { back: 'online' }), { kind: 'secondary', x: 150, y: 184, w: 180, h: 18 }),
        ];
        this.menu = new HC.UI.Menu(items); this.menu.focus = 1; return;
      }
      if (this.view === 'hosting') {
        items = [
          // the copy itself happens in onGesture (see above); onClick only gives the button its press feedback
          B(L('COPIAR ENLACE', 'COPY LINK'), () => {}, { primary: true, x: 104, y: 176, w: 132, h: 20, copy: () => HC.Net.inviteLink(), done: L('¡ENLACE COPIADO!', 'LINK COPIED!') }),
          B(L('COPIAR CÓDIGO', 'COPY CODE'), () => {}, { kind: 'mint', x: 244, y: 176, w: 132, h: 20, copy: () => HC.Net.code || '', done: L('¡CÓDIGO COPIADO!', 'CODE COPIED!') }),
          B(L('CANCELAR', 'CANCEL'), () => this.cancel(), { back: true, kind: 'ghost', x: 180, y: 206, w: 120, h: 18 }),
        ];
      } else if (this.view === 'join') {
        KEYS.forEach((k, i) => items.push(B(() => k, () => this.typeKey(k), { x: 118 + (i % 8) * 31, y: 112 + Math.floor(i / 8) * 21, w: 27, h: 17 })));
        items.push(B(L('BORRAR', 'DELETE'), () => { this.typed = this.typed.slice(0, -1); A('ui_back'); }, { kind: 'secondary', x: 118, y: 200, w: 76, h: 18 }));
        items.push(B(L('UNIRME', 'JOIN'), () => this.doJoin(), { primary: true, x: 200, y: 200, w: 160, h: 18 }));
        items.push(B(L('VOLVER', 'BACK'), () => this.cancel(), { back: true, kind: 'ghost', x: 200, y: 224, w: 80, h: 16 }));
        this._paste = (e) => { const s = HC.Net.cleanCode((e.clipboardData || window.clipboardData).getData('text').split('sala=').pop()); if (s) { this.typed = s; A('card_flip'); } };
        window.addEventListener('paste', this._paste);
        this.menu = new HC.UI.Menu(items, { noLetterNav: true }); this.menu.focus = KEYS.length + 1; return;
      } else if (this.view === 'connecting' || this.view === 'lobby') {
        items = [B(L('SALIR', 'LEAVE'), () => this.cancel(), { back: true, kind: 'ghost', x: 180, y: 214, w: 120, h: 18 })];
      } else if (this.view === 'error') {
        items = [
          B(L('VOLVER', 'BACK'), () => { this.view = 'menu'; this.build(); A('ui_back'); }, { primary: true, x: 170, y: 170, w: 140, h: 20 }),
        ];
      }
      this.menu = new HC.UI.Menu(items); this.menu.focus = 0;
    },
    update(dt, rdt) {
      this.t += rdt; this.stage.update(dt); HC.VFX.update(dt);
      if (this.toast && (this.toast.t -= rdt) <= 0) this.toast = null;
      const I = HC.Input, N = HC.Net;
      if (I.keyPressed('Escape')) { if (this.view === 'menu') { A('ui_back'); HC.go('title'); } else this.cancel(); return; }
      // physical keyboard on the join screen: letters type, Backspace deletes, Enter joins (handled before the menu)
      if (this.view === 'join') {
        for (const k of KEYS) if (I.keyPressed(/\d/.test(k) ? 'Digit' + k : 'Key' + k) || (/\d/.test(k) && I.keyPressed('Numpad' + k))) this.typeKey(k);
        if (I.keyPressed('Backspace')) { this.typed = this.typed.slice(0, -1); A('ui_back'); }
        if (I.keyPressed('Enter', 'NumpadEnter')) { I.keysPressed.delete('Enter'); I.keysPressed.delete('NumpadEnter'); this.doJoin(); return; }
      }
      this.menu.update(rdt);
      if (this.view === 'hosting' && N.state === 'hosting' && N.expiresAt && N.secondsLeft() <= 0) this.showError({ type: 'expired' });
      // host: once the guest's hand arrived, start the match with the host's format
      if (this.startT > 0 && (this.startT -= rdt) <= 0 && N.state === 'connected' && N.role === 'host') {
        const m = { toWin: Math.ceil(HC.Save.data.settings.format / 2), game: 1 + Math.floor(Math.random() * 1e6) };
        N.send('start', m); this.launch(m);
      }
    },
    draw(ctx) {
      const UI = HC.UI, N = HC.Net, t = this.t;
      this.stage.draw(ctx); UI.dim(ctx, 0.35);
      UI.title(ctx, HC.t('online'), 240, 8, 2, 'hero');
      UI.panel(ctx, 90, 36, 300, 212, { fill: C.paper, shadow: 4, double: true });
      const dots = '.'.repeat(1 + Math.floor(t * 3) % 3);
      if (this.view === 'menu') {
        UI.banner(ctx, 240, 46, L('SALAS PRIVADAS', 'PRIVATE ROOMS')(), { kind: 'butter', scale: 1 });
        F(ctx, L('CREA UNA SALA Y COMPARTE EL CÓDIGO,\nO ÚNETE CON EL CÓDIGO DE TU AMIGO.\nEL CÓDIGO SIRVE UNA SOLA VEZ Y DURA 10 MIN.', 'CREATE A ROOM AND SHARE THE CODE,\nOR JOIN WITH YOUR FRIEND\'S CODE.\nTHE CODE WORKS ONCE AND LASTS 10 MIN.')(), 240, 72, { align: 'center', color: C.ink2 });
      } else if (this.view === 'hosting') {
        if (!N.code || !N.expiresAt) { F(ctx, L('CREANDO SALA', 'CREATING ROOM')() + dots, 240, 110, { align: 'center', color: C.ink, scale: 2 }); }
        else {
          F(ctx, L('TU CÓDIGO DE SALA', 'YOUR ROOM CODE')(), 240, 50, { align: 'center', color: C.muted });
          UI.lcd(ctx, 240, 62, N.code.split('').join(' '), { scale: 3 });
          const s = N.secondsLeft();
          F(ctx, L('CADUCA EN ', 'EXPIRES IN ')() + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + L('  - UN SOLO USO', '  - SINGLE USE')(), 240, 104, { align: 'center', color: s < 60 ? C.rasp : C.ink2 });
          ctx.drawImage(this.pPort, 120, 116); UI.vsBurst(ctx, 240, 142, 22, t, HC.t('vs'));
          F(ctx, '?', 340, 136, { align: 'center', color: C.grey2, scale: 3 });
          F(ctx, L('ESPERANDO RIVAL', 'WAITING FOR RIVAL')() + dots, 240, 164, { align: 'center', color: C.ink });
        }
      } else if (this.view === 'join') {
        F(ctx, L('ESCRIBE O PEGA EL CÓDIGO', 'TYPE OR PASTE THE CODE')(), 240, 48, { align: 'center', color: C.muted });
        for (let i = 0; i < N.CODE_LEN; i++) {
          const x = 147 + i * 32, ch = this.typed[i], cur = i === this.typed.length && Math.floor(t * 2) % 2;
          UI.panel(ctx, x, 60, 26, 32, { fill: ch ? C.butter : C.cream, shadow: 2 });
          if (ch) F(ctx, ch, x + 13, 67, { align: 'center', color: C.ink, scale: 3 });
          else if (cur) { ctx.fillStyle = C.ink; ctx.fillRect(x + 8, 84, 10, 2); }
        }
        F(ctx, L('TECLADO, PEGAR (CTRL+V) O TOCA LAS TECLAS', 'KEYBOARD, PASTE (CTRL+V) OR TAP THE KEYS')(), 240, 99, { align: 'center', color: C.grey2 });
      } else if (this.view === 'connecting') {
        F(ctx, L('CONECTANDO CON LA SALA', 'CONNECTING TO ROOM')() + dots, 240, 100, { align: 'center', color: C.ink, scale: 1 });
        UI.lcd(ctx, 240, 120, (N.code || this.typed).split('').join(' '), { scale: 2 });
      } else if (this.view === 'lobby') {
        UI.banner(ctx, 240, 48, L('¡RIVAL CONECTADO!', 'RIVAL CONNECTED!')(), { kind: 'mint', scale: 2 });
        UI.panel(ctx, 116, 92, 60, 60, { fill: C.sky2, shadow: 2 }); ctx.drawImage(this.pPort, 118, 94);
        UI.panel(ctx, 304, 92, 60, 60, { fill: C.sky2, shadow: 2 }); if (this.rPort) ctx.drawImage(this.rPort, 306, 94);
        UI.vsBurst(ctx, 240, 122, 26, t, HC.t('vs'));
        F(ctx, HC.t('you_name'), 146, 158, { align: 'center', color: C.ink }); F(ctx, 'RIVAL', 334, 158, { align: 'center', color: C.ink });
        F(ctx, (N.role === 'host' ? L('EMPEZANDO', 'STARTING') : L('EL ANFITRIÓN EMPIEZA LA PARTIDA', 'THE HOST STARTS THE MATCH'))() + dots, 240, 182, { align: 'center', color: C.ink2 });
      } else if (this.view === 'error') {
        UI.banner(ctx, 240, 70, L('¡UPS!', 'OOPS!')(), { kind: 'coral', scale: 2 });
        F(ctx, this.err || '', 240, 118, { align: 'center', color: C.ink, maxWidth: 280 });
      }
      this.menu.draw(ctx);
      if (this.toast) { const w = Math.min(300, HC.Font.measure(this.toast.text, 1) + 20); UI.panel(ctx, 240 - w / 2, 252, w, 14, { fill: C.mint, shadow: 2 }); F(ctx, this.toast.text, 240, 255, { align: 'center', color: C.ink, maxWidth: 290 }); }
      HC.VFX.draw(ctx, 'top');
    },
  };
})(window.HC);

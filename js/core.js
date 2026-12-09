/* SHOOT FIRST! — core: canvas, scaling, input, loop, scenes, coroutines, tweens, camera */
window.HC = window.HC || {};
(function (HC) {
  const W = 480, H = 270;
  HC.W = W; HC.H = H;

  // ---------- math utils ----------
  const U = HC.U = {
    clamp: (v, a, b) => v < a ? a : v > b ? b : v,
    lerp: (a, b, t) => a + (b - a) * t,
    rand: (a, b) => a + Math.random() * (b - a),
    randi: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    chance: (p) => Math.random() < p,
    sign: (v) => v < 0 ? -1 : 1,
    dist: (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay),
    hex: (h) => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; },
    rgb: (r, g, b, a) => a === undefined ? `rgb(${r|0},${g|0},${b|0})` : `rgba(${r|0},${g|0},${b|0},${a})`,
    mix: (c1, c2, t) => { const a = U.hex(c1), b = U.hex(c2); return U.toHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); },
    toHex: (r, g, b) => '#' + [r, g, b].map(v => (Math.max(0, Math.min(255, Math.round(v)))).toString(16).padStart(2, '0')).join(''),
    alpha: (c, a) => { const x = U.hex(c); return `rgba(${x[0]},${x[1]},${x[2]},${a})`; },
  };

  // ---------- easing ----------
  HC.Ease = {
    linear: t => t,
    inQuad: t => t * t, outQuad: t => 1 - (1 - t) * (1 - t),
    inOutQuad: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
    inCubic: t => t * t * t, outCubic: t => 1 - Math.pow(1 - t, 3),
    inOutCubic: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    inBack: t => { const c1 = 1.70158, c3 = c1 + 1; return c3 * t * t * t - c1 * t * t; },
    outElastic: t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI) / 3) + 1,
    outBounce: t => { const n1 = 7.5625, d1 = 2.75; if (t < 1 / d1) return n1 * t * t; if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + .75; if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + .9375; return n1 * (t -= 2.625 / d1) * t + .984375; },
    outExpo: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
    inExpo: t => t === 0 ? 0 : Math.pow(2, 10 * t - 10),
  };

  // ---------- canvas ----------
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  canvas.id = 'screen';
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;
  HC.canvas = canvas; HC.ctx = ctx;
  HC.scale = 1;

  // touch devices (phones / tablets): fill the screen; desktop: prefer crisp integer scales
  HC.isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0 || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  function resize() {
    // #game is inset by the safe areas (notch, rounded corners, home bar), so measure it rather than the window
    const host = document.getElementById('game');
    const vw = (host && host.clientWidth) || window.innerWidth, vh = (host && host.clientHeight) || window.innerHeight;
    let s = Math.min(vw / W, vh / H);
    if (s >= 1 && !HC.isTouch) { const si = Math.floor(s); if (s - si < 0.35 || si >= 3) s = si; }
    HC.scale = s;
    canvas.style.width = Math.floor(W * s) + 'px';
    canvas.style.height = Math.floor(H * s) + 'px';
    const crt = document.getElementById('crt');
    if (crt) { crt.style.width = canvas.style.width; crt.style.height = canvas.style.height; crt.style.backgroundSize = `100% ${Math.max(2, Math.round(s))}px`; }
    HC.portrait = vh > vw * 1.1;
    applyPageArt(s);
  }
  // art that bleeds past the canvas into the page margins (wide phones): same pixel scale, centred behind the canvas
  let pageArt = null;
  function applyPageArt(s) {
    const host = document.getElementById('game'); if (!host) return;
    s = s || HC.scale;
    host.style.background = pageArt ? `url("${pageArt.src}") center / ${Math.floor(pageArt.w * s)}px ${Math.floor(H * s)}px no-repeat` : '';
  }
  HC.setPageArt = (src, w) => { pageArt = src ? { src, w } : null; applyPageArt(); };
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  // full screen + landscape lock (Android / desktop; iPhone has no Fullscreen API: "add to home screen" gives the same)
  HC.canFullscreen = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  HC.isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  HC.setFullscreen = (on) => {
    try {
      if (on && !HC.isFullscreen()) {
        const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
        const pr = req && req.call(el, { navigationUI: 'hide' });
        const lock = () => { try { const p2 = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); p2 && p2.catch && p2.catch(() => {}); } catch (e) { /* not supported */ } };
        if (pr && pr.then) pr.then(lock, () => {}); else lock();
      } else if (!on && HC.isFullscreen()) { const ex = document.exitFullscreen || document.webkitExitFullscreen; ex && ex.call(document); }
    } catch (e) { /* not supported */ }
  };
  document.addEventListener('fullscreenchange', () => setTimeout(resize, 60));
  // the Fullscreen API needs a real gesture; a tap only becomes one on release, so pending requests run on pointerup
  HC.wantFullscreen = false;
  window.addEventListener('pointerup', () => { if (HC.wantFullscreen) { HC.wantFullscreen = false; HC.setFullscreen(true); } });

  // offscreen helper
  HC.makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return c; };

  // ---------- input ----------
  const Input = HC.Input = {
    x: -999, y: -999, down: false, pressed: false, released: false, moved: false,
    keys: new Set(), keysPressed: new Set(), lastDevice: 'mouse', anyPressed: false,
    keyPressed(...codes) { return codes.some(c => this.keysPressed.has(c)); },
    keyDown(...codes) { return codes.some(c => this.keys.has(c)); },
    consume() { this.pressed = false; this.keysPressed.clear(); this.anyPressed = false; },
  };
  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    Input.x = Math.floor((e.clientX - r.left) / r.width * W);
    Input.y = Math.floor((e.clientY - r.top) / r.height * H);
  }
  function gesture() { if (HC.Audio && HC.Audio.init) HC.Audio.init(); }
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); toGame(e); Input.down = true; Input.pressed = true; Input.anyPressed = true; Input.lastDevice = e.pointerType === 'touch' ? 'touch' : 'mouse'; gesture(); try { canvas.setPointerCapture(e.pointerId); } catch (_) {} });
  canvas.addEventListener('pointermove', e => { toGame(e); Input.moved = true; if (e.pointerType !== 'touch') Input.lastDevice = 'mouse'; });
  canvas.addEventListener('pointerup', e => { gesture(); toGame(e); Input.down = false; Input.released = true; if (e.pointerType === 'touch') { setTimeout(() => { if (!Input.down) { Input.x = -999; Input.y = -999; } }, 50); } });
  canvas.addEventListener('pointercancel', () => { Input.down = false; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'Tab'].includes(e.code)) e.preventDefault();
    if (!e.repeat) { Input.keysPressed.add(e.code); Input.anyPressed = true; }
    else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) Input.keysPressed.add(e.code);
    Input.keys.add(e.code); Input.lastDevice = 'key'; gesture();
  });
  window.addEventListener('keyup', e => Input.keys.delete(e.code));
  window.addEventListener('blur', () => { Input.keys.clear(); Input.down = false; });

  // ---------- coroutine task runner (per scene) ----------
  class Tween {
    constructor(obj, props, dur, ease, delay) {
      this.obj = obj; this.dur = Math.max(0.0001, dur); this.ease = ease || HC.Ease.outQuad; this.t = -(delay || 0); this.done = false;
      this.from = {}; this.to = props; this.started = false;
    }
    update(dt) {
      if (this.done) return;
      this.t += dt;
      if (this.t < 0) return;
      if (!this.started) { this.started = true; for (const k in this.to) this.from[k] = this.obj[k]; }
      const p = Math.min(1, this.t / this.dur), e = this.ease(p);
      for (const k in this.to) this.obj[k] = this.from[k] + (this.to[k] - this.from[k]) * e;
      if (p >= 1) this.done = true;
    }
  }
  class Tasks {
    constructor() { this.list = []; this.tweens = []; }
    tween(obj, props, dur, ease, delay) { const tw = new Tween(obj, props, dur, ease, delay); this.tweens.push(tw); return tw; }
    run(genOrFn) {
      const gen = typeof genOrFn === 'function' ? genOrFn() : genOrFn;
      const h = { gen, wait: 0, waitOn: null, done: false, cancel() { this.done = true; } };
      this.list.push(h); this._step(h, 0); return h;
    }
    _step(h, dt) {
      if (h.done) return;
      if (h.wait > 0) { h.wait -= dt; if (h.wait > 0) return; }
      if (h.waitOn) {
        const w = h.waitOn;
        const ok = Array.isArray(w) ? w.every(x => !x || x.done) : w.done;
        if (!ok) return; h.waitOn = null;
      }
      let guard = 0;
      while (!h.done && guard++ < 100) {
        const r = h.gen.next();
        if (r.done) { h.done = true; return; }
        const v = r.value;
        if (v === undefined || v === null) return; // one frame
        if (typeof v === 'number') { h.wait = v; if (v > 0) return; continue; }
        if (Array.isArray(v) || typeof v === 'object') {
          h.waitOn = v;
          const ok = Array.isArray(v) ? v.every(x => !x || x.done) : v.done;
          if (!ok) return; h.waitOn = null; continue;
        }
      }
    }
    update(dt) {
      for (const tw of this.tweens) tw.update(dt);
      this.tweens = this.tweens.filter(t => !t.done);
      for (const h of this.list.slice()) this._step(h, dt);
      this.list = this.list.filter(h => !h.done);
    }
    clear() { for (const h of this.list) h.done = true; this.list = []; this.tweens = []; }
  }
  HC.Tasks = Tasks; HC.Tween = Tween;
  HC.waitUntil = (fn) => ({ get done() { return !!fn(); } });

  // ---------- time / camera ----------
  HC.Time = { t: 0, scale: 1, hitstop: 0, slowmo: 0, slowmoScale: 1 };
  HC.hitstop = (s) => { HC.Time.hitstop = Math.max(HC.Time.hitstop, s); };
  HC.slowmo = (s, scale) => { HC.Time.slowmo = s; HC.Time.slowmoScale = scale; };
  const Cam = HC.Cam = {
    trauma: 0, x: 0, y: 0, zoom: 1, zoomTarget: 1, ox: 0, oy: 0, kickX: 0, kickY: 0, flash: 0, flashColor: '#fff',
    shake(amount) { this.trauma = Math.min(1.2, this.trauma + amount); },
    kick(dx, dy) { this.kickX += dx; this.kickY += dy; },
    punch(z) { this.zoom = Math.max(this.zoom, z); },
    doFlash(a, color) { this.flash = Math.max(this.flash, a); this.flashColor = color || '#fff'; },
    update(rdt) {
      this.trauma = Math.max(0, this.trauma - rdt * 1.6);
      const s = this.trauma * this.trauma * 9 * (HC.Save && HC.Save.data.settings.shake === false ? 0 : 1);
      const tt = HC.Time.t * 60;
      this.ox = Math.round((Math.sin(tt * 1.7) * 0.6 + (Math.random() - .5)) * s + this.kickX);
      this.oy = Math.round((Math.cos(tt * 2.3) * 0.6 + (Math.random() - .5)) * s + this.kickY);
      this.kickX *= Math.pow(0.0005, rdt); this.kickY *= Math.pow(0.0005, rdt);
      this.zoom += (1 - this.zoom) * Math.min(1, rdt * 7);
      this.flash = Math.max(0, this.flash - rdt * 5);
    },
    reset() { this.trauma = 0; this.kickX = this.kickY = 0; this.zoom = 1; this.flash = 0; },
  };

  // ---------- scenes & transitions ----------
  HC.scenes = {};
  let current = null, pending = null;
  const trans = { phase: 0, t: 0, dur: 0.28 }; // phase 0 none, 1 closing, 2 opening
  HC.go = function (name, params, instant) {
    if (trans.phase === 1) return;
    pending = { name, params };
    if (!current || instant) { doSwitch(); return; }
    trans.phase = 1; trans.t = 0;
  };
  function doSwitch() {
    if (current && current.exit) current.exit();
    current = HC.scenes[pending.name];
    current.tasks = new Tasks();
    HC.Cam.reset(); HC.Time.hitstop = 0; HC.Time.slowmo = 0;
    if (HC.VFX) HC.VFX.clear();
    if (HC.PFX) HC.PFX.clear();
    current.enter && current.enter(pending.params || {});
    HC.currentName = pending.name;
    pending = null;
    Input.consume();
  }
  function drawTransition(c) {
    if (trans.phase === 0) return;
    const p = trans.phase === 1 ? trans.t / trans.dur : 1 - trans.t / trans.dur;
    const size = 24;
    c.fillStyle = '#120d1c';
    for (let y = 0; y < H + size; y += size) for (let x = 0; x < W + size; x += size) {
      const d = ((x / W) * 0.6 + (y / H) * 0.4);
      const k = HC.U.clamp(p * 1.6 - d * 0.6, 0, 1);
      const r = k * size * 0.75;
      if (r <= 0) continue;
      c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fill();
    }
  }

  // ---------- main loop ----------
  let last = performance.now(), fpsAcc = 0;
  function frame(now) { tick(now); requestAnimationFrame(frame); }
  function tick(now) {
    let rdt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = Math.max(last, now);
    HC.Time.t += rdt;
    // transitions
    if (trans.phase) {
      trans.t += rdt;
      if (trans.t >= trans.dur) {
        if (trans.phase === 1) { doSwitch(); trans.phase = 2; trans.t = 0; }
        else trans.phase = 0;
      }
    }
    // world time
    let wdt = rdt;
    if (HC.Time.hitstop > 0) { HC.Time.hitstop -= rdt; wdt = 0; }
    else if (HC.Time.slowmo > 0) { HC.Time.slowmo -= rdt; wdt = rdt * HC.Time.slowmoScale; }
    HC.Time.wdt = wdt; HC.Time.rdt = rdt;
    Cam.update(rdt);
    // portrait: block and pause the game until the phone is turned, except online (the rival's clock keeps going)
    const blocked = HC.portrait && current && HC.currentName !== 'boot' && !current.online;
    if (current) {
      if (trans.phase !== 1 && !blocked) {
        if (!current.paused) current.tasks.update(wdt);
        current.update && current.update(wdt, rdt);
      }
      ctx.save();
      current.draw && current.draw(ctx);
      ctx.restore();
    }
    if (Cam.flash > 0) { ctx.globalAlpha = Math.min(1, Cam.flash); ctx.fillStyle = Cam.flashColor; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    drawTransition(ctx);
    if (blocked && HC.Font) {
      // full blocking overlay; the scene (and its timer) is paused until landscape
      ctx.fillStyle = '#FFF6E0'; ctx.fillRect(0, 0, W, H);
      const a = (Math.sin(HC.Time.t * 2) + 1) / 2, cx = W / 2, cy = 110, pw = Math.round(26 + a * 22), ph = Math.round(48 - a * 22);
      ctx.fillStyle = '#401931'; ctx.fillRect(cx - pw / 2 - 2, cy - ph / 2 - 2, pw + 4, ph + 4);
      ctx.fillStyle = '#8ED8FF'; ctx.fillRect(cx - pw / 2, cy - ph / 2, pw, ph);
      HC.Font.draw(ctx, HC.t ? HC.t('tap_rotate') : 'GIRA TU DISPOSITIVO', W / 2, 160, { align: 'center', scale: 2, color: '#401931', maxWidth: 440 });
    }
    Input.pressed = false; Input.released = false; Input.moved = false; Input.keysPressed.clear(); Input.anyPressed = false;
  }
  // debug: advance the game synchronously (used by automated tests while the tab is in the background)
  HC._simulate = (seconds) => { const n = Math.round(seconds * 60); for (let i = 0; i < n; i++) tick(last + 1000 / 60); };

  HC.boot = function (first) {
    const host = document.getElementById('game');
    host.appendChild(canvas);
    resize();
    HC.go(first, {}, true);
    requestAnimationFrame(t => { last = t; frame(t); });
  };
})(window.HC);
// pause sound while the app is in the background (mobile)
document.addEventListener('visibilitychange', () => { if (window.HC.Audio && window.HC.Audio.setHidden) window.HC.Audio.setHidden(document.hidden); });

/* SHOOT FIRST! — sprite hands: the 132 pixel-art frames redrawn from the user's 4 concept sheets
 * (game/art/frames -> tools/build_hand_atlas.py -> js/sprites.js). Overrides HC.Hand with the same API used by
 * every scene, plus animation playback (HC.Hand.play). Customisation = palette recolour (skin tone / material,
 * wristband colour), tattoo projected on the back of the hand, watch overlay.
 * Anchors: a pose (setPose) is placed by its wristband, so the scenes' tweens drive the motion; an animation (play)
 * is placed by one anchor for the whole cell, so the motion drawn in the sheet plays as drawn. */
window.HC = window.HC || {};
(function (HC) {
  if (!HC.SPRITE_META || !HC.SPRITE_ATLAS) return;
  const U = HC.U, META = HC.SPRITE_META, ANIMS = HC.SPRITE_ANIMS || {}, ALIAS = HC.SPRITE_ALIAS || {};
  const FRAMES = Object.keys(META);                       // real frames (before aliases are added)
  for (const k in ALIAS) if (!META[k] && META[ALIAS[k]]) META[k] = META[ALIAS[k]];
  const IDLE_ANIM = 'fist_idle';                           // the "ready combat idle" loop (sheet 4)
  const BASE_SCALE = 1.35; // hand.scale that maps to 1 sprite px = 1 screen px

  // pose name -> frame name
  const POSE_FRAME = {
    idle: 'idle1', rock: 'rock', paper: 'paper', scissors: 'scissors', flat: 'entry', claw: 'claw', wrap: 'paper',
    rock_throw: 'rock_throw', paper_throw: 'paper_throw', scissors_throw: 'scissors_throw',
  };
  const frameOf = (name) => META[name] ? name : (POSE_FRAME[name] && META[POSE_FRAME[name]] ? POSE_FRAME[name] : 'idle1');

  // ---------- atlas load + pixel classification ----------
  const img = new Image();
  let base = null, cls = null, W = 0, Hh = 0, LS = [80, 240], LB = [40, 200];
  // cosmetic zones (tools/build_hand_atlas.py): 1 forearm, 2 next to the wristband, 3 nails, 4 ring; zd = px along the arm
  let zone = null, zd = null;
  if (HC.SPRITE_ZONES) {
    const zi = new Image();
    zi.onload = () => {
      const c = HC.makeCanvas(zi.width, zi.height), x = c.getContext('2d'); x.drawImage(zi, 0, 0);
      const d = x.getImageData(0, 0, zi.width, zi.height).data; zone = new Uint8Array(zi.width * zi.height); zd = new Uint8Array(zi.width * zi.height);
      for (let i = 0, p = 0; i < zone.length; i++, p += 4) { zone[i] = d[p]; zd[i] = d[p + 1]; }
      variants.clear();
    };
    zi.src = HC.SPRITE_ZONES;
  }
  // brand cosmetics (brand/brand-guide.md §5): ramps dark -> light
  const hx = (a) => a.map(U.hex);
  const COSM = {
    nail: {
      turquesa: hx(['#2F6E6C', '#50A0A2', '#6FBFB9', '#8FD3CC', '#BFEAE4', '#E8F8F5']), coral: hx(['#8E2F3B', '#BF4961', '#FE786E', '#FE9F81', '#FFC9B8', '#FFE6DF']),
      mantequilla: hx(['#9A6A1E', '#D98E32', '#FEC951', '#FED160', '#FFEEB1', '#FFF8DB']), lavanda: hx(['#6E4A86', '#AE74C2', '#D9AAD7', '#E6C2E2', '#F4EBF7', '#FBF4FC']),
    },
    holo: hx(['#FE786E', '#FEC951', '#A9E2D1', '#A9DDDF', '#B1C6E6', '#D9AAD7', '#E8A6D1']),
    ring: {
      plata: hx(['#38313F', '#8A8F99', '#B4BBC3', '#D7D8DD', '#EEF0F3', '#FFFCF4']), oro: hx(['#6A4410', '#B07A1A', '#E8B030', '#FEC951', '#FFEEB1', '#FFFCD2']),
      humor: hx(['#2C2A5A', '#4F68A8', '#6FBFB9', '#A9E2D1', '#D9AAD7', '#F4EBF7']), acrilico: hx(['#8E5262', '#E8A6D1', '#F2C4E2', '#F8DDEF', '#FCEFF8', '#FFFCF4']),
    },
    braid: hx(['#FE786E', '#A9E2D1', '#D9AAD7', '#FED892', '#6FBFB9']),
    beads: hx(['#E8A6D1', '#A9DDDF', '#FED892', '#A9E2D1']),
    scrunchie: hx(['#8E5262', '#D98AB8', '#E8A6D1', '#F2C4E2', '#F8DDEF', '#FCEFF8']),
    sleeve: {
      varsity: hx(['#8E2F3B', '#BF4961', '#E8525C', '#FE786E', '#FE9F81', '#FFC9B8']), sudadera: hx(['#6E4A86', '#AE74C2', '#C79AD8', '#D9AAD7', '#E6C2E2', '#F4EBF7']),
      arremangada: hx(['#2F4A78', '#4F68A8', '#7F9BD8', '#97AEE0', '#B1C6E6', '#DCE6F6']), traje: hx(['#2A2440', '#3B3560', '#4F4A7A', '#6A6496', '#8C87B2', '#B0ACCC']),
    },
    cuff: hx(['#9C8A6E', '#CCB698', '#E8DCCB', '#F5EAD4', '#FFF6E6', '#FFFCF4']),
  };
  // which nail ramp: brand polishes + the older styles kept for the rivals
  function nailRamp(n, y) {
    if (!n || n.style === 'natural') return null;
    if (n.style === 'holo') return 'holo';
    if (n.style === 'goth') return HC.RAMPS.n_negro || COSM.ring.plata;
    const col = n.style === 'gradient' && (y & 4) ? n.color2 : n.color;
    return COSM.nail[col] || HC.RAMPS['n_' + col] || null;
  }
  const variants = new Map();
  img.onload = () => {
    W = img.width; Hh = img.height;
    base = HC.makeCanvas(W, Hh); const bx = base.getContext('2d'); bx.drawImage(img, 0, 0);
    const d = bx.getImageData(0, 0, W, Hh).data;
    cls = new Uint8Array(W * Hh);
    const sl = [], bl = [];
    for (let i = 0, p = 0; i < W * Hh; i++, p += 4) {
      if (d[p + 3] < 128) continue;
      const r = d[p], g = d[p + 1], b = d[p + 2], l = r * 0.3 + g * 0.55 + b * 0.15;
      if (l < 72) cls[i] = 1;                                              // outline / deep shadow
      else if (r > 105 && g < 100 && r - g > 75 && r - b > 60) { cls[i] = 3; bl.push(l); } // wristband
      else { cls[i] = 2; sl.push(l); }                                      // skin & highlights
    }
    const pct = (a, q) => { a.sort((x, y) => x - y); return a[Math.floor(a.length * q)] || 0; };
    LS = [pct(sl, 0.03), pct(sl, 0.985)]; LB = [pct(bl, 0.03), pct(bl, 0.97)];
    HC.Hand._ready = true;
  };
  img.src = HC.SPRITE_ATLAS;

  function skinMatOf(cos) {
    switch (cos.base) {
      case 'laton': return 'brass'; case 'robot': return 'robot'; case 'mark99': return 'redarmor';
      case 'titan': return 'goldarmor'; case 'esqueleto': return 'bone';
    }
    return !cos.tone || cos.tone === 'natural' ? null : cos.tone;
  }
  function bandMatOf(cos) {
    if (cos.base === 'laton' || cos.base === 'robot') return 'iron';
    if (cos.base === 'mark99') return 'goldarmor';
    if (cos.base === 'titan') return 'n_morado';
    const W2 = { band_red: null, band_blue: 'band_blue', band_black: 'band_black', cloth: 'cloth_a', rubber: 'rubber_pink', rainbow: 'rubber_green', chain: 'chain',
      kasio: 'band_black', gcrash: 'band_black', rollexx: 'goldarmor', nautiluz: 'silver', audemar: 'iron', patekreal: 'leather', hilos: 'rubber_cyan', kasio_plata: 'silver', gcrash_oro: 'goldarmor', none: '_skin' };
    return W2[cos.wrist] !== undefined ? W2[cos.wrist] : null;
  }
  const METAL = { brass: 1, robot: 1, redarmor: 1, goldarmor: 1, iron: 1, bone: 1 };

  function variant(cos) {
    if (!base) return null;
    const sk = skinMatOf(cos), bd = bandMatOf(cos);
    const tat = cos.tattoo && cos.tattoo.some ? (cos.tattoo.some(v => v) ? Array.prototype.join.call(cos.tattoo, '') : '') : '';
    const sleeve = cos.sleeve === true ? 'traje' : (cos.sleeve && cos.sleeve !== 'none' ? cos.sleeve : null);
    const nails = cos.nails && cos.nails.style !== 'natural' ? cos.nails : null;
    const ring = cos.ring && cos.ring !== 'none' ? cos.ring : null, brace = cos.bracelet && cos.bracelet !== 'none' ? cos.bracelet : null;
    const cosmetic = zone && (sleeve || nails || ring || brace);
    const key = [sk, bd, cos.spray ? 1 : 0, tat, sleeve, nails ? JSON.stringify(nails) : '', ring, brace, zone ? 1 : 0].join('|');
    let v = variants.get(key);
    if (v) return v;
    if (variants.size > 24) variants.clear();
    if (!sk && !bd && !cos.spray && !tat && !cosmetic) { variants.set(key, base); return base; }
    v = HC.makeCanvas(W, Hh); const vx = v.getContext('2d'); vx.drawImage(base, 0, 0);
    const id = vx.getImageData(0, 0, W, Hh), d = id.data;
    const skR = sk ? HC.RAMPS[sk] : null, bdR = bd && bd !== '_skin' ? HC.RAMPS[bd] : null;
    const metal = sk && METAL[sk];
    const ramp = (R, l, L0, L1) => { const t = U.clamp((l - L0) / Math.max(1, L1 - L0), 0, 0.999); return R[1 + Math.floor(t * 5)]; };
    for (let i = 0, p = 0; i < W * Hh; i++, p += 4) {
      const c = cls[i]; if (!c) continue;
      const l = d[p] * 0.3 + d[p + 1] * 0.55 + d[p + 2] * 0.15;
      let col = null;
      if (c === 2 && skR) col = ramp(skR, l, LS[0], LS[1]);
      else if (c === 3) { if (bdR) col = ramp(bdR, l, LB[0], LB[1]); else if (bd === '_skin') col = ramp(skR || HC.RAMPS.medio, l * 1.15 + 20, LS[0], LS[1]); }
      else if (c === 1 && metal) { const R = skR; col = l < 40 ? R[0] : R[1]; }
      if (cosmetic && c === 2 && zone[i]) {
        const z = zone[i], x = i % W, y = (i / W) | 0, dist = zd[i];
        const lv = U.clamp((l - LS[0]) / Math.max(1, LS[1] - LS[0]), 0, 0.999);
        const pick = (R, k) => R[Math.max(0, Math.min(R.length - 1, k))];
        if (z === 3 && nails) {
          const r = nailRamp(nails, y);
          if (r === 'holo') col = COSM.holo[(x + y * 2) % COSM.holo.length];
          else if (r) col = pick(r, 1 + Math.round(lv * 2.4));             // saturated mid tones so 2-3 px nails still read
        } else if (z === 4 && ring) {
          const r = COSM.ring[ring]; if (r) col = ring === 'humor' ? pick(r, 1 + ((x + y) % 3)) : pick(r, 1 + Math.round(lv * 3));
        } else if (z === 2 && brace) {
          if (brace === 'trenza') col = COSM.braid[((x + y) >> 1) % COSM.braid.length];
          else if (brace === 'cuentas') { const b = COSM.beads[((x >> 1) + (y >> 1)) % 4]; col = (x + y) & 1 ? b : U.hex(U.mix(U.toHex(...b), '#FFFCF4', 0.45)); }
          else if (brace === 'scrunchie') col = pick(COSM.scrunchie, 1 + Math.floor(lv * 4) + ((x + y) % 3 === 0 ? 1 : 0));
        } else if ((z === 1 || z === 2) && sleeve) {
          const S = COSM.sleeve[sleeve];
          if (sleeve === 'arremangada') {
            if (dist >= 9 && dist < 14) col = pick(COSM.cuff, 1 + Math.floor(lv * 5) - (dist === 13 ? 1 : 0));      // rolled cuff
            else if (dist >= 14) col = pick(S, 1 + Math.floor(lv * 5));
          } else if (sleeve === 'varsity') {
            col = dist < 4 ? pick(COSM.cuff, 1 + Math.floor(lv * 5) - (y & 1)) : dist < 6 ? pick(S, 0 + Math.floor(lv * 2)) : pick(S, 1 + Math.floor(lv * 5));
          } else if (S) col = dist < 3 ? pick(S, Math.floor(lv * 4)) : pick(S, 1 + Math.floor(lv * 5));
        }
      }
      if (col) { d[p] = col[0]; d[p + 1] = col[1]; d[p + 2] = col[2]; }
    }
    // per-frame overlays: tattoo on the back of the hand, spray-paint speckles
    for (const name of FRAMES) {
      const m = META[name];
      if (tat && m.side && m.bx != null) {
        const tx0 = Math.round(m.ax + 9), ty0 = Math.round(m.ay - 15), tw = 20, th = 16;
        for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
          const px = m.x + tx0 + x, py = m.y + ty0 + y;
          if (px < m.x || py < m.y || px >= m.x + m.w || py >= m.y + m.h) continue;
          const i = py * W + px; if (cls[i] !== 2) continue;
          const ink = cos.tattoo[Math.floor(y * 16 / th) * 16 + Math.floor(x * 16 / tw)];
          if (!ink) continue;
          const p = i * 4, l = (d[p] * 0.3 + d[p + 1] * 0.55 + d[p + 2] * 0.15) / 255, ic = U.hex(HC.INKS[ink]), f = 0.55 + l * 0.55;
          d[p] = ic[0] * f; d[p + 1] = ic[1] * f; d[p + 2] = ic[2] * f;
        }
      }
      if (cos.spray) {
        const cols = ['#f05a9a', '#14c8e8', '#f0c820', '#46c860'].map(U.hex);
        for (let y = 0; y < m.h; y += 1) for (let x = 0; x < m.w; x += 1) {
          const i = (m.y + y) * W + m.x + x; if (cls[i] !== 2) continue;
          const h = ((x * 374761393 + y * 668265263) ^ 0x5bd1e995) >>> 0;
          if (h % 37 === 0) { const c = cols[h % 4], p = i * 4; d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; }
        }
      }
    }
    vx.putImageData(id, 0, 0);
    variants.set(key, v);
    return v;
  }

  // temp canvas for flash / tint compositing
  const tmp = HC.makeCanvas(256, 128), tx = tmp.getContext('2d');

  const GEMS = [[40, -12], [44, -5], [45, 2], [42, 9], [22, -6]];

  function drawWatch(ctx, W2) {
    const Wd = HC.WATCHES && HC.WATCHES[W2]; if (!Wd) return;
    const toHex = (r) => U.toHex(...r);
    const bez = HC.RAMPS[Wd.bezel], dial = HC.RAMPS[Wd.dial] || HC.RAMPS.black;
    const w = Math.round(Wd.fw * 2), h = Math.round(Wd.fh * 2);
    ctx.fillStyle = toHex(bez[0]); ctx.fillRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2);
    ctx.fillStyle = toHex(bez[4]); ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = toHex(dial[3]); ctx.fillRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2);
    ctx.fillStyle = Wd.hand === 'black' ? '#14141c' : '#ffffff';
    if (Wd.digital) { ctx.fillStyle = toHex(dial[1]); ctx.fillRect(-w / 2 + 2, -1, w - 4, 2); }
    else { const t = HC.Time.t; ctx.fillRect(0, -1, 1, 1); ctx.fillRect(Math.round(Math.cos(t) * 2), Math.round(Math.sin(t) * 2) - 1, 1, 1); ctx.fillRect(0, -h / 2 + 2, 1, h / 2 - 2); }
    if (Wd.glint && Math.sin(HC.Time.t * 2.2) > 0.85) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-w / 2 + 1, -h / 2 + 1, 1, 2); ctx.fillRect(-w / 2 + 2, -h / 2 + 1, 1, 1); }
  }

  const prev = HC.Hand || {};
  HC.Hand = Object.assign({}, prev, {
    SPRITES: true,
    frameOf,
    drawScale(st) { const s = st.scale / BASE_SCALE; const r = Math.round(s); return Math.abs(s - r) < 0.08 ? r : s; },
    create(cos, opts) {
      opts = opts || {};
      return {
        cos, x: opts.x || 0, y: opts.y || 0, rot: 0, scale: opts.scale || BASE_SCALE, flip: !!opts.flip,
        frame: 'idle1', anim: null, pose: { c: [1, 1, 1, 1], k: 0, sp: [0, 0, 0, 0], t1: 0, t2: 0 },
        fx: { flash: 0, veins: 0, tintA: 0, tint: null, tremble: 0 },
        breathe: true, t: Math.random() * 10, gems: 0, visible: true, ox: 0, oy: 0, orot: 0,
        _gemPos: GEMS.map(g => [g[0] / BASE_SCALE, g[1] / BASE_SCALE]),
      };
    },
    // a still pose; 'idle' plays the combat idle loop instead
    setPose(st, name) {
      if (name === 'idle' && ANIMS[IDLE_ANIM] && !st.stillIdle) { HC.Hand.play(st, IDLE_ANIM, { phase: true }); return; }
      st.anim = null; st.frame = frameOf(name);
    },
    /** play an animation from the sheets: opts { fps, loop, hold (keep last frame, default true), speed, phase } ->
     *  handle { done }. Use `yield HC.waitUntil(() => h.done)` in a task to wait for a one-shot. */
    play(st, name, opts) {
      const A = ANIMS[name]; if (!A) { st.frame = frameOf(name); return { done: true }; }
      opts = opts || {};
      const a = { name, A, t: opts.phase ? (st.t % 10) : 0, fps: (opts.fps || A.fps) * (opts.speed || 1), loop: opts.loop != null ? opts.loop : A.loop, hold: opts.hold !== false, done: false };
      st.anim = a; st.frame = A.frames[0];
      return a;
    },
    anims: ANIMS,
    animLength(name, fps) { const A = ANIMS[name]; return A ? A.frames.length / (fps || A.fps) : 0; },
    blendTo(tasks, st, name, dur, ease) {
      const drv = { k: 0 }, target = frameOf(name);
      const tw = tasks.tween(drv, { k: 1 }, dur || 0.1, ease || HC.Ease.linear);
      const upd = tw.update.bind(tw); let done = false;
      tw.update = (dt) => { upd(dt); if (!done && tw.started && drv.k >= 0.4) { st.frame = target; done = true; } };
      return tw;
    },
    update(st, dt) {
      st.t += dt;
      const a = st.anim; if (!a) return;
      a.t += dt;
      const n = a.A.frames.length; let i = Math.floor(a.t * a.fps);
      if (i >= n) { if (a.loop) i %= n; else { i = n - 1; if (!a.done) { a.done = true; if (!a.hold) { st.anim = null; } } } }
      st.frame = a.A.frames[i];
    },
    front(st, name) { const m = META[frameOf(name)]; return (m ? m.front : 40) * HC.Hand.drawScale(st); },
    draw(ctx, st, clip) {
      if (!st.visible) return;
      const m = META[st.frame] || META.idle1;
      const atlas = variant(st.cos); if (!atlas) return;
      const ds = HC.Hand.drawScale(st);
      const tr = st.fx.tremble || 0;
      const an = st.anim;   // animations carry their own breathing / motion
      const isIdle = !an && (st.frame === 'idle1' || st.frame.indexOf('idle') === 0);
      const AX = an ? an.A.ax - m.cx : m.ax, AY = an ? an.A.ay - m.cy : m.ay;
      const br = st.breathe && isIdle ? Math.round(Math.sin(st.t * 2.6) * 1.2) : 0;
      const x = Math.round(st.x + st.ox + (tr ? (Math.random() - 0.5) * 4 * tr : 0));
      const y = Math.round(st.y + st.oy + br + (tr ? (Math.random() - 0.5) * 4 * tr : 0));
      const rot = (st.rot || 0) + (st.orot || 0);
      st._sx = x; st._sy = y; st._srot = rot;
      let src = atlas, sx = m.x, sy = m.y;
      const flash = st.fx.flash || 0, tintA = st.fx.tintA || 0;
      if (flash > 0.01 || tintA > 0.01 || (st.fx.veins || 0) > 0.3) {
        if (tmp.width < m.w || tmp.height < m.h) { tmp.width = Math.max(tmp.width, m.w); tmp.height = Math.max(tmp.height, m.h); }
        tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, tmp.width, tmp.height);
        tx.drawImage(atlas, m.x, m.y, m.w, m.h, 0, 0, m.w, m.h);
        tx.globalCompositeOperation = 'source-atop';
        const vr = st.fx.veins || 0;
        if (vr > 0.3) { tx.globalAlpha = (vr - 0.3) * 0.35; tx.fillStyle = '#e43b44'; tx.fillRect(0, 0, m.w, m.h); }
        if (tintA > 0.01) { tx.globalAlpha = tintA; tx.fillStyle = st.fx.tint || '#401931'; tx.fillRect(0, 0, m.w, m.h); }
        if (flash > 0.01) { tx.globalAlpha = Math.min(1, flash); tx.fillStyle = '#FFFCD2'; tx.fillRect(0, 0, m.w, m.h); }
        tx.globalAlpha = 1; tx.globalCompositeOperation = 'source-over';
        src = tmp; sx = 0; sy = 0;
      }
      ctx.save();
      if (clip) { ctx.beginPath(); ctx.rect(clip[0], clip[1], clip[2] - clip[0], clip[3] - clip[1]); ctx.clip(); }
      ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(st.flip ? -ds : ds, ds);
      ctx.drawImage(src, sx, sy, m.w, m.h, -Math.round(AX), -Math.round(AY), m.w, m.h);
      // watch face on the band (only on frames that show the wristband)
      if (st.cos.wrist && HC.WATCHES && HC.WATCHES[st.cos.wrist] && !flash && m.bx != null) {
        ctx.save(); ctx.translate(Math.round(m.bx - AX), Math.round(m.by - AY)); drawWatch(ctx, st.cos.wrist); ctx.restore();
      }
      // titan gems
      if (st.cos.base === 'titan' && !flash) {
        GEMS.forEach((g, i) => {
          const on = i < (st.gems || 0), c = HC.GEM_COLORS[i];
          ctx.fillStyle = '#1a1030'; ctx.fillRect(g[0] - 2, g[1] - 2, 5, 5);
          ctx.fillStyle = on ? c : U.mix(c, '#401931', 0.65); ctx.fillRect(g[0] - 1, g[1] - 1, 3, 3);
          if (on) { ctx.fillStyle = '#ffffff'; ctx.fillRect(g[0] - 1, g[1] - 1, 1, 1); }
        });
      }
      ctx.restore();
    },
    pointOf(st, lx, ly) {
      const S0 = st.scale || 1, flip = st.flip ? -1 : 1, rot = st._srot != null ? st._srot : st.rot, cs = Math.cos(rot), sn = Math.sin(rot);
      const x = st._sx != null ? st._sx : st.x, y = st._sy != null ? st._sy : st.y;
      return [x + (lx * flip * cs - ly * sn) * S0, y + (lx * flip * sn + ly * cs) * S0];
    },
    // small card / portrait icon rendered at native res then smoothly fit into w×h
    icon(cos, pose, w, h, flip) {
      const out = HC.makeCanvas(w, h), oc = out.getContext('2d');
      const make = () => {
        const m = META[frameOf(pose)], atlas = variant(cos); if (!m || !atlas) return false;
        const pad = 2, cw = m.w + pad * 2, ch = m.h + pad * 2;
        const c = HC.makeCanvas(cw, ch), cx = c.getContext('2d');
        if (flip) { cx.translate(cw, 0); cx.scale(-1, 1); }
        cx.drawImage(atlas, m.x, m.y, m.w, m.h, pad, pad, m.w, m.h);
        const s = Math.min(w / cw, h / ch);
        oc.clearRect(0, 0, w, h);
        oc.imageSmoothingEnabled = s < 1; oc.imageSmoothingQuality = 'high';
        oc.drawImage(c, Math.round((w - cw * s) / 2), Math.round((h - ch * s) / 2), Math.round(cw * s), Math.round(ch * s));
        return true;
      };
      if (!make()) { const iv = setInterval(() => { if (make()) clearInterval(iv); }, 50); }
      return out;
    },
  });

  // ---------- 1x helpers (no scaling: Art Direction pixel rule) ----------
  function whenReady(fn) { if (fn()) return; const iv = setInterval(() => { if (fn()) clearInterval(iv); }, 50); }
  // portrait: crop of the fist from a frame, w x h, optional flip, pale bg
  // brand cosmetics, exported for the workshop swatches
  HC.Hand.COSM = COSM;
  // impact trails (brand-guide §5): stars, confetti, mint bolts. power 0..1 scales the burst
  HC.Hand.trail = function (id, x, y, power, dir) {
    const V = HC.VFX; if (!V || !id || id === 'none') return;
    const k = power == null ? 1 : power, d = dir || 0;
    if (id === 'estrellas') {
      V.spark(x, y, Math.round(10 * k), { colors: ['#FEC951', '#FFEEB1', '#FFFCD2', '#FED160'], min: 60, max: 200, g: 60, life: 0.9 });
      for (let i = 0; i < Math.round(3 + 3 * k); i++) V.motes(x - 14 + U.rand(-10, 10), y - 10 + U.rand(-10, 10), 28, 20, 1, U.pick(['#FEC951', '#FFFCD2']));
      V.flare(x, y, { r: 14 + 10 * k, spikes: 4, color: '#FEC951', core: '#FFFCD2', dur: 0.3 });
    } else if (id === 'confeti') {
      V.confetti(x, y, Math.round(18 * k), { dir: d ? (d > 0 ? 0 : Math.PI) : -Math.PI / 2, spread: 1.4, speed: 240 });
    } else if (id === 'rayos') {
      for (let i = 0; i < Math.round(2 + 2 * k); i++) { const a = U.rand(0, Math.PI * 2), r = U.rand(22, 40); V.lightning(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, { color: '#FFFCF4', glow: '#A9E2D1', jag: 6, dur: 0.22 }); }
      V.spark(x, y, Math.round(8 * k), { colors: ['#A9E2D1', '#6FBFB9', '#FFFCF4'], min: 80, max: 220, g: 0 });
    }
  };

  HC.Hand.portrait = function (cos, w, h, flip, frame) {
    const out = HC.makeCanvas(w, h), oc = out.getContext('2d');
    whenReady(() => {
      const fr = frame || 'rock_idle_01', m = META[fr], atlas = variant(cos); if (!m || !atlas) return false;
      oc.clearRect(0, 0, w, h);
      if (flip) { oc.save(); oc.translate(w, 0); oc.scale(-1, 1); }
      // fist centre: front-facing frames -> upper middle of the crop; side frames -> ahead of the wristband
      const cx = m.side ? m.ax + 34 : m.w / 2, cy = m.side ? m.ay - 4 : Math.min(m.h * 0.42, (m.by != null ? m.by : m.h) - 20);
      oc.drawImage(atlas, m.x, m.y, m.w, m.h, Math.round(w / 2 - cx), Math.round(h / 2 - cy), m.w, m.h);
      if (flip) oc.restore();
      return true;
    });
    return out;
  };
  // animated card art: every frame of an animation at 1x, placed by the animation anchor so the loop holds still
  // (cards use the front-facing '<move>_idle' loops of sheet 2). Returns [canvas, ...] (+ .fps)
  HC.Hand.animFrames = function (cos, anim, w, h, o) {
    o = o || {};
    const A = ANIMS[anim]; if (!A) return [HC.Hand.cardArt(cos, anim, w, h)];
    const outs = A.frames.map(() => HC.makeCanvas(w, h));
    outs.fps = A.fps;
    whenReady(() => {
      const atlas = variant(cos); if (!atlas) return false;
      // fit the union of the loop into w x h, bottom-aligned (forearm clipped by the card edge)
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      A.frames.forEach(f => { const m = META[f]; x0 = Math.min(x0, m.cx); y0 = Math.min(y0, m.cy); x1 = Math.max(x1, m.cx + m.w); y1 = Math.max(y1, m.cy + m.h); });
      const ox = Math.round((w - (x1 - x0)) / 2 - x0 + (o.dx || 0)), oy = Math.round(h - (y1 - y0) - y0 + (o.dy || 0));
      A.frames.forEach((f, i) => { const m = META[f], c = outs[i].getContext('2d'); c.clearRect(0, 0, w, h); c.drawImage(atlas, m.x, m.y, m.w, m.h, ox + m.cx, oy + m.cy, m.w, m.h); });
      return true;
    });
    return outs;
  };
  // card art: the hand frame at 1x, front aligned to the right edge (forearm clipped)
  HC.Hand.cardArt = function (cos, move, w, h) {
    const out = HC.makeCanvas(w, h), oc = out.getContext('2d');
    whenReady(() => {
      const m = META[frameOf(move)], atlas = variant(cos); if (!m || !atlas) return false;
      oc.clearRect(0, 0, w, h);
      const ax = w - m.front - 1, ay = Math.round(h / 2 + 2 - (m.h / 2 - m.ay) * 0.4);
      oc.drawImage(atlas, m.x, m.y, m.w, m.h, Math.round(ax - m.ax), Math.round(ay - m.ay), m.w, m.h);
      return true;
    });
    return out;
  };
})(window.HC);

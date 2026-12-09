/* =============================================================================
 * SHOOT FIRST! - audio.js   (HC.Audio)
 * All sound is synthesized at runtime with WebAudio (no asset files needed,
 * works from file://). Style: 16-bit chiptune funk / arcade synthwave.
 *
 * API
 *   HC.Audio.init()               Create/resume the AudioContext. Call on EVERY user
 *                                 gesture (idempotent & cheap). Before init, all other
 *                                 calls silently no-op (playMusic remembers the request).
 *   HC.Audio.setMusicVolume(v)    0..1 (default 0.5)
 *   HC.Audio.setSfxVolume(v)      0..1 (default 0.8)
 *   HC.Audio.sfx(name, opts)      Fire-and-forget. Unknown names ignored.
 *                                 opts: {step} for count/gem, {pitch} for whoosh/type,
 *                                 {vol} optional per-call multiplier (0..2).
 *   HC.Audio.playMusic(name)      'menu' | 'battle' | 'boss' | 'tower'. Same track = no-op.
 *                                 ~0.6 s crossfade from the previous track.
 *   HC.Audio.stopMusic(fadeSec)   default 0.5
 *   HC.Audio.duck(amount, sec)    Lower music by amount (0..1) for sec, then restore.
 *   HC.Audio.musicFiles           {menu,battle,boss,tower}: set a URL string to loop an
 *                                 <audio> file for that track instead of the synth.
 *
 * Optional: if HC.SAMPLES (samples.js, CC0 Sonic Pi samples as data URIs) is loaded,
 *   they are decoded on init and layered onto some sfx + used as ambient music beds.
 *
 * Graph: [sfx voices] -> sfxGain --\
 *        [song gains] -> musicGain -> duckGain --> DynamicsCompressor -> master -> out
 * ========================================================================== */
(function () {
  'use strict';

  var W = (typeof window !== 'undefined') ? window : this;
  var HC = W.HC = W.HC || {};

  // ---------------------------------------------------------------- state ---
  var ctx = null, master = null, comp = null, musicGain = null, duckGain = null, sfxGain = null;
  var OUT = null;                    // current sfx destination (sfxGain or a per-call gain)
  var noiseBuf = null, waves = {}, curves = {};
  var musicVol = 0.5, sfxVol = 0.8;
  var MUSIC_SCALE = 0.7, SFX_SCALE = 1.0;
  var tracks = [], cur = null, curName = null, pendingMusic = null;
  var schedTimer = null, htmlTimer = null, duckInfo = null, lastSfx = {};
  var SONGS_C = {};

  // -------------------------------------------------------------- helpers ---
  function clamp(v, a, b) { v = +v; if (v !== v) v = a; return v < a ? a : (v > b ? b : v); }
  function ext(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var NI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function nm(n) {                      // 'C#5' / 'Bb4' / 60 -> midi
    if (typeof n === 'number') return n;
    var m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
    if (!m) return null;
    return NI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) + 1) * 12;
  }
  function mf(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function nf(n) { return mf(nm(n)); }
  function cleanup(nodes) { for (var i = 0; i < nodes.length; i++) { try { nodes[i].disconnect(); } catch (e) {} } }

  function makePulse(d) {
    var n = 64, re = new Float32Array(n), im = new Float32Array(n);
    for (var i = 1; i < n; i++) re[i] = 2 * Math.sin(Math.PI * i * d) / (Math.PI * i);
    return ctx.createPeriodicWave(re, im);
  }
  function setWave(o, type) {
    if (type === 'p125' || type === 'p25') {
      if (waves[type]) { o.setPeriodicWave(waves[type]); return; }
      type = 'square';
    }
    if (type === 'tri') type = 'triangle';
    o.type = type || 'square';
  }
  function curve(k) {
    if (curves[k]) return curves[k];
    var n = 2048, c = new Float32Array(n), th = Math.tanh(k);
    for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * k) / th; }
    curves[k] = c; return c;
  }
  // gain envelope: linear attack, optional hold, exponential decay to silence at t+dur
  function env(param, t, a, dur, vol, hold) {
    param.setValueAtTime(0.0001, t);
    param.linearRampToValueAtTime(Math.max(0.0002, vol), t + a);
    if (hold) param.setValueAtTime(Math.max(0.0002, vol), t + a + hold);
    param.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  // shared processing chain: [waveshaper] -> [filter] -> [amplitude-mod]
  function chain(src, p, nodes, t, dur) {
    var last = src, i;
    if (p.dist) {
      var ws = ctx.createWaveShaper(); ws.curve = curve(p.dist);
      last.connect(ws); last = ws; nodes.push(ws);
    }
    if (p.ft) {
      var f = ctx.createBiquadFilter(); f.type = p.ft;
      f.frequency.setValueAtTime(p.ff || 1000, t);
      if (p.ffPts) {
        for (i = 0; i < p.ffPts.length; i++)
          f.frequency.exponentialRampToValueAtTime(Math.max(10, p.ffPts[i][1]), t + p.ffPts[i][0]);
      } else if (p.ff2) {
        f.frequency.exponentialRampToValueAtTime(Math.max(10, p.ff2), t + (p.fsweep || dur));
      }
      f.Q.value = (p.Q == null) ? 1 : p.Q;
      last.connect(f); last = f; nodes.push(f);
    }
    if (p.am) {                      // tremolo / growl: gain = (1-depth) + depth*lfo
      var ag = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      ag.gain.value = 1 - p.am[1] * 0.5;
      l.frequency.value = p.am[0]; lg.gain.value = p.am[1] * 0.5;
      l.connect(lg); lg.connect(ag.gain);
      l.start(t); l.stop(t + dur + 0.06);
      last.connect(ag); last = ag; nodes.push(ag, l, lg);
    }
    return last;
  }
  // oscillator voice
  function tone(p) {
    var t = p.t, a = (p.a == null) ? 0.002 : p.a, hold = p.hold || 0, dur = p.dur || 0.1, i;
    if (dur < a + hold + 0.01) dur = a + hold + 0.01;
    var o = ctx.createOscillator(), nodes = [o];
    setWave(o, p.type);
    o.frequency.setValueAtTime(Math.max(1, p.f), t);
    if (p.fPts) {
      for (i = 0; i < p.fPts.length; i++)
        o.frequency.exponentialRampToValueAtTime(Math.max(1, p.fPts[i][1]), t + p.fPts[i][0]);
    } else if (p.f2) {
      o.frequency.exponentialRampToValueAtTime(Math.max(1, p.f2), t + (p.sweep || dur));
    }
    if (p.detune) o.detune.setValueAtTime(p.detune, t);
    if (p.vib) {
      var l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = p.vib[0]; lg.gain.value = p.vib[1];
      l.connect(lg); lg.connect(o.frequency);
      l.start(t); l.stop(t + dur + 0.06); nodes.push(l, lg);
    }
    var last = chain(o, p, nodes, t, dur);
    var g = ctx.createGain(); nodes.push(g);
    env(g.gain, t, a, dur, (p.vol == null) ? 0.2 : p.vol, hold);
    last.connect(g); g.connect(p.dest || OUT);
    o.start(t); o.stop(t + dur + 0.05);
    o.onended = function () { cleanup(nodes); };
    return o;
  }
  // noise voice (cached white-noise buffer)
  function nz(p) {
    var t = p.t, a = (p.a == null) ? 0.002 : p.a, hold = p.hold || 0, dur = p.dur || 0.1;
    if (dur < a + hold + 0.01) dur = a + hold + 0.01;
    var s = ctx.createBufferSource(), nodes = [s];
    s.buffer = noiseBuf; s.loop = true;
    if (p.rate) s.playbackRate.value = p.rate;
    var last = chain(s, p, nodes, t, dur);
    var g = ctx.createGain(); nodes.push(g);
    env(g.gain, t, a, dur, (p.vol == null) ? 0.2 : p.vol, hold);
    last.connect(g); g.connect(p.dest || OUT);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
    s.onended = function () { cleanup(nodes); };
    return s;
  }
  // [[note, steps], ...] sequence
  function mel(list, t, sd, p) {
    var tt = t;
    for (var i = 0; i < list.length; i++) {
      var n = list[i], d = n[1] * sd;
      if (n[0] != null) {
        var f = nf(n[0]);
        tone(ext(p, { t: tt, f: f, dur: d * (p.legato || 0.95), hold: d * (p.holdK || 0.45),
          vib: (p.vibLong && n[1] >= 3) ? [5.5, f * 0.012] : null }));
      }
      tt += d;
    }
    return tt;
  }

  // ------------------------------------------------- sfx building blocks ---
  // HEAVY impact: pitched-down sine + triangle thump, filtered noise, clipped transient
  function impact(t, k, low, v) {
    k = k || 1; low = low || 1; v = (v == null) ? 1 : v;
    tone({ t: t, type: 'sine', f: 165 * low, f2: 36 * low, sweep: 0.3, dur: 0.55 * k, a: 0.001, vol: 0.95 * v });
    tone({ t: t, type: 'triangle', f: 98 * low, f2: 30, sweep: 0.35, dur: 0.42 * k, a: 0.001, vol: 0.5 * v });
    nz({ t: t, dur: 0.32 * k, a: 0.001, vol: 0.5 * v, ft: 'lowpass', ff: 3400, ff2: 160, Q: 0.7 });
    tone({ t: t, type: 'square', f: 230 * low, f2: 60, sweep: 0.05, dur: 0.06, a: 0.0005, vol: 0.32 * v, dist: 14, ft: 'lowpass', ff: 5200 });
    nz({ t: t, dur: 0.045, a: 0.0005, vol: 0.32 * v, dist: 9, ft: 'bandpass', ff: 2300, Q: 0.6 });
  }
  function crackle(t, span, count, vol, ff) {
    for (var i = 0; i < count; i++) {
      var dt = Math.random() * span;
      nz({ t: t + dt, dur: rnd(0.01, 0.03), a: 0.0005, vol: vol * (1 - dt / span * 0.75),
        ft: 'highpass', ff: ff || 3500, Q: 0.7, dist: 3 });
    }
  }
  function sparkle(t, span, count, vol) {
    for (var i = 0; i < count; i++) {
      var tt = t + Math.random() * span, f = rnd(2600, 6200);
      tone({ t: tt, type: 'sine', f: f, dur: 0.1, a: 0.001, vol: vol });
      tone({ t: tt, type: 'p125', f: f * 0.5, dur: 0.05, a: 0.001, vol: vol * 0.35 });
    }
  }
  function zapAt(t, d, vol) {
    var o = tone({ t: t, type: 'sawtooth', f: 900, dur: d, a: 0.002, hold: d * 0.6, vol: vol,
      ft: 'bandpass', ff: 2600, Q: 0.8, am: [47, 0.9] });
    for (var k = 1; k < Math.floor(d / 0.014); k++) o.frequency.setValueAtTime(rnd(180, 2600), t + k * 0.014);
    nz({ t: t, dur: d, a: 0.002, hold: d * 0.5, vol: vol * 1.1, ft: 'highpass', ff: 3200, am: [63, 1] });
    crackle(t, d, 6, vol * 1.4, 5000);
  }
  function whistle(t, d, v) {
    tone({ t: t, type: 'sine', f: 2900, dur: d, a: 0.01, hold: d - 0.045, vol: v, vib: [29, 170] });
    nz({ t: t, dur: d, a: 0.01, hold: d - 0.045, vol: v * 0.3, ft: 'bandpass', ff: 2900, Q: 6 });
  }
  function bell(t, f, v, d) {
    tone({ t: t, type: 'sine', f: f, dur: d, a: 0.001, vol: v });
    tone({ t: t, type: 'sine', f: f * 2.76, dur: d * 0.5, a: 0.001, vol: v * 0.32 });
    tone({ t: t, type: 'sine', f: f * 5.4, dur: d * 0.22, a: 0.001, vol: v * 0.12 });
    tone({ t: t, type: 'triangle', f: f * 0.5, dur: d * 0.6, a: 0.002, vol: v * 0.25 });
  }

  // ---------------------------------------------------------------- SFX ---
  var SFX = {
    ui_hover: function (t) {
      tone({ t: t, type: 'triangle', f: 1600, f2: 1750, dur: 0.035, a: 0.002, vol: 0.09 });
      tone({ t: t, type: 'p125', f: 3200, dur: 0.018, a: 0.001, vol: 0.02 });
    },
    ui_click: function (t) {
      tone({ t: t, type: 'p25', f: 880, dur: 0.045, a: 0.001, hold: 0.02, vol: 0.14 });
      tone({ t: t + 0.04, type: 'p25', f: 1320, dur: 0.08, a: 0.001, hold: 0.02, vol: 0.14 });
      tone({ t: t, type: 'sine', f: 220, f2: 110, dur: 0.05, a: 0.001, vol: 0.18 });
    },
    ui_back: function (t) {
      tone({ t: t, type: 'p25', f: 700, dur: 0.045, a: 0.001, hold: 0.02, vol: 0.13 });
      tone({ t: t + 0.045, type: 'p25', f: 466, dur: 0.09, a: 0.001, hold: 0.02, vol: 0.13 });
    },
    ui_denied: function (t) {
      for (var i = 0; i < 2; i++) {
        var tt = t + i * 0.11;
        tone({ t: tt, type: 'sawtooth', f: 110, dur: 0.085, a: 0.002, hold: 0.06, vol: 0.14, ft: 'lowpass', ff: 1400 });
        tone({ t: tt, type: 'square', f: 117, dur: 0.085, a: 0.002, hold: 0.06, vol: 0.1, ft: 'lowpass', ff: 1400 });
      }
    },
    card_select: function (t) {
      tone({ t: t, type: 'sine', f: 250, f2: 68, sweep: 0.1, dur: 0.17, a: 0.001, vol: 0.62 });
      nz({ t: t, dur: 0.05, a: 0.0005, vol: 0.3, ft: 'bandpass', ff: 1600, Q: 1, dist: 2 });
      tone({ t: t, type: 'square', f: 140, f2: 70, sweep: 0.03, dur: 0.035, a: 0.0005, vol: 0.15, dist: 8, ft: 'lowpass', ff: 3000 });
      tone({ t: t + 0.01, type: 'p25', f: nf('E5'), dur: 0.05, a: 0.001, vol: 0.08 });
      tone({ t: t + 0.055, type: 'p25', f: nf('B5'), dur: 0.1, a: 0.001, vol: 0.08 });
    },
    card_flip: function (t) {
      nz({ t: t, dur: 0.07, a: 0.012, vol: 0.28, ft: 'bandpass', ff: 1800, ff2: 6500, Q: 1.6 });
      nz({ t: t + 0.05, dur: 0.06, a: 0.005, vol: 0.13, ft: 'bandpass', ff: 5200, ff2: 2200, Q: 1.6 });
    },
    tick: function (t) {
      tone({ t: t, type: 'triangle', f: 1500, f2: 1100, sweep: 0.02, dur: 0.035, a: 0.0005, vol: 0.17 });
      nz({ t: t, dur: 0.012, a: 0.0003, vol: 0.18, ft: 'highpass', ff: 3500 });
    },
    tick_urgent: function (t) {
      tone({ t: t, type: 'square', f: 2100, f2: 1800, sweep: 0.03, dur: 0.045, a: 0.0005, vol: 0.09 });
      tone({ t: t, type: 'sine', f: 2800, dur: 0.07, a: 0.0005, vol: 0.09 });
      nz({ t: t, dur: 0.015, a: 0.0003, vol: 0.24, ft: 'highpass', ff: 5000 });
      tone({ t: t, type: 'sine', f: 210, f2: 90, sweep: 0.04, dur: 0.08, a: 0.0005, vol: 0.28 });
    },
    count: function (t, o) {          // taiko hits "1.. 2.. 3.."
      var st = clamp(o.step | 0, 0, 2), r = [1, 1.19, 1.42][st];
      tone({ t: t, type: 'sine', f: 150 * r, f2: 52 * r, sweep: 0.22, dur: 0.45, a: 0.001, vol: 0.95 });
      tone({ t: t, type: 'triangle', f: 310 * r, f2: 170 * r, sweep: 0.08, dur: 0.13, a: 0.001, vol: 0.3 });
      nz({ t: t, dur: 0.15, a: 0.001, vol: 0.42, ft: 'lowpass', ff: 1500 * r, ff2: 280, Q: 1 });
      nz({ t: t, dur: 0.025, a: 0.0005, vol: 0.16, ft: 'highpass', ff: 3000, dist: 3 });
      tone({ t: t + 0.005, type: 'p25', f: nf(['C5', 'E5', 'G5'][st]), dur: 0.2, a: 0.002, hold: 0.06, vol: 0.08 });
    },
    go: function (t) {                // "YA!"
      impact(t, 1.3, 0.9);
      tone({ t: t, type: 'sine', f: 92, f2: 30, sweep: 0.5, dur: 0.85, a: 0.001, vol: 0.75 });
      var ch = ['C5', 'G5', 'C6', 'E6'];
      for (var i = 0; i < ch.length; i++)
        tone({ t: t, type: (i % 2) ? 'p25' : 'sawtooth', f: nf(ch[i]), dur: 0.5, a: 0.003, hold: 0.1, vol: 0.085,
          ft: 'lowpass', ff: 7500, ff2: 1200, Q: 2, detune: (i - 1.5) * 7 });
      tone({ t: t, type: 'square', f: nf('C6'), f2: nf('C7'), sweep: 0.07, dur: 0.12, a: 0.001, vol: 0.06 });
      nz({ t: t, dur: 1.0, a: 0.002, vol: 0.2, ft: 'highpass', ff: 4200, Q: 0.5 });
      crackle(t + 0.05, 0.4, 6, 0.08, 6000);
    },
    whoosh: function (t, o) {
      var p = clamp(o.pitch || 1, 0.3, 3), d = 0.26 / Math.sqrt(p);
      nz({ t: t, dur: d, a: d * 0.45, vol: 0.42, ft: 'bandpass', ff: 450 * p, ffPts: [[d * 0.5, 2600 * p], [d, 700 * p]], Q: 2.2 });
      nz({ t: t, dur: d * 0.8, a: d * 0.4, vol: 0.1, ft: 'highpass', ff: 3200 * p, Q: 0.7 });
    },
    slam: function (t) {
      impact(t, 1.3, 0.72);
      tone({ t: t, type: 'sine', f: 72, f2: 27, sweep: 0.6, dur: 0.85, a: 0.002, vol: 0.7 });
      nz({ t: t + 0.005, dur: 0.24, a: 0.001, vol: 0.45, dist: 6, ft: 'bandpass', ff: 1100, ff2: 450, Q: 0.8 });
      for (var i = 0; i < 8; i++)
        nz({ t: t + 0.04 + Math.random() * 0.32, dur: rnd(0.015, 0.045), a: 0.0005, vol: 0.13 * (1 - i / 10),
          ft: 'bandpass', ff: rnd(1300, 4200), Q: 2, dist: 2 });
    },
    crack: function (t) {
      var offs = [0, 0.075, 0.13, 0.22];
      for (var i = 0; i < offs.length; i++) {
        var tt = t + offs[i] + Math.random() * 0.012;
        nz({ t: tt, dur: 0.018, a: 0.0003, vol: 0.5 - i * 0.06, dist: 10, ft: 'bandpass', ff: rnd(2000, 3600), Q: 1.5 });
        tone({ t: tt, type: 'sine', f: rnd(380, 460), f2: 150, sweep: 0.02, dur: 0.03, a: 0.0003, vol: 0.18 });
      }
    },
    power: function (t) {
      var d = 0.8;
      tone({ t: t, type: 'sawtooth', f: 110, f2: 880, sweep: d, dur: d, a: 0.05, hold: d - 0.12, vol: 0.12,
        ft: 'lowpass', ff: 500, ff2: 6000, Q: 7, am: [16, 0.5] });
      tone({ t: t, type: 'p25', f: 220, f2: 1760, sweep: d, dur: d, a: 0.05, hold: d - 0.12, vol: 0.055, detune: 9 });
      nz({ t: t, dur: d, a: d * 0.8, vol: 0.12, ft: 'bandpass', ff: 800, ff2: 7000, Q: 3 });
      var sp = ['C7', 'E7', 'G7', 'C8'];
      for (var i = 0; i < sp.length; i++) {
        tone({ t: t + d - 0.06 + i * 0.045, type: 'triangle', f: nf(sp[i]), dur: 0.2, a: 0.001, vol: 0.09 });
        tone({ t: t + d - 0.06 + i * 0.045, type: 'sine', f: nf(sp[i]) * 2, dur: 0.12, a: 0.001, vol: 0.03 });
      }
      sparkle(t + d, 0.35, 6, 0.035);
    },
    zap: function (t) { zapAt(t, 0.3, 0.12); },
    clash_rock: function (t) {        // metallic CLANG + crunch + spark crackle tail
      impact(t, 1.15, 1);
      var parts = [[523, 0.95, 0.1, 'triangle'], [1307, 0.65, 0.07, 'square'], [1871, 0.5, 0.07, 'sine'],
        [2650, 0.4, 0.06, 'sine'], [3420, 0.3, 0.05, 'sine'], [4980, 0.2, 0.04, 'sine']];
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        tone({ t: t, type: p[3], f: p[0], dur: p[1], a: 0.001, vol: p[2],
          ft: p[3] === 'square' ? 'lowpass' : null, ff: 4200, vib: [6 + i, p[0] * 0.003] });
      }
      nz({ t: t, dur: 0.26, a: 0.001, vol: 0.42, dist: 7, ft: 'bandpass', ff: 1700, ff2: 650, Q: 0.9 });
      crackle(t + 0.08, 0.6, 14, 0.2, 4000);
    },
    clash_paper: function (t) {       // cloth whoosh + deep shockwave BOOM
      nz({ t: t, dur: 0.3, a: 0.2, vol: 0.42, ft: 'bandpass', ff: 600, ff2: 3200, Q: 1.6 });
      nz({ t: t + 0.04, dur: 0.26, a: 0.15, vol: 0.14, ft: 'highpass', ff: 2500, Q: 0.7, am: [38, 0.7] });
      var b = t + 0.2;
      impact(b, 1.25, 0.68);
      tone({ t: b, type: 'sine', f: 86, f2: 25, sweep: 0.75, dur: 1.0, a: 0.002, vol: 0.85 });
      nz({ t: b, dur: 0.75, a: 0.005, vol: 0.4, ft: 'lowpass', ff: 1900, ff2: 110, Q: 0.9 });
      nz({ t: b + 0.02, dur: 0.5, a: 0.06, vol: 0.12, ft: 'bandpass', ff: 3000, ff2: 400, Q: 1.2 });
    },
    clash_scissors: function (t) {    // sharp metallic SHING
      nz({ t: t, dur: 0.3, a: 0.008, vol: 0.4, ft: 'bandpass', ff: 3000, ff2: 9500, fsweep: 0.12, Q: 3 });
      tone({ t: t, type: 'sawtooth', f: 1400, f2: 4200, sweep: 0.08, dur: 0.14, a: 0.001, vol: 0.07, ft: 'highpass', ff: 1500 });
      var pr = [[2380, 0.75], [3570, 0.6], [5110, 0.45], [6890, 0.35], [8200, 0.25]];
      for (var i = 0; i < pr.length; i++)
        tone({ t: t + 0.02, type: 'sine', f: pr[i][0], dur: pr[i][1], a: 0.001, vol: 0.075 - i * 0.009, vib: [7, pr[i][0] * 0.004] });
      impact(t, 0.55, 1.4, 0.6);
      crackle(t + 0.03, 0.2, 5, 0.1, 6000);
    },
    clash_tie: function (t) {         // humming build + electric burst + repel
      var b = 0.5;
      tone({ t: t, type: 'sawtooth', f: 110, f2: 220, sweep: b, dur: b + 0.05, a: b * 0.9, vol: 0.12,
        ft: 'lowpass', ff: 300, ff2: 3500, Q: 5, am: [18, 0.4] });
      tone({ t: t, type: 'sawtooth', f: 111.5, f2: 223, sweep: b, dur: b + 0.05, a: b * 0.9, vol: 0.12,
        ft: 'lowpass', ff: 300, ff2: 3500, Q: 5 });
      tone({ t: t, type: 'p25', f: 440, f2: 880, sweep: b, dur: b + 0.05, a: b * 0.9, vol: 0.045 });
      var x = t + b;
      impact(x, 1.0, 1.1, 0.9);
      zapAt(x, 0.28, 0.11);
      tone({ t: x + 0.05, type: 'sine', f: 420, f2: 1250, sweep: 0.3, dur: 0.36, a: 0.005, vol: 0.13 });
      tone({ t: x + 0.05, type: 'sine', f: 420, f2: 105, sweep: 0.3, dur: 0.36, a: 0.005, vol: 0.18 });
      nz({ t: x + 0.05, dur: 0.36, a: 0.05, vol: 0.2, ft: 'bandpass', ff: 2600, ff2: 450, Q: 1.2 });
    },
    hit_heavy: function (t) {
      impact(t, 1.1, 1);
      nz({ t: t, dur: 0.16, a: 0.001, vol: 0.3, dist: 5, ft: 'bandpass', ff: 1300, ff2: 600, Q: 0.9 });
    },
    point: function (t) {
      tone({ t: t, type: 'p25', f: nf('B5'), dur: 0.07, a: 0.001, hold: 0.04, vol: 0.13 });
      tone({ t: t + 0.07, type: 'p25', f: nf('E6'), dur: 0.42, a: 0.001, hold: 0.05, vol: 0.13 });
      tone({ t: t + 0.07, type: 'sine', f: nf('E7'), dur: 0.35, a: 0.001, vol: 0.05 });
    },
    fault: function (t) { whistle(t, 0.14, 0.18); whistle(t + 0.2, 0.42, 0.2); },
    heart: function (t) {             // match-point heartbeat: lub-dub
      tone({ t: t, type: 'sine', f: 62, dur: 0.14, a: 0.003, vol: 0.34 });
      tone({ t: t + 0.17, type: 'sine', f: 52, dur: 0.18, a: 0.003, vol: 0.26 });
    },
    fault_penalty: function (t) {
      var seg = [[0, 0.2], [0.26, 0.42]];
      for (var i = 0; i < seg.length; i++) {
        var tt = t + seg[i][0], d = seg[i][1];
        tone({ t: tt, type: 'square', f: 138, dur: d, a: 0.004, hold: d - 0.05, vol: 0.14, dist: 3, ft: 'lowpass', ff: 2600 });
        tone({ t: tt, type: 'square', f: 146, dur: d, a: 0.004, hold: d - 0.05, vol: 0.14, dist: 3, ft: 'lowpass', ff: 2600 });
        tone({ t: tt, type: 'sawtooth', f: 69, dur: d, a: 0.004, hold: d - 0.05, vol: 0.14, dist: 2, am: [11, 0.5] });
      }
    },
    round_win: function (t) {
      var sd = 0.07;
      mel([['C5', 1], ['E5', 1], ['G5', 1], ['C6', 2], ['G5', 1], ['C6', 1], ['E6', 6]], t, sd, { type: 'p25', a: 0.002, vol: 0.12, vibLong: true });
      mel([['E4', 1], ['G4', 1], ['C5', 1], ['E5', 2], ['E5', 1], ['G5', 1], ['G5', 6]], t, sd, { type: 'p125', a: 0.002, vol: 0.06 });
      mel([['C3', 3], ['G2', 3], ['C3', 7]], t, sd, { type: 'triangle', a: 0.003, vol: 0.3, holdK: 0.7 });
      tone({ t: t, type: 'sine', f: 120, f2: 50, sweep: 0.12, dur: 0.2, a: 0.001, vol: 0.4 });
      sparkle(t + 7 * sd, 0.4, 5, 0.03);
    },
    round_lose: function (t) {
      var sd = 0.16;
      mel([['G4', 1], ['F#4', 1], ['F4', 1], ['E4', 4]], t, sd, { type: 'p125', a: 0.004, vol: 0.12, vibLong: true, holdK: 0.6 });
      mel([['C4', 1], ['B3', 1], ['Bb3', 1], ['A3', 4]], t, sd, { type: 'p25', a: 0.004, vol: 0.06, holdK: 0.6 });
      mel([['C3', 3], ['A2', 4]], t, sd, { type: 'triangle', a: 0.004, vol: 0.28, holdK: 0.7 });
    },
    victory: function (t) {
      var sd = 0.09;
      mel([['G4', 1], ['C5', 1], ['E5', 1], ['G5', 3], ['E5', 1], ['G5', 2], ['A5', 2], ['F5', 1], ['A5', 1], ['C6', 4],
        ['B5', 1], ['C6', 1], ['D6', 2], ['E6', 8]], t, sd, { type: 'p25', a: 0.002, vol: 0.12, vibLong: true });
      mel([['E4', 1], ['G4', 1], ['C5', 1], ['E5', 3], ['C5', 1], ['E5', 2], ['F5', 2], ['C5', 1], ['F5', 1], ['A5', 4],
        ['G5', 1], ['G5', 1], ['B5', 2], ['C6', 8]], t, sd, { type: 'p125', a: 0.002, vol: 0.065 });
      mel([['C3', 3], ['G2', 3], ['C3', 3], ['F2', 4], ['A2', 4], ['G2', 4], ['C3', 8]], t, sd, { type: 'triangle', a: 0.003, vol: 0.32, holdK: 0.7 });
      var hits = [0, 9, 17];
      for (var i = 0; i < hits.length; i++)
        tone({ t: t + hits[i] * sd, type: 'sine', f: 140, f2: 48, sweep: 0.15, dur: 0.3, a: 0.001, vol: 0.55 });
      var fin = t + 21 * sd;
      impact(fin, 0.9, 0.9, 0.7);
      nz({ t: fin, dur: 1.2, a: 0.002, vol: 0.16, ft: 'highpass', ff: 4500, Q: 0.5 });
      sparkle(fin + 0.05, 0.7, 8, 0.03);
    },
    defeat: function (t) {
      var sd = 0.25;
      mel([['E5', 1], ['D5', 1], ['C5', 1], ['B4', 1], ['A4', 4]], t, sd, { type: 'p125', a: 0.005, vol: 0.12, vibLong: true, holdK: 0.6 });
      mel([['C5', 1], ['B4', 1], ['A4', 1], ['G#4', 1], ['E4', 4]], t, sd, { type: 'p25', a: 0.005, vol: 0.055, holdK: 0.6 });
      mel([['A2', 1], ['G2', 1], ['F2', 1], ['E2', 1], ['A2', 4]], t, sd, { type: 'triangle', a: 0.005, vol: 0.32, holdK: 0.7 });
      tone({ t: t + 4 * sd, type: 'sine', f: 90, f2: 40, sweep: 0.4, dur: 0.6, a: 0.002, vol: 0.4 });
    },
    unlock: function (t) {
      var ar = ['C6', 'E6', 'G6', 'C7', 'E7', 'G7'], i;
      for (i = 0; i < ar.length; i++) {
        tone({ t: t + i * 0.045, type: 'p125', f: nf(ar[i]), dur: 0.12, a: 0.001, vol: 0.07 });
        tone({ t: t + i * 0.045, type: 'sine', f: nf(ar[i]), dur: 0.2, a: 0.001, vol: 0.06 });
      }
      var c = ['C6', 'E6', 'G6', 'B6', 'D7'], s = t + 0.3;
      for (i = 0; i < c.length; i++)
        tone({ t: s, type: 'triangle', f: nf(c[i]), dur: 0.95, a: 0.01, hold: 0.25, vol: 0.07, am: [14, 0.6], detune: rnd(-6, 6) });
      tone({ t: s, type: 'triangle', f: nf('C3'), dur: 0.8, a: 0.005, hold: 0.2, vol: 0.28 });
      sparkle(s, 0.8, 10, 0.03);
    },
    type: function (t, o) {
      var p = clamp(o.pitch || 1, 0.3, 4);
      tone({ t: t, type: 'p125', f: 620 * p * rnd(0.97, 1.03), dur: 0.03, a: 0.001, vol: 0.065 });
    },
    stamp: function (t) {
      tone({ t: t, type: 'sine', f: 175, f2: 55, sweep: 0.12, dur: 0.2, a: 0.001, vol: 0.72 });
      nz({ t: t, dur: 0.08, a: 0.001, vol: 0.38, ft: 'lowpass', ff: 900, Q: 1 });
      nz({ t: t, dur: 0.03, a: 0.0005, vol: 0.18, ft: 'bandpass', ff: 1600, Q: 1.5, dist: 3 });
    },
    pencil: function (t) {
      nz({ t: t, dur: 0.01, a: 0.0003, vol: 0.13, ft: 'highpass', ff: 4500 });
      nz({ t: t + 0.025, dur: 0.012, a: 0.0003, vol: 0.06, ft: 'bandpass', ff: 6000, Q: 2 });
    },
    gem: function (t, o) {
      var st = clamp(o.step | 0, 0, 4), f = nf(['E6', 'G6', 'A6', 'B6', 'D7'][st]);
      bell(t, f, 0.12, 0.75);
      nz({ t: t, dur: 0.012, a: 0.0003, vol: 0.08, ft: 'highpass', ff: 6000 });
      if (st === 4) sparkle(t + 0.05, 0.4, 5, 0.03);
    },
    crowd: function (t) {
      var d = 1.25, bands = [[650, 0.24], [1250, 0.2], [2400, 0.1]], i;
      for (i = 0; i < bands.length; i++)
        nz({ t: t, dur: d, a: 0.32, hold: 0.42, vol: bands[i][1], ft: 'bandpass', ff: bands[i][0], Q: 1.1,
          am: [rnd(5.5, 9.5) + i * 1.7, 0.55] });
      for (i = 0; i < 4; i++)
        tone({ t: t + rnd(0.1, 0.7), type: 'sine', f: rnd(1400, 2000), f2: rnd(2100, 2800), dur: 0.3, a: 0.06, vol: 0.025, vib: [9, 35] });
      crackle(t + 0.05, 0.9, 10, 0.05, 2500);   // claps
    },
    boss_roar: function (t) {
      tone({ t: t, type: 'sawtooth', f: 68, fPts: [[0.25, 84], [1.05, 44]], dur: 1.15, a: 0.12, hold: 0.45, vol: 0.32,
        dist: 4, ft: 'lowpass', ff: 300, ffPts: [[0.3, 1150], [1.05, 240]], Q: 3, am: [28, 0.6] });
      tone({ t: t, type: 'square', f: 51, fPts: [[0.25, 62], [1.05, 33]], dur: 1.15, a: 0.12, hold: 0.45, vol: 0.18,
        dist: 3, ft: 'lowpass', ff: 520, am: [31, 0.5] });
      nz({ t: t, dur: 1.05, a: 0.1, hold: 0.35, vol: 0.22, ft: 'lowpass', ff: 650, Q: 1, am: [24, 0.7] });
      tone({ t: t, type: 'sine', f: 55, f2: 34, dur: 1.15, a: 0.1, hold: 0.45, vol: 0.5 });
    }
  };

  // ======================================================= SAMPLE LAYERS ===
  // Optional CC0 samples (HC.SAMPLES = {name: 'data:audio/...;base64,...'}, see samples.js).
  // Decoded asynchronously on first init; every layer silently skips if missing.
  var SB = {}, samplesStarted = false;
  function b64ToBuf(uri) {
    var b64 = String(uri).split(',')[1] || '';
    var bin = W.atob ? W.atob(b64) : '', n = bin.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }
  function decodeSamples() {
    if (samplesStarted) return;
    var S = HC.SAMPLES; if (!S || typeof S !== 'object') return;
    samplesStarted = true;
    Object.keys(S).forEach(function (name) {
      try {
        var done = false;
        var ok = function (buf) { if (done) return; done = true; SB[name] = buf; if (cur) attachBed(cur); };
        var p = ctx.decodeAudioData(b64ToBuf(S[name]), ok, function () {});
        if (p && p.then) p.then(ok, function () {});
      } catch (e) {}
    });
  }
  // one-shot sample: {t, rate, vol, ft, ff, Q, dest}
  function smp(name, p) {
    var buf = SB[name]; if (!buf) return null;
    var s = ctx.createBufferSource(), g = ctx.createGain(), nodes = [s, g], last = s;
    s.buffer = buf; s.playbackRate.value = p.rate || 1;
    if (p.ft) {
      var f = ctx.createBiquadFilter(); f.type = p.ft; f.frequency.value = p.ff || 1000; f.Q.value = p.Q == null ? 0.7 : p.Q;
      s.connect(f); last = f; nodes.push(f);
    }
    g.gain.value = (p.vol == null) ? 0.5 : p.vol;
    last.connect(g); g.connect(p.dest || OUT);
    s.start(p.t);
    s.onended = function () { cleanup(nodes); };
    return s;
  }
  // extra sample layers on top of the synth sfx (the synth layer always plays)
  var LAYERS = {
    hit_heavy: function (t) { smp('perc_impact1', { t: t, vol: 0.55 }); smp('drum_heavy_kick', { t: t, vol: 0.6 }); },
    slam: function (t) { smp('perc_impact2', { t: t, rate: 0.85, vol: 0.6 }); smp('drum_heavy_kick', { t: t, rate: 0.8, vol: 0.65 }); },
    clash_rock: function (t) {
      smp('perc_impact1', { t: t, vol: 0.55 }); smp('drum_heavy_kick', { t: t, vol: 0.55 });
      smp('drum_cymbal_hard', { t: t + 0.01, rate: 1.2, vol: 0.18, ft: 'highpass', ff: 2500 });
    },
    clash_paper: function (t) {
      smp('ambi_dark_woosh', { t: t, rate: 1.6, vol: 0.35 }); smp('perc_swoosh', { t: t + 0.02, vol: 0.3 });
      smp('bd_boom', { t: t + 0.2, vol: 0.7 });
    },
    clash_scissors: function (t) {
      smp('perc_swash', { t: t, rate: 1.15, vol: 0.4 });
      smp('drum_cymbal_hard', { t: t + 0.02, rate: 1.5, vol: 0.2, ft: 'highpass', ff: 4000 });
    },
    ui_back: function (t) { smp('vinyl_scratch', { t: t, rate: 1.5, vol: 0.1, ft: 'highpass', ff: 600 }); },
    clash_tie: function (t) {
      smp('ambi_swoosh', { t: t, rate: 0.85, vol: 0.22 });
      smp('glitch_robot1', { t: t + 0.5, rate: 1.3, vol: 0.18, ft: 'bandpass', ff: 2500, Q: 0.8 });
      smp('perc_impact2', { t: t + 0.5, vol: 0.4 });
    },
    whoosh: function (t, o) { smp('perc_swoosh', { t: t, rate: clamp(o.pitch || 1, 0.5, 2), vol: 0.32 }); },
    go: function (t) { smp('drum_splash_hard', { t: t, vol: 0.35 }); smp('perc_impact1', { t: t, rate: 0.9, vol: 0.4 }); },
    ui_click: function (t) { smp('elec_blip', { t: t, rate: 1.5, vol: 0.12 }); },
    zap: function (t) { smp('glitch_robot1', { t: t, rate: 1.6, vol: 0.14, ft: 'highpass', ff: 800 }); },
    power: function (t) { smp('elec_ping', { t: t + 0.76, rate: 2, vol: 0.12 }); },
    stamp: function (t) { smp('drum_heavy_kick', { t: t, rate: 1.4, vol: 0.3 }); },
    boss_roar: function (t) { smp('ambi_dark_woosh', { t: t, rate: 0.6, vol: 0.35, ft: 'lowpass', ff: 900 }); },
    unlock: function (t) { smp('elec_ping', { t: t + 0.3, vol: 0.12 }); }
  };
  // looping ambient beds under synth music (routed into the track gain => follows volume/duck/fades)
  var BEDS = {
    menu: { s: 'tbd_pad_1', rate: 1, vol: 0.1, ff: 1600 },
    tower: { s: 'ambi_drone', rate: 1, vol: 0.2, ff: 1200, s2: 'ambi_lunar_land', vol2: 0.06 },
    boss: { s: 'ambi_drone', rate: 0.5, vol: 0.18, ff: 700, swell: true }
  };
  function bedSrc(tr, name, rate, vol, ff, swell) {
    var buf = SB[name]; if (!buf) return;
    var t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    var nodes = [s, f, g];
    s.buffer = buf; s.loop = true; s.playbackRate.value = rate || 1;
    f.type = 'lowpass'; f.frequency.value = ff || 1500; f.Q.value = 0.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 2.5);
    if (swell) {                        // slow breathing swell
      var l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = 0.07; lg.gain.value = vol * 0.8;
      l.connect(lg); lg.connect(g.gain); l.start(t); nodes.push(l, lg);
    }
    s.connect(f); f.connect(g); g.connect(tr.g);
    s.start(t, Math.random() * Math.max(0, buf.duration - 0.1));
    tr.bed = tr.bed || []; tr.bed.push(nodes);
  }
  function attachBed(tr) {
    try {
      if (!tr || tr.kind !== 'synth' || tr.out || tr.bedDone) return;
      var b = BEDS[tr.name]; if (!b || !SB[b.s]) return;
      tr.bedDone = true;
      bedSrc(tr, b.s, b.rate, b.vol, b.ff, b.swell);
      if (b.s2) bedSrc(tr, b.s2, 1, b.vol2, b.ff, false);
    } catch (e) {}
  }
  function stopBed(tr) {
    if (!tr || !tr.bed) return;
    tr.bed.forEach(function (nodes) {
      for (var i = 0; i < nodes.length; i++) { try { if (nodes[i].stop) nodes[i].stop(); } catch (e) {} }
      cleanup(nodes);
    });
    tr.bed = null;
  }

  // =============================================================== MUSIC ===
  var QUAL = { '': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11],
    'sus4': [0, 5, 7], 'dim': [0, 3, 6], 'm7b5': [0, 3, 6, 10], 'add9': [0, 4, 7, 14] };
  function parseChord(s) {
    var m = /^([A-G])([#b]?)(.*)$/.exec(s) || ['', 'C', '', ''];
    return { pc: (NI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12, ints: QUAL[m[3]] || QUAL[''] };
  }
  function parseBar(str) {              // 16 tokens = 16ths; <=8 tokens = 8ths
    var tk = String(str || '').trim().split(/\s+/).filter(Boolean), out = [], i;
    if (tk.length && tk.length <= 8) {
      for (i = 0; i < tk.length; i++) { out.push(tk[i]); out.push(tk[i] === '.' ? '.' : '-'); }
    } else out = tk.slice(0, 16);
    while (out.length < 16) out.push('.');
    return out;
  }
  function place(arr, base, toks, toMidi, st) {
    for (var i = 0; i < 16; i++) {
      var tk = toks[i];
      if (tk === '-') { if (st.last) st.last.len++; }
      else if (tk === '.') st.last = null;
      else {
        var m = toMidi(tk);
        if (m == null) { st.last = null; continue; }
        st.last = arr[base + i] = { m: m, len: 1, v: 1 };
      }
    }
  }
  function bassMidi(ch, tk) {
    var d = { '1': 0, '3': ch.ints[1], '5': ch.ints[2], '7': (ch.ints[3] != null ? ch.ints[3] : 10), '8': 12, 'L': -5 }[tk];
    return (d == null) ? null : 36 + ch.pc + d;
  }
  function compileSong(def) {
    var bars = [], i;
    def.order.forEach(function (n) { var s = def.sections[n]; for (var b = 0; b < s.chords.length; b++) bars.push({ s: s, b: b }); });
    var total = bars.length * 16;
    var c = { bpm: def.bpm, swing: def.swing || 0, total: total, lead: new Array(total), l2: new Array(total),
      bass: new Array(total), dr: new Array(total), leadWave: def.leadWave || 'p25', l2Wave: def.l2Wave || 'p125',
      leadVol: def.leadVol || 0.1, l2Vol: def.l2Vol || 0.05, bassVol: def.bassVol || 0.26, drumVol: def.drumVol || 0.5 };
    var ls = { last: null }, bs = { last: null }, echoMap = new Array(total);
    bars.forEach(function (bb, bi) {
      var s = bb.s, b = bb.b, base = bi * 16, ch = parseChord(s.chords[b]), k;
      place(c.lead, base, parseBar(s.lead[b]), nm, ls);
      var bp = Array.isArray(s.bass) ? s.bass[b % s.bass.length] : s.bass;
      place(c.bass, base, parseBar(bp), function (tk) { return bassMidi(ch, tk); }, bs);
      var m = s.lead2 || { mode: 'none' };
      var root = 12 * ((m.oct || 4) + 1) + ch.pc;
      if (m.mode === 'arp') {
        var L = ch.ints.slice(0, 4); if (L.length < 4) L.push(12);
        var seq = m.shape === 'updown' ? L.concat(L.slice(1, -1).reverse()) : (m.shape === 'down' ? L.slice().reverse() : L);
        var r = m.rate || 1;
        for (k = 0; k * r < 16; k++) c.l2[base + k * r] = { m: root + seq[k % seq.length], len: r * 0.85, v: 0.8 };
      } else if (m.mode === 'stab') {
        var ch2 = [root + ch.ints[1], root + ch.ints[ch.ints.length - 1]];
        for (k = 0; k < 16; k++) if ((m.rhythm || '').charAt(k) === 'x') c.l2[base + k] = { ch: ch2, len: 0.9, v: 1 };
      } else if (m.mode === 'echo') {
        for (k = 0; k < 16; k++) echoMap[base + k] = m;
      }
      var pat = (b === s.chords.length - 1 && s.fill) ? s.fill : s.drums;
      if (pat) for (k = 0; k < 16; k++) {
        var e = { k: (pat.k || '').charAt(k), s: (pat.s || '').charAt(k), h: (pat.h || '').charAt(k), t: (pat.t || '').charAt(k) };
        var any = false;
        for (var q in e) { if (e[q] === '.' || e[q] === '') e[q] = ''; else any = true; }
        if (any) c.dr[base + k] = e;
      }
      if (b === 0 && s.crash) { c.dr[base] = c.dr[base] || { k: 'x' }; c.dr[base].c = 1; }
    });
    for (i = 0; i < total; i++) {           // NES-style echo channel
      var ev = c.lead[i], em = echoMap[i];
      if (ev && em) {
        var j = (i + (em.delay || 3)) % total;
        if (!c.l2[j]) c.l2[j] = { m: ev.m + 12 * (em.oct || 0), len: Math.min(ev.len, 6), v: em.v || 0.55 };
      }
    }
    return c;
  }

  // ---- music voices (all routed into the track's own gain) ----
  function mNote(dest, wave, m, t, dur, vol, vib) {
    var o = ctx.createOscillator(), g = ctx.createGain(), nodes = [o, g];
    setWave(o, wave);
    o.frequency.setValueAtTime(mf(m), t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.setTargetAtTime(vol * 0.62, t + 0.02, 0.09);
    g.gain.setTargetAtTime(0, t + dur, 0.025);
    if (vib && dur > 0.28) {
      var l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = 5.6;
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + 0.15); lg.gain.linearRampToValueAtTime(16, t + 0.38);
      l.connect(lg); lg.connect(o.detune); l.start(t); l.stop(t + dur + 0.2); nodes.push(l, lg);
    }
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.2);
    o.onended = function () { cleanup(nodes); };
  }
  function mBass(dest, m, t, dur, vol) {
    var o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(),
      g2 = ctx.createGain(), g = ctx.createGain(), nodes = [o, o2, f, g2, g];
    o.type = 'triangle'; setWave(o2, 'p25');
    o.frequency.setValueAtTime(mf(m), t); o2.frequency.setValueAtTime(mf(m), t);
    f.type = 'lowpass'; f.frequency.value = 650; f.Q.value = 1; g2.gain.value = 0.2;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.setTargetAtTime(vol * 0.8, t + 0.03, 0.15);
    g.gain.setTargetAtTime(0, t + dur, 0.02);
    o.connect(g); o2.connect(f); f.connect(g2); g2.connect(g); g.connect(dest);
    o.start(t); o2.start(t); o.stop(t + dur + 0.15); o2.stop(t + dur + 0.15);
    o.onended = function () { cleanup(nodes); };
  }
  function mKick(d, t, v) {
    tone({ t: t, type: 'sine', f: 155, f2: 42, sweep: 0.11, dur: 0.3, a: 0.001, vol: v, dest: d });
    nz({ t: t, dur: 0.012, a: 0.0005, vol: v * 0.25, ft: 'lowpass', ff: 3000, dest: d });
  }
  function mSnare(d, t, v) {
    nz({ t: t, dur: 0.17, a: 0.001, vol: v * 0.5, ft: 'highpass', ff: 1300, Q: 0.7, dest: d });
    tone({ t: t, type: 'triangle', f: 230, f2: 150, sweep: 0.06, dur: 0.09, a: 0.001, vol: v * 0.45, dest: d });
  }
  function mHat(d, t, v, open) {
    nz({ t: t, dur: open ? 0.22 : 0.045, a: 0.0005, vol: v, ft: 'highpass', ff: 7500, Q: 0.8, dest: d });
  }
  function mTom(d, t, f, v) {
    tone({ t: t, type: 'sine', f: f, f2: f * 0.55, sweep: 0.2, dur: 0.28, a: 0.001, vol: v, dest: d });
    tone({ t: t, type: 'triangle', f: f * 1.5, f2: f * 0.8, sweep: 0.1, dur: 0.12, a: 0.001, vol: v * 0.3, dest: d });
  }
  function mCrash(d, t, v) { nz({ t: t, dur: 1.3, a: 0.001, vol: v, ft: 'highpass', ff: 4500, Q: 0.5, dest: d }); }

  function playStep(tr, i, t) {
    var c = tr.c, sd = tr.sd, d = tr.g, e, j;
    if (c.swing && (i & 1)) t += c.swing * sd;
    e = c.lead[i]; if (e) mNote(d, c.leadWave, e.m, t, e.len * sd * 0.9, c.leadVol, true);
    e = c.l2[i];
    if (e) {
      if (e.ch) for (j = 0; j < e.ch.length; j++) mNote(d, c.l2Wave, e.ch[j], t, e.len * sd * 0.9, c.l2Vol * e.v, false);
      else mNote(d, c.l2Wave, e.m, t, e.len * sd * 0.9, c.l2Vol * e.v, false);
    }
    e = c.bass[i]; if (e) mBass(d, e.m, t, e.len * sd * 0.92, c.bassVol);
    e = c.dr[i];
    if (e) {
      var dv = c.drumVol;
      if (e.k) mKick(d, t, dv * (e.k === 'X' ? 1.1 : 0.9));
      if (e.s) mSnare(d, t, dv * (e.s === 'g' ? 0.28 : 1));
      if (e.h) mHat(d, t, dv * ((i % 4 === 0) ? 0.32 : 0.2), e.h === 'o');
      if (e.t) mTom(d, t, e.t === 'h' ? 260 : (e.t === 'm' ? 190 : 130), dv * 0.8);
      if (e.c) mCrash(d, t, dv * 0.3);
    }
  }

  // ---- lookahead scheduler (setInterval 25ms, ~0.12s ahead on AudioContext clock) ----
  function tick() {
    if (!ctx) return;
    var now = ctx.currentTime;
    var ahead = (typeof document !== 'undefined' && document.hidden) ? 1.1 : 0.12;
    for (var k = tracks.length - 1; k >= 0; k--) {
      var tr = tracks[k];
      if (tr.kind !== 'synth') continue;
      if (tr.endAt && now > tr.endAt + 0.3) { stopBed(tr); try { tr.g.disconnect(); } catch (e) {} tracks.splice(k, 1); continue; }
      if (tr.next < now - 0.2) tr.next = now + 0.03;          // recover from a stalled timer
      var n = 0;
      while (tr.next < now + ahead && (!tr.endAt || tr.next < tr.endAt) && n++ < 400) {
        try { playStep(tr, tr.pos, tr.next); } catch (e) {}
        tr.pos = (tr.pos + 1) % tr.c.total;
        tr.next += tr.sd;
      }
    }
  }
  function startSynth(name) {
    var c = SONGS_C[name]; if (!c) return null;
    var now = ctx.currentTime, g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(1, now + 0.3);
    g.connect(musicGain);
    var tr = { kind: 'synth', name: name, c: c, g: g, sd: 60 / c.bpm / 4, pos: 0, next: now + 0.06, endAt: 0, out: false };
    tracks.push(tr);
    attachBed(tr);
    return tr;
  }
  // ---- optional file-based tracks (HTMLAudioElement; volume driven from JS) ----
  function duckLevel() {
    if (!duckInfo) return 1;
    var e = (Date.now() - duckInfo.t0) / 1000, a = 0.08, h = duckInfo.hold, r = 0.5, amt = duckInfo.amt;
    if (e < a) return 1 - amt * (e / a);
    if (e < a + h) return 1 - amt;
    if (e < a + h + r) return 1 - amt * (1 - (e - a - h) / r);
    duckInfo = null; return 1;
  }
  function removeHtml(tr) {
    tr.dead = true;
    try { tr.el.pause(); tr.el.removeAttribute('src'); tr.el.load(); } catch (e) {}
    var i = tracks.indexOf(tr); if (i >= 0) tracks.splice(i, 1);
  }
  function ensureHtmlTimer() {
    if (htmlTimer) return;
    var last = Date.now();
    htmlTimer = setInterval(function () {
      var nowt = Date.now(), dt = (nowt - last) / 1000, any = false, dk = duckLevel();
      last = nowt;
      for (var k = tracks.length - 1; k >= 0; k--) {
        var tr = tracks[k];
        if (tr.kind !== 'html') continue;
        any = true;
        if (tr.level < tr.target) tr.level = Math.min(tr.target, tr.level + tr.rate * dt);
        else if (tr.level > tr.target) tr.level = Math.max(tr.target, tr.level - tr.rate * dt);
        try { tr.el.volume = clamp(musicVol * MUSIC_SCALE * tr.level * dk, 0, 1); } catch (e) {}
        if (tr.target === 0 && tr.level <= 0) removeHtml(tr);
      }
      if (!any) { clearInterval(htmlTimer); htmlTimer = null; }
    }, 40);
  }
  function startHtml(name, url) {
    var el;
    try { el = new Audio(url); } catch (e) { return startSynth(name); }
    var tr = { kind: 'html', name: name, el: el, level: 0, target: 1, rate: 1 / 0.6, dead: false, out: false };
    el.loop = true; el.preload = 'auto'; el.volume = 0;
    el.addEventListener('error', function () {      // missing file -> fall back to synth
      if (tr.dead) return;
      var wasCur = (cur === tr);
      removeHtml(tr);
      if (wasCur && ctx) cur = startSynth(name);
    });
    tracks.push(tr);
    try { var p = el.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    ensureHtmlTimer();
    return tr;
  }
  function fadeOutTrack(tr, sec) {
    if (!tr || tr.out) return;
    tr.out = true; sec = Math.max(0.02, sec);
    if (tr.kind === 'synth') {
      var now = ctx.currentTime, p = tr.g.gain;
      p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); p.linearRampToValueAtTime(0, now + sec);
      tr.endAt = now + sec;
    } else {
      tr.target = 0; tr.rate = 1 / sec; ensureHtmlTimer();
    }
  }

  // ================================================================ SONGS ===
  // Lead bars: 16 tokens (16th notes) - note name, '-' tie, '.' rest.
  // Bass tokens: chord degrees 1 3 5 7 8 (octave) L (fifth below).
  // Drums: k kick, s snare (x / g ghost), h hat (x closed / o open), t toms (h/m/l).
  var SONGS = {};

  // ---- MENU: 110 BPM, D dorian chiptune funk ----
  (function () {
    var A = {
      chords: ['Dm7', 'G7', 'Dm7', 'G7', 'Dm7', 'G7', 'Bbmaj7', 'A7'], crash: true,
      lead: [
        'A4 . D5 . . F5 . A5 - . G5 . F5 . D5 .',
        '. . B4 . D5 . F5 - - . E5 . D5 . B4 .',
        'A4 . D5 . . F5 . A5 - . C6 . A5 . G5 .',
        'A5 - - - G5 . F5 . G5 - - . . . . .',
        'D6 . C6 . A5 . . G5 . A5 . . F5 . D5 .',
        'F5 . . G5 - - F5 . D5 . B4 . D5 - . .',
        'D5 - . F5 . A5 . . C6 - - . A5 . F5 .',
        'E5 - - . C#5 . E5 . G5 - - . A5 - - -'],
      bass: '1 . . 1 8 . 1 . . 5 . 1 7 . 8 .',
      lead2: { mode: 'stab', rhythm: '..x..x....x..x..', oct: 4 },
      drums: { k: 'x.....x.x.....x.', s: '....x..g.g..x..g', h: 'x.x.x.x.x.x.xox.' }
    };
    var B = {
      chords: ['Bbmaj7', 'C', 'Am7', 'Dm7', 'Bbmaj7', 'C', 'Gm7', 'A7'],
      lead: [
        'F5 - - - - - D5 . F5 - . G5 - - A5 -',
        'G5 - - - - - E5 . C5 - - - . . . .',
        'E5 - - . G5 . A5 - . C6 - - B5 . A5 .',
        'A5 - - - - - - - . . F5 . G5 . A5 .',
        'Bb5 - - - A5 - - . F5 - . D5 - . F5 .',
        'G5 - - - - - . . E5 . G5 . C6 - - .',
        'D6 - - . C6 . Bb5 - . A5 - . G5 . F5 .',
        'E5 - - - C#5 - - - E5 . G5 . A5 . C#6 .'],
      bass: '1 - . 1 . . 5 . 1 - . 8 . 5 3 .',
      lead2: { mode: 'arp', rate: 1, oct: 5, shape: 'updown' },
      drums: { k: 'x.....x...x.....', s: '....x..g....x.g.', h: 'x.xox.x.x.xox.x.' },
      fill: { k: 'x.....x.x.......', s: '....x..gx.xxxxxx', h: 'x.x.x.x.' }
    };
    SONGS.menu = { bpm: 110, swing: 0.12, leadWave: 'p25', l2Wave: 'p125', leadVol: 0.1, l2Vol: 0.045, bassVol: 0.27, drumVol: 0.5,
      sections: { A: A, B: B, A2: ext(A, { lead2: { mode: 'echo', delay: 3, v: 0.5 } }) },
      order: ['A', 'B', 'A2', 'B'] };
  })();

  // ---- BATTLE: 130 BPM, A minor, driving arps ----
  (function () {
    var A = {
      chords: ['Am', 'Am', 'F', 'G', 'Am', 'Am', 'F', 'E'], crash: true,
      lead: [
        'A4 - - . C5 - E5 - . . A5 - G5 - E5 -',
        'D5 - E5 - - - . . C5 - B4 - A4 - . .',
        'F5 - - . E5 - D5 - . . C5 - D5 - E5 -',
        'D5 - - - - - B4 - G4 - . . B4 - D5 -',
        'E5 - - . A5 - - . B5 - C6 - - . B5 -',
        'A5 - - - E5 - - . . . C5 - E5 - A5 -',
        'C6 - - . B5 - A5 - . . F5 - A5 - C6 -',
        'B5 - - - - - G#5 - - - E5 - B4 - G#4 -'],
      bass: '1 . 1 8 1 . 1 8 1 . 1 8 5 . 8 .',
      lead2: { mode: 'arp', rate: 1, oct: 4, shape: 'up' },
      drums: { k: 'x...x...x...x...', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx' },
      fill: { k: 'x...x...x.......', s: '....x...........', h: 'x.x.x.x.', t: '........hhmmllll' }
    };
    var B = {
      chords: ['Dm', 'Am', 'Dm', 'E', 'F', 'G', 'Am', 'E'], crash: true,
      lead: [
        'D5 . D5 . F5 . A5 - . . G5 . F5 . E5 .',
        'E5 - - - C5 - - - A4 - . . . . . .',
        'D5 . D5 . F5 . A5 - . . D6 . C6 . A5 .',
        'B5 - - - G#5 - - - E5 - - - . . . .',
        'A5 - C6 - F6 - - - E6 - D6 - C6 - A5 -',
        'B5 - D6 - G6 - - - F6 - E6 - D6 - B5 -',
        'C6 - - - B5 - A5 - . . E5 - A5 - C6 -',
        'B5 - - - - - - - G#5 - - - B5 - - -'],
      bass: '1 1 . 1 8 . 1 1 . 1 8 . 1 . 5 .',
      lead2: { mode: 'echo', delay: 3, v: 0.55 },
      drums: { k: 'x..x..x...x..x..', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.' },
      fill: { k: 'x.....x.x.x.x.x.', s: '....x...x.xxxxxx', h: 'x.x.x.x.' }
    };
    SONGS.battle = { bpm: 130, leadWave: 'p25', l2Wave: 'p125', leadVol: 0.1, l2Vol: 0.05, bassVol: 0.27, drumVol: 0.55,
      sections: { A: A, B: B, A2: ext(A, { lead2: { mode: 'arp', rate: 1, oct: 5, shape: 'updown' } }),
        B2: ext(B, { lead2: { mode: 'arp', rate: 1, oct: 4, shape: 'up' } }) },
      order: ['A', 'B', 'A2', 'B2'] };
  })();

  // ---- BOSS: 140 BPM, D minor, epic / cosmic (Neapolitan Eb, harmonic-minor A) ----
  (function () {
    var A = {
      chords: ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A'], crash: true,
      lead: [
        'D5 - - - A5 - - - - - G5 - F5 - E5 -',
        'F5 - - - - - - - D5 - - - . . . .',
        'D5 - - - Bb5 - - - - - A5 - G5 - F5 -',
        'F5 - - - - - - - . . D5 - F5 - Bb5 -',
        'A5 - - - G5 - - - D6 - - - Bb5 - - -',
        'A5 - - - G5 - F5 - G5 - - - - - - -',
        'E5 - - - A5 - - - C#6 - - - E6 - - -',
        'D6 - C#6 - - - A5 - - - E5 - G5 - C#6 -'],
      bass: '1 . 1 1 1 . 1 1 1 . 1 1 8 . 5 .',
      lead2: { mode: 'arp', rate: 1, oct: 4, shape: 'updown' },
      drums: { k: 'x..x..x.x..x..x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }
    };
    var B = {
      chords: ['Bb', 'C', 'Dm', 'Dm', 'Eb', 'Eb', 'A', 'A7'], crash: true,
      lead: [
        'F5 - - . F5 - Bb5 - - . D6 - - - C6 -',
        'G5 - - - - - E5 - - . G5 - C6 - E6 -',
        'F6 - - - - - E6 - D6 - - - A5 - - -',
        'D6 - - - - - - - . . . . A5 - D6 -',
        'Eb6 - - - - - D6 - Bb5 - - - G5 - - -',
        'Bb5 - - - - - - - G5 - Bb5 - Eb6 - G6 -',
        'E6 - - - - - - - C#6 - - - A5 - - -',
        'G5 - - - E5 - - - C#5 - - - E5 - G5 -'],
      bass: '1 . 1 1 8 . 1 1 1 . 1 1 5 . 8 .',
      lead2: { mode: 'arp', rate: 1, oct: 5, shape: 'up' },
      drums: { k: 'x.x.x.x.x.x.x.x.', s: '....x.......x...', h: '..x...x...x...x.' },
      fill: { k: 'x.x.x.x.........', s: '....x...........', h: '..x...x.', t: '........hhmmllll' }
    };
    SONGS.boss = { bpm: 140, leadWave: 'square', l2Wave: 'p125', leadVol: 0.085, l2Vol: 0.05, bassVol: 0.28, drumVol: 0.6,
      sections: { A: A, B: B, A2: ext(A, { lead2: { mode: 'echo', delay: 3, v: 0.55 } }) },
      order: ['A', 'B', 'A2', 'B'] };
  })();

  // ---- TOWER: 90 BPM, E minor, calm mysterious ascent (Picardy E at the top) ----
  (function () {
    var A = {
      chords: ['Em', 'Cmaj7', 'G', 'D', 'Em', 'Cmaj7', 'Am7', 'B7'],
      lead: [
        'B4 - - - - - - - E5 - - - F#5 - G5 -',
        'G5 - - - - - E5 - - - - - . . . .',
        'D5 - - - - - G5 - - - A5 - B5 - - -',
        'A5 - - - - - - - F#5 - - - . . . .',
        'B5 - - - - - - - E6 - - - D6 - B5 -',
        'C6 - - - B5 - - - G5 - - - E5 - - -',
        'A5 - - - - - G5 - - - E5 - C5 - - -',
        'D#5 - - - - - - - F#5 - - - A5 - - -'],
      bass: '1 - - - - - 5 - - - 8 - - - 5 -',
      lead2: { mode: 'arp', rate: 2, oct: 4, shape: 'up' },
      drums: { k: 'x.........x.....', h: '..x...x...x...x.' }
    };
    var B = {
      chords: ['Cmaj7', 'D', 'Bm7', 'Em', 'Cmaj7', 'D', 'Esus4', 'E'],
      lead: [
        'E5 - - - G5 - - - B5 - - - - - - -',
        'A5 - - - - - F#5 - - - D5 - - - . .',
        'D5 - - - F#5 - - - A5 - - - B5 - - -',
        'G5 - - - - - - - - - - - . . . .',
        'G5 - - - B5 - - - E6 - - - D6 - - -',
        'C6 - - - A5 - - - F#5 - - - D6 - - -',
        'A5 - - - - - - - B5 - - - - - - -',
        'G#5 - - - - - - - - - - - . . . .'],
      bass: '1 - - - 5 - - - 8 - - - 5 - 3 -',
      lead2: { mode: 'arp', rate: 2, oct: 5, shape: 'updown' },
      drums: { k: 'x.........x.....', s: '....g.......g...', h: 'x.x.x.x.x.x.x.x.' },
      fill: { k: 'x.........x.....', s: '....g.....g.g.gg', h: 'x.x.x.x.x.x.x.x.' }
    };
    SONGS.tower = { bpm: 90, leadWave: 'p125', l2Wave: 'triangle', leadVol: 0.085, l2Vol: 0.11, bassVol: 0.26, drumVol: 0.35,
      sections: { A: A, B: B, A2: ext(A, { lead2: { mode: 'echo', delay: 3, oct: 1, v: 0.45 } }) },
      order: ['A', 'B', 'A2', 'B'] };
  })();

  try { for (var sn in SONGS) SONGS_C[sn] = compileSong(SONGS[sn]); } catch (e) {}

  // ================================================================== API ===
  var API = {
    musicFiles: { menu: null, battle: null, boss: null, tower: null },

    init: function () {
      try {
        if (!ctx) {
          var AC = W.AudioContext || W.webkitAudioContext;
          if (!AC) return false;
          ctx = new AC();
          comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5;
          comp.attack.value = 0.002; comp.release.value = 0.18;
          master = ctx.createGain(); master.gain.value = 0.95;
          comp.connect(master); master.connect(ctx.destination);
          sfxGain = ctx.createGain(); sfxGain.gain.value = sfxVol * SFX_SCALE; sfxGain.connect(comp);
          duckGain = ctx.createGain(); duckGain.gain.value = 1; duckGain.connect(comp);
          musicGain = ctx.createGain(); musicGain.gain.value = musicVol * MUSIC_SCALE; musicGain.connect(duckGain);
          OUT = sfxGain;
          var len = Math.floor(ctx.sampleRate * 2);
          noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
          var data = noiseBuf.getChannelData(0);
          for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
          try { waves.p125 = makePulse(0.125); waves.p25 = makePulse(0.25); } catch (e) {}
          schedTimer = setInterval(tick, 25);
        }
        try { decodeSamples(); } catch (e) {}
        if (ctx.state === 'suspended' && ctx.resume) {
          var pr = ctx.resume(); if (pr && pr.catch) pr.catch(function () {});
        }
        if (cur && cur.kind === 'html' && !cur.dead && cur.el.paused) {     // retry blocked autoplay
          try { var pp = cur.el.play(); if (pp && pp.catch) pp.catch(function () {}); } catch (e) {}
        }
        if (pendingMusic && !curName) { var pm = pendingMusic; pendingMusic = null; API.playMusic(pm); }
        return true;
      } catch (e) { return false; }
    },

    isReady: function () { return !!ctx && ctx.state === 'running'; },
    // app/tab hidden (phone home button, switching apps): stop the sound; resume when it comes back
    setHidden: function (hidden) {
      try {
        if (!ctx) return;
        if (hidden) { if (ctx.state === 'running' && ctx.suspend) ctx.suspend(); if (cur && cur.kind === 'html' && cur.el && !cur.el.paused) { cur.el.pause(); cur._hiddenPause = true; } }
        else { if (ctx.state === 'suspended' && ctx.resume) { var r = ctx.resume(); if (r && r.catch) r.catch(function () {}); } if (cur && cur._hiddenPause) { cur._hiddenPause = false; var p = cur.el.play(); if (p && p.catch) p.catch(function () {}); } }
      } catch (e) {}
    },

    setMusicVolume: function (v) {
      musicVol = clamp(v, 0, 1);
      try { if (ctx) musicGain.gain.setTargetAtTime(musicVol * MUSIC_SCALE, ctx.currentTime, 0.03); } catch (e) {}
    },
    setSfxVolume: function (v) {
      sfxVol = clamp(v, 0, 1);
      try { if (ctx) sfxGain.gain.setTargetAtTime(sfxVol * SFX_SCALE, ctx.currentTime, 0.03); } catch (e) {}
    },

    sfx: function (name, opts) {
      if (!ctx || !noiseBuf || !Object.prototype.hasOwnProperty.call(SFX, name)) return;
      try {
        var nowp = Date.now();
        var gap = (name === 'ui_hover' || name === 'type' || name === 'pencil' || name === 'tick' || name === 'tick_urgent') ? 28 : 12;
        if (lastSfx[name] && nowp - lastSfx[name] < gap) return;
        lastSfx[name] = nowp;
        opts = opts || {};
        if (opts.vol != null && opts.vol !== 1) {
          var g = ctx.createGain(); g.gain.value = clamp(opts.vol, 0, 2); g.connect(sfxGain); OUT = g;
          setTimeout(function () { try { g.disconnect(); } catch (e) {} }, 6000);
        }
        var t0 = ctx.currentTime + 0.005;
        SFX[name](t0, opts);
        if (LAYERS[name]) { try { LAYERS[name](t0, opts); } catch (e) {} }
      } catch (e) {
      } finally { OUT = sfxGain; }
    },

    playMusic: function (name) {
      try {
        if (!ctx) { pendingMusic = name; return; }
        if (name === curName && cur && !cur.out && !cur.dead) return;
        var url = API.musicFiles && API.musicFiles[name];
        if (typeof url !== 'string' || !url) url = null;
        if (!url && !SONGS_C[name]) return;
        if (cur) fadeOutTrack(cur, 0.6);
        curName = name;
        cur = url ? startHtml(name, url) : startSynth(name);
      } catch (e) {}
    },

    stopMusic: function (fadeSec) {
      pendingMusic = null;
      try {
        if (!ctx) return;
        if (cur) fadeOutTrack(cur, fadeSec == null ? 0.5 : +fadeSec || 0);
        cur = null; curName = null;
      } catch (e) {}
    },

    duck: function (amount, seconds) {
      try {
        amount = clamp(amount == null ? 0.5 : amount, 0, 1);
        seconds = (seconds == null) ? 0.5 : Math.max(0, +seconds || 0);
        if (!ctx) return;
        duckInfo = { amt: amount, hold: seconds, t0: Date.now() };
        var now = ctx.currentTime, p = duckGain.gain, lvl = 1 - amount;
        p.cancelScheduledValues(now);
        p.setValueAtTime(p.value, now);
        p.linearRampToValueAtTime(lvl, now + 0.08);
        p.setValueAtTime(lvl, now + 0.08 + seconds);
        p.linearRampToValueAtTime(1, now + 0.58 + seconds);
      } catch (e) {}
    },

    _songs: SONGS_C            // debug only
  };

  HC.Audio = API;
})();

/* SHOOT FIRST! — procedural layered pixel-art hand renderer.
 * Side view, hand points +x (palm down, thumb side to camera). Rival = flip.
 * Every pose is a parameter set -> rasterized per pixel at native resolution via SDF parts,
 * with selective outline, inner lines, cast shadow and material layers (skins, nails, tattoo, wrist). */
window.HC = window.HC || {};
(function (HC) {
  const U = HC.U;
  const R = (a) => a.map(h => U.hex(h));

  // ---------- material ramps: [outline, deep, shadow, base, light, highlight] ----------
  const RAMPS = HC.RAMPS = {
    // skin tones
    claro: R(['#4a2530', '#9a5a48', '#c97f5e', '#e8a87c', '#f6c79a', '#ffe3c4']),
    medio: R(['#40202a', '#83483a', '#ad6847', '#cf8a5c', '#e8ab77', '#f7cfa0']),
    trigueno: R(['#361a22', '#6b3a2c', '#8f5237', '#b06d46', '#cd8d5c', '#e6b182']),
    oscuro: R(['#26121a', '#4a261f', '#653726', '#814a31', '#9e6340', '#bd845b']),
    profundo: R(['#1c0d14', '#341a19', '#4a2620', '#63362a', '#7d4935', '#9a6347']),
    neon: R(['#0b1a3a', '#123a8a', '#1e68d0', '#2cb8f5', '#8ff0ff', '#e8ffff']),
    alien: R(['#10261a', '#1e4d2b', '#2f7a3a', '#55b24a', '#8fd85a', '#d2f59a']),
    dorado: R(['#3a2410', '#6e4314', '#a8661c', '#d9982a', '#f5c94a', '#fff1a8']),
    retro: R(['#0f1f12', '#2d4a2b', '#4a6b3a', '#7a9a4a', '#a8c060', '#d8e8a0']),
    // metals & specials
    brass: R(['#2b1a0e', '#5c3a14', '#8a5a1c', '#c08a2c', '#e6b84a', '#fff0a0']),
    iron: R(['#141a24', '#2e3848', '#4a5768', '#6f7f92', '#a3b2c4', '#e4eef8']),
    robot: R(['#121820', '#283442', '#3e4e60', '#5d7086', '#8aa2bc', '#d0e4f6']),
    redarmor: R(['#2a0a14', '#5e1020', '#931a26', '#c8283a', '#e85a4a', '#ffb0a0']),
    goldarmor: R(['#33200c', '#6e4314', '#a8661c', '#e0a030', '#ffd050', '#fff6c0']),
    bone: R(['#2b2626', '#6e6458', '#9c907c', '#c8bca2', '#e6dcc4', '#fffaf0']),
    silver: R(['#1e2430', '#4a5468', '#7a8698', '#b0bccc', '#dce4ee', '#ffffff']),
    white: R(['#3a3a50', '#8b9bb4', '#b8c4d4', '#dfe6ee', '#f4f7fa', '#ffffff']),
    suit: R(['#0c0c1a', '#161a2e', '#1e2440', '#283050', '#38426a', '#4c5a88']),
    leather: R(['#140a08', '#2a140e', '#3e2016', '#55301e', '#6e4228', '#8a5a36']),
    black: R(['#08080c', '#14141c', '#1e1e2a', '#2a2a38', '#3c3c4e', '#5a5a70']),
    curita: R(['#5a3a28', '#a87850', '#c8986a', '#e0b888', '#f0d0a8', '#fff0d8']),
    chain: R(['#121822', '#2a3240', '#465062', '#6a7688', '#98a6b8', '#d8e2ee']),
    // nails
    n_natural: R(['#5a2a34', '#b07070', '#d8a0a0', '#efc6c0', '#ffe4e0', '#ffffff']),
    n_rojo: R(['#3a0a14', '#7a1020', '#b81e30', '#e43b44', '#ff7a80', '#ffd0d0']),
    n_rosa: R(['#3a0a24', '#7a1848', '#b83070', '#f05a9a', '#ff9ac4', '#ffe0f0']),
    n_morado: R(['#1a0a2a', '#3e1460', '#68289a', '#9a48d0', '#c890f0', '#f0d8ff']),
    n_cian: R(['#04202a', '#0a4a60', '#0a7a9a', '#14b8d8', '#7ae8f8', '#e0ffff']),
    n_amarillo: R(['#2a2004', '#6a5008', '#b08a10', '#f0c820', '#ffe870', '#fffad0']),
    n_verde: R(['#0a2010', '#18502a', '#2a8040', '#40b858', '#90e890', '#e0ffe0']),
    n_negro: R(['#050508', '#0e0e14', '#18181f', '#24242e', '#3a3a4a', '#8080a0']),
    // bands
    band_red: R(['#3a0a14', '#6e1220', '#9a1c28', '#c8283a', '#e85050', '#ff9a8a']),
    band_blue: R(['#0a1430', '#142a6a', '#1e44a0', '#2e66d0', '#5a9af0', '#b0d8ff']),
    band_black: R(['#08080c', '#121218', '#1c1c26', '#282834', '#3a3a4c', '#5a5a74']),
    rubber_pink: R(['#3a0a24', '#80204a', '#c03a78', '#f064a8', '#ff9acc', '#ffe0f0']),
    rubber_yel: R(['#2a2004', '#6a5008', '#b08a10', '#f0c820', '#ffe870', '#fffad0']),
    rubber_cyan: R(['#04202a', '#0a4a60', '#0a7a9a', '#14c8e8', '#7ae8f8', '#e0ffff']),
    rubber_green: R(['#0a2010', '#18502a', '#2a8040', '#46c860', '#90e890', '#e0ffe0']),
    cloth_a: R(['#2a0a10', '#6a1a20', '#a02a30', '#d04a40', '#f07a60', '#ffb8a0']),
    cloth_b: R(['#1a1a0a', '#4a4a18', '#8a8a2a', '#c8c040', '#e8e070', '#fffab0']),
    dial_green: R(['#04140a', '#0a2a14', '#124a22', '#1e7a3a', '#3aa858', '#8ae0a0']),
    dial_blue: R(['#040a1e', '#0a1640', '#122a6a', '#1e44a0', '#3a6ad0', '#8ab0ff']),
    dial_white: R(['#3a3a50', '#8b9bb4', '#c8d0dc', '#eef2f6', '#ffffff', '#ffffff']),
    lcd: R(['#101a10', '#2a3a2a', '#4a5a40', '#7a8a60', '#a8b888', '#d0dcb0']),
    flash: R(['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff']),
    glow_cyan: R(['#0a3a5a', '#2a9ad0', '#5ad8ff', '#a8f4ff', '#e8ffff', '#ffffff']),
  };
  // gems for the Titan (unlit ramps are dark)
  const GEM_COLORS = ['#2c7cff', '#ff2a4a', '#b040ff', '#30e060', '#ff9a1c'];
  GEM_COLORS.forEach((c, i) => {
    RAMPS['gem' + i] = R([U.mix(c, '#000', 0.8), U.mix(c, '#000', 0.5), U.mix(c, '#000', 0.25), c, U.mix(c, '#fff', 0.45), '#ffffff']);
    RAMPS['gemoff' + i] = R([U.mix(c, '#000', 0.9), U.mix(c, '#000', 0.8), U.mix(c, '#000', 0.72), U.mix(c, '#000', 0.62), U.mix(c, '#000', 0.5), U.mix(c, '#666', 0.5)]);
  });
  HC.GEM_COLORS = GEM_COLORS;

  // tattoo ink palette (index 1..)
  const INKS = HC.INKS = ['', '#1a1428', '#3a4466', '#a22633', '#e43b44', '#f77622', '#feae34', '#63c74d', '#0099db', '#2ce8f5', '#b55088', '#ffffff'];
  const INK_RGB = INKS.map(h => h ? U.hex(h) : null);

  // ---------- poses ----------
  // c: curl per finger [pinky, ring, middle, index]; k: claw; sp: angle offsets; t1,t2 thumb segment angles
  const POSES = HC.POSES = {
    rock: { c: [1, 1, 1, 1], k: 0, sp: [-0.06, -0.02, 0.02, 0.05], t1: 0.02, t2: -0.08 },
    idle: { c: [0.93, 0.93, 0.94, 0.94], k: 0, sp: [-0.06, -0.02, 0.02, 0.05], t1: 0.06, t2: -0.04 },
    paper: { c: [0.06, 0.04, 0.03, 0.05], k: 0, sp: [-0.34, -0.13, 0.05, 0.22], t1: 0.5, t2: 0.2 },
    scissors: { c: [1, 1, 0.03, 0.03], k: 0, sp: [-0.04, 0.0, -0.4, 0.32], t1: 0.08, t2: -0.06 },
    flat: { c: [0.08, 0.06, 0.05, 0.06], k: 0, sp: [-0.08, -0.03, 0.02, 0.07], t1: 0.3, t2: 0.12 },
    claw: { c: [0.95, 0.95, 0.95, 0.95], k: 1, sp: [-0.3, -0.1, 0.06, 0.22], t1: 0.45, t2: 0.5 },
    wrap: { c: [0.55, 0.55, 0.55, 0.55], k: 0.4, sp: [-0.1, -0.04, 0.02, 0.08], t1: 0.3, t2: 0.4 },
  };
  function copyPose(p) { return { c: p.c.slice(), k: p.k, sp: p.sp.slice(), t1: p.t1, t2: p.t2 }; }
  function lerpPose(out, a, b, t) {
    for (let i = 0; i < 4; i++) { out.c[i] = a.c[i] + (b.c[i] - a.c[i]) * t; out.sp[i] = a.sp[i] + (b.sp[i] - a.sp[i]) * t; }
    out.k = a.k + (b.k - a.k) * t; out.t1 = a.t1 + (b.t1 - a.t1) * t; out.t2 = a.t2 + (b.t2 - a.t2) * t; return out;
  }

  // ---------- archetype dimensions ----------
  const BASES = {
    standard: { pr: [3.7, 4.2, 4.5, 4.4], len: [[8, 6, 5], [10, 7, 5.5], [11, 7.5, 6], [10, 7, 6]], palm: [12, -1, 14, 12, 8], fa: [11.5, 13.5], th: [5.3, 4.5], thl: [9, 8], nail: 1 },
    slim: { pr: [3.1, 3.6, 3.9, 3.8], len: [[8, 6, 5], [10, 7, 5.5], [11, 7.5, 6], [10, 7, 6]], palm: [12, -1, 13, 10.5, 7], fa: [10, 12], th: [4.6, 3.9], thl: [9, 8], nail: 1 },
    robust: { pr: [4.3, 4.9, 5.2, 5.1], len: [[8, 6, 5], [10, 7, 5.5], [11, 7.5, 6], [10, 7, 6]], palm: [12, -1, 15.5, 13.5, 9], fa: [13.5, 16], th: [6, 5.2], thl: [9, 8], nail: 1 },
    stylized: { pr: [3.0, 3.4, 3.7, 3.6], len: [[9, 6.5, 6], [11, 8, 6.5], [12, 8.5, 7], [11, 8, 7]], palm: [12, -1, 13, 10.5, 7], fa: [9.5, 11.5], th: [4.4, 3.7], thl: [10, 9], nail: 1.6 },
  };
  BASES.herida = BASES.standard; BASES.bolo = BASES.robust; BASES.laton = BASES.robust; BASES.robot = BASES.standard; BASES.esqueleto = BASES.standard;
  BASES.mark99 = BASES.robust; BASES.titan = BASES.robust; BASES.cosmic = BASES.robust;

  const FB = [[24, -9.5], [26, -4.8], [27, 0], [26.5, 4.8]]; // finger base points (pinky..index)
  const THB = [12, 6];

  // veins / scars polylines (local coords)
  const VEINS = [
    [[-60, -3], [-44, -5], [-32, -2], [-20, -4], [-8, -2]],
    [[-50, 4], [-36, 2], [-26, 5], [-14, 3]],
    [[-30, -2], [-24, 0], [-18, -1]],
    [[2, -6], [8, -4], [16, -7], [22, -6]],
    [[4, 2], [10, 0], [18, 1]],
  ];
  const SCARS = [[[3, -8], [11, -2]], [[-34, -6], [-24, 2]], [[14, 2], [20, 8]]];

  // ---------- part construction ----------
  function cap(ax, ay, bx, by, ra, rb, mat, z, group, kind, extra) {
    const p = { type: 0, ax, ay, bx, by, ra, rb, mat, z, group, kind, fi: -1, seg: -1 };
    if (extra) Object.assign(p, extra);
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-6;
    p.dx = dx; p.dy = dy; p.l2 = l2; p.len = Math.sqrt(l2);
    p.nx = dy / p.len; p.ny = -dx / p.len; // "back" side normal
    const r = Math.max(ra, rb);
    p.x0 = Math.min(ax, bx) - r; p.x1 = Math.max(ax, bx) + r; p.y0 = Math.min(ay, by) - r; p.y1 = Math.max(ay, by) + r;
    return p;
  }
  function rbox(cx, cy, hx, hy, r, mat, z, group, kind, extra) {
    const p = { type: 1, cx, cy, hx, hy, r, mat, z, group, kind, bevel: Math.min(hx, hy) * 0.8 };
    if (extra) Object.assign(p, extra);
    p.x0 = cx - hx; p.x1 = cx + hx; p.y0 = cy - hy; p.y1 = cy + hy; return p;
  }
  function circ(cx, cy, r, mat, z, group, kind, extra) {
    const p = { type: 2, cx, cy, r, mat, z, group, kind };
    if (extra) Object.assign(p, extra);
    p.x0 = cx - r; p.x1 = cx + r; p.y0 = cy - r; p.y1 = cy + r; return p;
  }

  // scratch for sdf extras
  const S = { t: 0, side: 0, r: 1 };
  function sdf(p, x, y) {
    if (p.type === 0) {
      let t = ((x - p.ax) * p.dx + (y - p.ay) * p.dy) / p.l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = x - (p.ax + p.dx * t), qy = y - (p.ay + p.dy * t);
      const r = p.ra + (p.rb - p.ra) * t;
      S.t = t; S.r = r; S.side = (qx * p.nx + qy * p.ny) / r;
      return Math.sqrt(qx * qx + qy * qy) - r;
    } else if (p.type === 1) {
      const qx = Math.abs(x - p.cx) - (p.hx - p.r), qy = Math.abs(y - p.cy) - (p.hy - p.r);
      const mx = qx > 0 ? qx : 0, my = qy > 0 ? qy : 0;
      S.t = (x - (p.cx - p.hx)) / (2 * p.hx); S.side = -(y - p.cy) / p.hy; S.r = p.bevel;
      return Math.sqrt(mx * mx + my * my) + Math.min(Math.max(qx, qy), 0) - p.r;
    } else {
      const dx = x - p.cx, dy = y - p.cy; S.t = 0.5; S.side = -dy / p.r; S.r = p.r;
      return Math.sqrt(dx * dx + dy * dy) - p.r;
    }
  }

  function fingerChain(parts, base, fi, origin, angle0, c, k, radius, lens, mat, z0, opt) {
    const j1 = c * (0.2 - 0.08 * k), j2 = c * (1.55 - 0.5 * k), j3 = c * (1.5 - 0.35 * k);
    let a = angle0, x = origin[0], y = origin[1];
    const js = [j1, j2, j3];
    const pts = [[x, y]];
    const nseg = opt.segs || 3;
    for (let s = 0; s < nseg; s++) {
      a += js[s];
      const L = lens[s]; if (!L) break;
      const nx = x + Math.cos(a) * L, ny = y + Math.sin(a) * L;
      const r0 = radius * (1 - s * 0.09), r1 = radius * (1 - (s + 1) * 0.09) * (s === 2 ? 0.92 : 1);
      const grp = opt.segGroups ? fi * 10 + s : (s === 2 && c > 0.55 ? fi * 10 + 2 : fi * 10);
      parts.push(cap(x, y, nx, ny, r0, r1, opt.segMat ? opt.segMat(s) : mat, z0 + s * 0.01 + (s === 2 && c > 0.55 ? -0.005 : 0), 100 + grp, 'finger', { fi, seg: s }));
      x = nx; y = ny; pts.push([x, y]);
    }
    return pts;
  }

  // Build the list of parts for a hand state (local coordinates)
  function buildParts(st) {
    const cos = st.cos, pose = st.pose, b = BASES[cos.base] || BASES.standard;
    const kind = cos.base;
    const parts = [];
    const skinMat = cos.tone || 'claro';
    let fMat = skinMat, pMat = skinMat, aMat = skinMat;
    let segGroups = false, segMat = null;
    const skeleton = kind === 'esqueleto';
    if (kind === 'laton') { fMat = 'iron'; pMat = 'brass'; aMat = 'brass'; segGroups = true; segMat = s => s === 0 ? 'brass' : 'iron'; }
    if (kind === 'robot') { fMat = pMat = aMat = 'robot'; segGroups = true; }
    if (kind === 'mark99') { fMat = 'redarmor'; pMat = 'redarmor'; aMat = 'redarmor'; segGroups = true; segMat = s => s === 1 ? 'goldarmor' : 'redarmor'; }
    if (kind === 'titan') { fMat = pMat = aMat = 'goldarmor'; segGroups = true; }
    if (skeleton) { fMat = pMat = aMat = 'bone'; }
    st._pmat = pMat;

    // forearm
    const fa = b.fa;
    if (skeleton) {
      parts.push(cap(-170, -4, -6, -3, 3.4, 3.0, 'bone', 1, 1, 'bone'));
      parts.push(cap(-170, 5, -6, 4, 3.0, 2.8, 'bone', 1.1, 2, 'bone'));
      parts.push(circ(-5, -3, 4.2, 'bone', 1.2, 3, 'bone'));
      parts.push(circ(-5, 4.5, 3.8, 'bone', 1.2, 4, 'bone'));
    } else {
      parts.push(cap(-170, 1.5, -1, 0, fa[1], fa[0], aMat, 1, 1, 'forearm'));
    }
    // wrist accessories (forearm overlays)
    addWrist(parts, st, fa);
    // palm
    const pm = b.palm;
    if (skeleton) {
      parts.push(rbox(3, 0, 6, 7, 5, 'bone', 3, 5, 'bone'));
      for (let i = 0; i < 4; i++) parts.push(cap(6, -4 + i * 2.8, FB[i][0], FB[i][1], 2.0, 2.3, 'bone', 2.5 + i * 0.01, 10 + i, 'bone'));
    } else {
      parts.push(rbox(pm[0], pm[1], pm[2], pm[3], pm[4], pMat, 3, 1, 'palm'));
    }
    // fingers (back to front: pinky=0 .. index=3), drawn behind palm
    st._tips = [];
    for (let i = 0; i < 4; i++) {
      let lens = b.len[i];
      let segs = 3;
      if (kind === 'bolo' && i === 1) { lens = [3.5, 0, 0]; segs = 1; }
      const radius = skeleton ? b.pr[i] * 0.48 : b.pr[i];
      const pts = fingerChain(parts, b, i, FB[i], pose.sp[i], pose.c[i], pose.k, radius, lens, fMat, 2 - (3 - i) * 0.1, { segs, segGroups: segGroups || skeleton, segMat });
      st._tips.push(pts);
      if (skeleton) for (let j = 1; j < pts.length; j++) parts.push(circ(pts[j][0], pts[j][1], radius * 1.25, 'bone', 2.05 - (3 - i) * 0.1 + j * 0.001, 300 + i * 10 + j, 'bone'));
    }
    // thumb (front)
    {
      const tr = skeleton ? [b.th[0] * 0.5, b.th[1] * 0.5] : b.th;
      const a1 = pose.t1, a2 = pose.t2;
      const x1 = THB[0] + Math.cos(a1) * b.thl[0], y1 = THB[1] + Math.sin(a1) * b.thl[0];
      const x2 = x1 + Math.cos(a2) * b.thl[1], y2 = y1 + Math.sin(a2) * b.thl[1];
      const tm = kind === 'mark99' ? 'goldarmor' : fMat;
      parts.push(cap(THB[0], THB[1], x1, y1, tr[0] * 1.05, tr[0], tm, 5, segGroups ? 51 : 50, 'thumb', { seg: 0 }));
      parts.push(cap(x1, y1, x2, y2, tr[0], tr[1], tm, 5.01, segGroups ? 52 : 50, 'thumb', { seg: 1 }));
      if (skeleton) { parts.push(circ(x1, y1, tr[0] * 1.3, 'bone', 5.02, 53, 'bone')); }
      st._thumbTip = [x2, y2];
    }
    // extras per kind
    if (kind === 'laton' || kind === 'titan') {
      const rv = kind === 'titan' ? 'brass' : 'iron';
      for (let x = -60; x <= -16; x += 11) parts.push(circ(x, -fa[0] + 3, 1.3, rv, 1.5, 400 + x, 'rivet'));
      parts.push(circ(pm[0] - pm[2] + 4, pm[1] - pm[3] + 4, 1.4, rv, 3.5, 410, 'rivet'));
      parts.push(circ(pm[0] + pm[2] - 5, pm[1] - pm[3] + 4, 1.4, rv, 3.5, 411, 'rivet'));
      parts.push(circ(pm[0] - pm[2] + 4, pm[1] + pm[3] - 4, 1.4, rv, 3.5, 412, 'rivet'));
    }
    if (kind === 'titan') {
      const lit = st.gems || 0;
      const gp = [[FB[0][0] - 3, FB[0][1] - 1], [FB[1][0] - 3, FB[1][1]], [FB[2][0] - 3, FB[2][1] + 0.5], [FB[3][0] - 3, FB[3][1] + 1], [pm[0] - 3, pm[1] - 2]];
      gp.forEach((g, i) => parts.push(circ(g[0], g[1], i === 4 ? 3.4 : 2.2, (i < lit ? 'gem' : 'gemoff') + i, 3.6, 420 + i, 'gem')));
      st._gemPos = gp;
    }
    if (kind === 'mark99') {
      parts.push(circ(pm[0] + 2, pm[1] + pm[3] - 2, 3.2, 'glow_cyan', 3.7, 430, 'glow'));
      st._palmGlow = [pm[0] + 2, pm[1] + pm[3] - 1];
    }
    if (kind === 'robot') {
      parts.push(circ(pm[0], pm[1], 3.2, 'glow_cyan', 3.6, 431, 'glow'));
    }
    if (cos.sleeve) {
      parts.push(cap(-170, 1.5, -24, 0.5, fa[1] + 2.5, fa[0] + 2.5, 'suit', 1.6, 600, 'sleeve'));
      parts.push(rbox(-26, 0.5, 4, fa[0] + 2.2, 0.9, 'white', 1.65, 601, 'cuff', { cyl: 1 }));
      parts.push(circ(-26, -2, 1.6, 'dorado', 1.7, 602, 'gem'));
    }
    if (cos.rings) {
      for (const fi of cos.rings) {
        const pts = st._tips[fi]; if (!pts || pts.length < 2) continue;
        const t = 0.62, x = pts[0][0] + (pts[1][0] - pts[0][0]) * t, y = pts[0][1] + (pts[1][1] - pts[0][1]) * t;
        const ang = Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]) + Math.PI / 2;
        const rr = b.pr[fi] + 0.8;
        parts.push(cap(x - Math.cos(ang) * rr, y - Math.sin(ang) * rr, x + Math.cos(ang) * rr, y + Math.sin(ang) * rr, 1.1, 1.1, 'silver', 2.2 - (3 - fi) * 0.1 + 0.03, 700 + fi, 'ring'));
      }
    }
    parts.sort((a, b2) => b2.z - a.z); // front first
    return parts;
  }

  function addWrist(parts, st, fa) {
    const w = st.cos.wrist || 'none';
    const r0 = fa[0];
    const band = (x0, x1, mat, extra, zz) => parts.push(rbox((x0 + x1) / 2, 0.2, Math.max(0.6, (x1 - x0) / 2), r0 + extra, 0.9, mat, zz || 1.4, 500 + x0, 'band', { cyl: 1 }));
    switch (w) {
      case 'none': break;
      case 'band_red': band(-15, -4, 'band_red', 1.6); parts[parts.length - 1].kind = 'ribbed'; break;
      case 'band_blue': band(-15, -4, 'band_blue', 1.6); parts[parts.length - 1].kind = 'ribbed'; break;
      case 'band_black': band(-15, -4, 'band_black', 1.6); parts[parts.length - 1].kind = 'ribbed'; break;
      case 'rubber': band(-13, -12, 'rubber_pink', 0.8, 1.41); band(-9.5, -8.5, 'rubber_yel', 0.8, 1.42); band(-6, -5, 'rubber_cyan', 0.8, 1.43); break;
      case 'rainbow': band(-15, -14, 'rubber_pink', 0.8, 1.41); band(-12, -11, 'rubber_yel', 0.8, 1.42); band(-9, -8, 'rubber_green', 0.8, 1.43); band(-6, -5, 'rubber_cyan', 0.8, 1.44); break;
      case 'cloth': band(-11, -6, 'cloth_a', 0.7); parts[parts.length - 1].kind = 'braid'; break;
      case 'chain': band(-12, -5, 'chain', 0.6); parts[parts.length - 1].kind = 'links'; break;
      default: {
        const W = HC.WATCHES && HC.WATCHES[w];
        if (!W) break;
        band(-11 - W.w, -5 + W.w * 0.2, W.strap, 0.9);
        parts[parts.length - 1].kind = W.links ? 'links' : 'band';
        const fx = -8 - W.w * 0.4, fy = -r0 * 0.25;
        parts.push(rbox(fx, fy, W.fw, W.fh, W.round, W.bezel, 1.48, 520, 'bezel'));
        parts.push(rbox(fx, fy, W.fw - 1.4, W.fh - 1.4, Math.max(0.5, W.round - 1), W.dial, 1.49, 521, 'dial', { watch: W, wcx: fx, wcy: fy }));
      }
    }
  }

  // ---------- renderer ----------
  const L = (() => { const x = -0.5, y = -0.86, l = Math.hypot(x, y); return [x / l, y / l]; })();
  const BAYER = [0, 0.5, 0.75, 0.25];

  function polyDist(pl, x, y) {
    let best = 1e9;
    for (let i = 0; i < pl.length - 1; i++) {
      const ax = pl[i][0], ay = pl[i][1], bx = pl[i + 1][0], by = pl[i + 1][1];
      const dx = bx - ax, dy = by - ay; let t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = x - ax - dx * t, qy = y - ay - dy * t; const d = qx * qx + qy * qy; if (d < best) best = d;
    }
    return Math.sqrt(best);
  }
  function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  class Renderer {
    constructor() { this.cv = HC.makeCanvas(8, 8); this.cx = this.cv.getContext('2d'); this.w = 0; this.h = 0; this.img = null; }
    ensure(w, h) {
      if (w > this.cv.width || h > this.cv.height) { this.cv.width = Math.max(w, this.cv.width); this.cv.height = Math.max(h, this.cv.height); this.cx = this.cv.getContext('2d'); }
      if (!this.img || this.img.width !== w || this.img.height !== h) {
        this.img = this.cx.createImageData(w, h);
        this.ids = new Int16Array(w * h); this.shade = new Int8Array(w * h); this.ramp = new Array(w * h); this.cast = new Uint8Array(w * h);
      }
      this.w = w; this.h = h;
    }
    render(st, clip) {
      const parts = buildParts(st);
      st._parts = parts;
      const S0 = st.scale || 1, flip = st.flip ? -1 : 1, rot = st.rot || 0, cs = Math.cos(rot), sn = Math.sin(rot);
      const ox = st.x, oy = st.y;
      // bounds
      let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
      for (const p of parts) {
        const xs = [p.x0, p.x1], ys = [p.y0, p.y1];
        for (const lx of xs) for (const ly of ys) {
          const X = ox + (lx * flip * cs - ly * sn) * S0, Y = oy + (lx * flip * sn + ly * cs) * S0;
          if (X < bx0) bx0 = X; if (X > bx1) bx1 = X; if (Y < by0) by0 = Y; if (Y > by1) by1 = Y;
        }
      }
      const cl = clip || [0, 0, HC.W, HC.H];
      bx0 = Math.max(cl[0] - 2, Math.floor(bx0) - 2); by0 = Math.max(cl[1] - 2, Math.floor(by0) - 2);
      bx1 = Math.min(cl[2] + 2, Math.ceil(bx1) + 2); by1 = Math.min(cl[3] + 2, Math.ceil(by1) + 2);
      const w = bx1 - bx0, h = by1 - by0;
      if (w <= 0 || h <= 0) { this.w = 0; return null; }
      this.ensure(w, h);
      const ids = this.ids, shade = this.shade, rampA = this.ramp, cast = this.cast;
      ids.fill(0); cast.fill(0);
      const inv = 1 / S0, np = parts.length;
      const cos = st.cos, fx = st.fx || {};
      const veins = fx.veins || 0, tattoo = cos.tattoo, nails = cos.nails || { style: 'natural' };
      const b = BASES[cos.base] || BASES.standard;
      const pm = b.palm;
      const tool = st.t || 0;
      const skinKinds = { forearm: 1, palm: 1, finger: 1, thumb: 1 };
      const isFlesh = !(cos.base === 'laton' || cos.base === 'robot' || cos.base === 'mark99' || cos.base === 'titan' || cos.base === 'esqueleto');
      for (let py = 0; py < h; py++) {
        const sy = by0 + py + 0.5 - oy;
        for (let px = 0; px < w; px++) {
          const sx = bx0 + px + 0.5 - ox;
          let lx = (sx * cs + sy * sn) * inv * flip, ly = (-sx * sn + sy * cs) * inv;
          let hit = -1, d = 0;
          for (let i = 0; i < np; i++) {
            const p = parts[i];
            if (lx < p.x0 || lx > p.x1 || ly < p.y0 || ly > p.y1) continue;
            d = sdf(p, lx, ly);
            if (d < 0) { hit = i; break; }
          }
          const k = py * w + px;
          if (hit < 0) continue;
          const p = parts[hit];
          const t = S.t, side = S.side, rr = S.r;
          ids[k] = hit + 1;
          // normal by finite difference
          const e = 0.5;
          let gx = sdf(p, lx + e, ly) - sdf(p, lx - e, ly), gy = sdf(p, lx, ly + e) - sdf(p, lx, ly - e);
          const gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
          const bw = p.type === 1 ? p.bevel : rr;
          let kk = 1 - Math.min(1, (-d) / Math.max(0.8, bw)); kk = kk * kk * (3 - 2 * kk) * 0.92 + 0.08;
          if (p.cyl) { gx = 0; gy = ly > p.cy ? 1 : -1; const q = Math.abs(ly - p.cy) / p.hy; kk = q * q * (3 - 2 * q) * 0.95 + 0.05; }
          // to screen
          let nx = gx * flip, ny = gy; const snx = nx * cs - ny * sn, sny = nx * sn + ny * cs;
          const nz = Math.sqrt(Math.max(0, 1 - kk * kk));
          let lit = nz * 0.5 + (snx * L[0] + sny * L[1]) * kk * 0.95 + (p.amb || 0);
          lit += (BAYER[(py & 1) * 2 + (px & 1)] - 0.375) * 0.06;
          let si = lit > 0.86 ? 5 : lit > 0.5 ? 4 : lit > 0.1 ? 3 : lit > -0.32 ? 2 : 1;
          // material layers
          let mat = p.mat;
          const kd = p.kind;
          if (kd === 'finger' || kd === 'thumb') {
            const last = kd === 'finger' ? p.seg === 2 : p.seg === 1;
            if (last && isFlesh && t > 0.5 - (b.nail - 1) * 0.3 && side > 0.18) {
              mat = nailMat(nails, t); if (side > 0.55 && si < 4) si++;
            }
            if (cos.bandage && cos.bandage.indexOf((p.fi >= 0 ? p.fi : 9) * 10 + p.seg) >= 0 && t > 0.15 && t < 0.85) { mat = 'white'; if (((lx + ly * 0.7) % 3 + 3) % 3 < 0.9) si = Math.max(1, si - 1); }
            if (cos.curita && p.fi === cos.curita && p.seg === 0 && t > 0.2 && t < 0.6 && Math.abs(side) < 0.95) { mat = 'curita'; if (hash(Math.floor(lx * 2), Math.floor(ly * 2)) < 0.12) si = 2; }
            if (p.seg >= 1 && (cos.base === 'robot' || cos.base === 'mark99') && t < 0.12) si = Math.max(1, si - 2);
          } else if (kd === 'palm') {
            if (tattoo && isFlesh) {
              const u = (lx - (pm[0] - pm[2] + 2)) / (pm[2] * 2 - 4), v = (ly - (pm[1] - pm[3] + 2)) / (pm[3] * 2 - 4);
              if (u >= 0 && u < 1 && v >= 0 && v < 1) {
                const ink = tattoo[Math.floor(v * 16) * 16 + Math.floor(u * 16)];
                if (ink) { mat = 'ink' + ink; }
              }
            }
            if (cos.palmBand && lx > 4 && lx < 9) { mat = 'white'; if (((ly + lx) % 3 + 3) % 3 < 0.9) si = Math.max(1, si - 1); }
          } else if (kd === 'ribbed') {
            if (((Math.floor(lx) % 3) + 3) % 3 === 0) si = Math.max(1, si - 1);
          } else if (kd === 'braid') {
            if ((((Math.floor(lx + ly) >> 1) & 1)) === 0) mat = 'cloth_b';
          } else if (kd === 'links') {
            const q = ((Math.floor(lx) % 3) + 3) % 3, q2 = ((Math.floor(ly) % 3) + 3) % 3;
            if (q === 0 || q2 === 0) si = Math.max(1, si - 1);
          } else if (kd === 'dial') {
            const W = p.watch;
            const dx = lx - p.wcx, dy = ly - p.wcy;
            if (W.digital) { if (Math.abs(dy) < 1.4 && Math.abs(dx) < W.fw - 2.2 && (Math.floor(dx + 10) % 2 === 0)) { si = 1; } }
            else {
              const tt = tool * 0.8; // hands
              const hx = Math.cos(tt) , hy = Math.sin(tt);
              const proj = dx * hx + dy * hy, perp = Math.abs(-dx * hy + dy * hx);
              const proj2 = dx * Math.cos(tt / 12 - 1) + dy * Math.sin(tt / 12 - 1), perp2 = Math.abs(-dx * Math.sin(tt / 12 - 1) + dy * Math.cos(tt / 12 - 1));
              if ((proj > 0 && proj < W.fh - 1.8 && perp < 0.45) || (proj2 > 0 && proj2 < W.fh - 2.6 && perp2 < 0.5)) { mat = W.hand || 'white'; si = 4; }
              if (W.grid && ((Math.floor(dx + 10) + Math.floor(dy + 10)) & 1) && si > 2) si--;
            }
            if (W.glint) { const g = ((tool * 0.9) % 2.4) * 10 - 7; if (Math.abs((dx + dy) - g) < 0.8) si = 5; }
          } else if (kd === 'gem') {
            if (si < 5 && side > 0.4) si++;
          } else if (kd === 'glow') {
            si = Math.min(5, si + 1 + ((Math.sin(tool * 8) > 0) ? 1 : 0));
          }
          // veins / scars on flesh forearm & palm
          if (isFlesh && (kd === 'forearm' || kd === 'palm')) {
            const vv = veins + (cos.veins || 0);
            if (vv > 0.15) {
              for (let vi = 0; vi < VEINS.length; vi++) {
                if (vi >= 3 && kd !== 'palm') continue;
                const dd = polyDist(VEINS[vi], lx, ly);
                if (dd < 0.45 + vv * 0.35) { si = vv > 0.7 ? 1 : Math.max(1, si - 1); if (vv > 0.6) mat = '_vein'; break; }
              }
            }
            if (cos.scars) for (const sc of SCARS) { if (polyDist(sc, lx, ly) < 0.5) { mat = '_scar'; si = 4; } }
            if (cos.spray && hash(Math.floor(lx), Math.floor(ly)) < 0.05) { mat = ['n_rosa', 'n_cian', 'n_amarillo', 'n_verde'][Math.floor(hash(Math.floor(ly), Math.floor(lx)) * 4)]; si = 3; }
          }
          shade[k] = si; rampA[k] = mat;
        }
      }
      // compose colors
      const data = this.img.data;
      data.fill(0);
      const flash = fx.flash || 0, tint = fx.tint ? U.hex(fx.tint) : null, tintA = fx.tintA || 0;
      const veinRamp = RAMPS.redarmor, scarRamp = RAMPS.n_rosa;
      const tone = RAMPS[cos.tone] || RAMPS.claro;
      const groupOf = (id) => parts[id - 1].group, zOf = (id) => parts[id - 1].z;
      const getRamp = (m) => {
        if (m.charCodeAt(0) === 105 && m.startsWith('ink')) return null;
        if (m === '_vein') return veinRamp; if (m === '_scar') return scarRamp;
        return RAMPS[m] || tone;
      };
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
        const k = py * w + px, id = ids[k];
        let r, g, bl, a = 255;
        if (!id) {
          // outer outline: any 4-neighbour filled
          let nid = 0;
          if (px > 0 && ids[k - 1]) nid = ids[k - 1]; else if (px < w - 1 && ids[k + 1]) nid = ids[k + 1]; else if (py > 0 && ids[k - w]) nid = ids[k - w]; else if (py < h - 1 && ids[k + w]) nid = ids[k + w];
          if (!nid) continue;
          const nk = (px > 0 && ids[k - 1] === nid) ? k - 1 : (px < w - 1 && ids[k + 1] === nid) ? k + 1 : (py > 0 && ids[k - w] === nid) ? k - w : k + w;
          const rp = getRamp(rampA[nk]) || tone;
          const col = shade[nk] >= 4 ? rp[1] : rp[0];
          r = col[0]; g = col[1]; bl = col[2];
        } else {
          let si = shade[k];
          const myZ = zOf(id), myG = groupOf(id);
          // inner line: neighbour of another group in front
          let line = false;
          const nb = [px > 0 ? ids[k - 1] : 0, px < w - 1 ? ids[k + 1] : 0, py > 0 ? ids[k - w] : 0, py < h - 1 ? ids[k + w] : 0];
          for (let q = 0; q < 4; q++) { const n = nb[q]; if (n && n !== id && groupOf(n) !== myG && zOf(n) > myZ) { line = true; break; } }
          // cast shadow from parts in front, offset toward light
          if (!line) {
            const sx2 = px - 2, sy2 = py - 2;
            if (sx2 >= 0 && sy2 >= 0) { const n = ids[sy2 * w + sx2]; if (n && n !== id && groupOf(n) !== myG && zOf(n) > myZ) si = Math.max(1, si - 1); }
          }
          const m = rampA[k];
          let col;
          if (m.charCodeAt(0) === 105 && m.startsWith('ink')) {
            const ink = INK_RGB[+m.slice(3)] || [0, 0, 0];
            const f = 0.62 + si * 0.09; col = [ink[0] * f, ink[1] * f, ink[2] * f];
            if (line) col = tone[0];
          } else {
            const rp = getRamp(m) || tone;
            col = line ? rp[0] : rp[si];
          }
          r = col[0]; g = col[1]; bl = col[2];
        }
        if (tintA > 0 && tint) { r += (tint[0] - r) * tintA; g += (tint[1] - g) * tintA; bl += (tint[2] - bl) * tintA; }
        if (flash > 0) { r += (255 - r) * flash; g += (255 - g) * flash; bl += (255 - bl) * flash; }
        const o = k * 4; data[o] = r; data[o + 1] = g; data[o + 2] = bl; data[o + 3] = a;
      }
      this.cx.clearRect(0, 0, this.cv.width, this.cv.height);
      this.cx.putImageData(this.img, 0, 0);
      this.bx = bx0; this.by = by0;
      return this;
    }
  }
  function nailMat(n, t) {
    switch (n.style) {
      case 'solid': return 'n_' + (n.color || 'rojo');
      case 'gradient': return t > 0.78 ? 'n_' + (n.color2 || 'cian') : 'n_' + (n.color || 'rosa');
      case 'goth': return 'n_negro';
      default: return 'n_natural';
    }
  }

  // local -> screen point for a hand state (after render or any time)
  function toScreen(st, lx, ly) {
    const S0 = st.scale || 1, flip = st.flip ? -1 : 1, rot = st.rot || 0, cs = Math.cos(rot), sn = Math.sin(rot);
    return [st.x + (lx * flip * cs - ly * sn) * S0, st.y + (lx * flip * sn + ly * cs) * S0];
  }

  // ---------- public API ----------
  HC.Hand = {
    POSES, copyPose, lerpPose, toScreen, BASES,
    create(cos, opts) {
      opts = opts || {};
      return {
        cos, x: opts.x || 0, y: opts.y || 0, rot: 0, scale: opts.scale || 1, flip: !!opts.flip,
        pose: copyPose(POSES.idle), fx: { flash: 0, veins: 0, tintA: 0, tint: null, tremble: 0 },
        breathe: true, t: Math.random() * 10, gems: 0, _r: new Renderer(), visible: true,
        ox: 0, oy: 0, orot: 0,
      };
    },
    setPose(st, name) { const p = POSES[name]; st.pose = copyPose(p); },
    // returns a tween-able blend driver: obj.k from 0..1 blends pose A -> B
    blendTo(tasks, st, name, dur, ease) {
      const from = copyPose(st.pose), to = POSES[name] || name, drv = { k: 0 };
      const tw = tasks.tween(drv, { k: 1 }, dur, ease || HC.Ease.outCubic);
      const upd = tw.update.bind(tw);
      tw.update = (dt) => { upd(dt); if (tw.started) lerpPose(st.pose, from, to, drv.k); };
      return tw;
    },
    update(st, dt) { st.t += dt; },
    draw(ctx, st, clip) {
      if (!st.visible) return;
      const saveX = st.x, saveY = st.y, saveR = st.rot;
      let br = 0;
      if (st.breathe) br = Math.sin(st.t * 2.6) * 1.2;
      let tr = st.fx.tremble || 0;
      st.x = Math.round(st.x + st.ox + (tr ? (Math.random() - 0.5) * 2 * tr * 2 : 0));
      st.y = Math.round(st.y + st.oy + br + (tr ? (Math.random() - 0.5) * 2 * tr * 2 : 0));
      st.rot = st.rot + st.orot + (st.breathe ? Math.sin(st.t * 2.6 + 1) * 0.015 : 0);
      const r = st._r.render(st, clip);
      if (r && r.w > 0) ctx.drawImage(r.cv, 0, 0, r.w, r.h, r.bx, r.by, r.w, r.h);
      st._sx = st.x; st._sy = st.y; st._srot = st.rot;
      st.x = saveX; st.y = saveY; st.rot = saveR;
    },
    // screen position of a local point using the last drawn transform
    pointOf(st, lx, ly) {
      const S0 = st.scale || 1, flip = st.flip ? -1 : 1, rot = st._srot != null ? st._srot : st.rot, cs = Math.cos(rot), sn = Math.sin(rot);
      const x = st._sx != null ? st._sx : st.x, y = st._sy != null ? st._sy : st.y;
      return [x + (lx * flip * cs - ly * sn) * S0, y + (lx * flip * sn + ly * cs) * S0];
    },
    // front-most point (fist knuckles / fingertips) in screen space
    frontOf(st) { return HC.Hand.pointOf(st, 34, 0); },
    blankTattoo() { return new Uint8Array(256); },
  };
})(window.HC);

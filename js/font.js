/* SHOOT FIRST! — bitmap pixel font (5x7 bold caps, accents in 2 rows above cap height) */
window.HC = window.HC || {};
(function (HC) {
  // Glyph cell: 5 wide x 9 tall (rows -2..6). Rows 0..6 = cap height.
  const GW = 5, GH = 9, TOP = 2;      // TOP = rows above cap height
  const CELL = GW + 1;                // atlas cell width (1px gutter)
  const ADV = 5, SPACE_ADV = 3;       // advance before spacing (+1 default)
  const LINE_H = 10;

  // Base glyphs, 7 rows each ('#' = pixel).
  const BASE = {
    'A': ['.###.', '##.##', '##.##', '#####', '##.##', '##.##', '##.##'],
    'B': ['####.', '##.##', '##.##', '####.', '##.##', '##.##', '####.'],
    'C': ['.####', '##...', '##...', '##...', '##...', '##...', '.####'],
    'D': ['####.', '##.##', '##.##', '##.##', '##.##', '##.##', '####.'],
    'E': ['#####', '##...', '##...', '####.', '##...', '##...', '#####'],
    'F': ['#####', '##...', '##...', '####.', '##...', '##...', '##...'],
    'G': ['.####', '##...', '##...', '##.##', '##.##', '##.##', '.####'],
    'H': ['##.##', '##.##', '##.##', '#####', '##.##', '##.##', '##.##'],
    'I': ['####.', '.##..', '.##..', '.##..', '.##..', '.##..', '####.'],
    'J': ['...##', '...##', '...##', '...##', '##.##', '##.##', '.###.'],
    'K': ['##.##', '##.##', '####.', '###..', '####.', '##.##', '##.##'],
    'L': ['##...', '##...', '##...', '##...', '##...', '##...', '#####'],
    'M': ['#...#', '##.##', '#####', '#####', '##.##', '##.##', '##.##'],
    'N': ['#...#', '##..#', '###.#', '#####', '#.###', '#..##', '#...#'],
    'O': ['.###.', '##.##', '##.##', '##.##', '##.##', '##.##', '.###.'],
    'P': ['####.', '##.##', '##.##', '####.', '##...', '##...', '##...'],
    'Q': ['.###.', '##.##', '##.##', '##.##', '##.##', '.####', '...##'],
    'R': ['####.', '##.##', '##.##', '####.', '##.##', '##.##', '##.##'],
    'S': ['.####', '##...', '##...', '.###.', '...##', '...##', '####.'],
    'T': ['#####', '.##..', '.##..', '.##..', '.##..', '.##..', '.##..'],
    'U': ['##.##', '##.##', '##.##', '##.##', '##.##', '##.##', '.###.'],
    'V': ['##.##', '##.##', '##.##', '##.##', '##.##', '.###.', '..#..'],
    'W': ['##.##', '##.##', '##.##', '#####', '#####', '##.##', '#...#'],
    'X': ['##.##', '##.##', '.###.', '..#..', '.###.', '##.##', '##.##'],
    'Y': ['##.##', '##.##', '##.##', '.###.', '.##..', '.##..', '.##..'],
    'Z': ['#####', '...##', '..##.', '.##..', '##...', '##...', '#####'],
    '0': ['.###.', '##.##', '##.##', '##.##', '##.##', '##.##', '.###.'],
    '1': ['.##..', '###..', '.##..', '.##..', '.##..', '.##..', '####.'],
    '2': ['.###.', '##.##', '...##', '..##.', '.##..', '##...', '#####'],
    '3': ['####.', '...##', '...##', '.###.', '...##', '...##', '####.'],
    '4': ['##.##', '##.##', '##.##', '#####', '...##', '...##', '...##'],
    '5': ['#####', '##...', '##...', '####.', '...##', '...##', '####.'],
    '6': ['.###.', '##...', '##...', '####.', '##.##', '##.##', '.###.'],
    '7': ['#####', '...##', '...##', '..##.', '.##..', '.##..', '.##..'],
    '8': ['.###.', '##.##', '##.##', '.###.', '##.##', '##.##', '.###.'],
    '9': ['.###.', '##.##', '##.##', '.####', '...##', '...##', '.###.'],
    ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
    '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
    ',': ['.....', '.....', '.....', '.....', '.##..', '.##..', '##...'],
    '!': ['.##..', '.##..', '.##..', '.##..', '.##..', '.....', '.##..'],
    '¡': ['.##..', '.....', '.##..', '.##..', '.##..', '.##..', '.##..'],
    '?': ['.###.', '##.##', '...##', '..##.', '.##..', '.....', '.##..'],
    '¿': ['..##.', '.....', '..##.', '.##..', '##...', '##.##', '.###.'],
    ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
    ';': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '##...'],
    '-': ['.....', '.....', '.....', '####.', '.....', '.....', '.....'],
    '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
    '/': ['...##', '...#.', '..##.', '..#..', '.##..', '.#...', '##...'],
    "'": ['.##..', '.##..', '.#...', '.....', '.....', '.....', '.....'],
    '"': ['##.##', '##.##', '#..#.', '.....', '.....', '.....', '.....'],
    '(': ['..##.', '.##..', '##...', '##...', '##...', '.##..', '..##.'],
    ')': ['.##..', '..##.', '...##', '...##', '...##', '..##.', '.##..'],
    '%': ['##..#', '##.##', '...#.', '..#..', '.#...', '##.##', '#..##'],
    '#': ['.#.#.', '#####', '.#.#.', '.#.#.', '#####', '.#.#.', '.....'],
    '*': ['.....', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '.....'],
    '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
    '_': ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
    '<': ['...##', '..##.', '.##..', '##...', '.##..', '..##.', '...##'],
    '>': ['##...', '.##..', '..##.', '...##', '..##.', '.##..', '##...'],
    '&': ['.##..', '##.#.', '##.#.', '.##..', '##.##', '##.#.', '.##.#'],
    '@': ['.###.', '#...#', '#.###', '#.#.#', '#.###', '#....', '.####'],
    '×': ['.....', '##.##', '.###.', '..#..', '.###.', '##.##', '.....'],
  };
  const NONE = ['.....', '.....'];
  const ACC = {
    acute: ['...##', '..##.'],
    diaer: ['##.##', '.....'],
    tilde: ['.##.#', '#.##.'],
  };
  const ACCENTED = {
    'Á': ['A', 'acute'], 'É': ['E', 'acute'], 'Í': ['I', 'acute'],
    'Ó': ['O', 'acute'], 'Ú': ['U', 'acute'], 'Ü': ['U', 'diaer'], 'Ñ': ['N', 'tilde'],
  };
  // Unknown char → small hollow box
  const UNKNOWN = ['.....', '.###.', '.#.#.', '.#.#.', '.#.#.', '.###.', '.....'];

  // Full 9-row glyph table
  const GLYPHS = {};
  for (const k in BASE) GLYPHS[k] = NONE.concat(BASE[k]);
  for (const k in ACCENTED) { const a = ACCENTED[k]; GLYPHS[k] = ACC[a[1]].concat(BASE[a[0]]); }
  GLYPHS['�'] = NONE.concat(UNKNOWN);

  const CHARS = Object.keys(GLYPHS);
  const INDEX = {};
  CHARS.forEach((c, i) => { INDEX[c] = i; });
  const UNK_I = INDEX['�'];

  function norm(c) {
    if (INDEX[c] !== undefined) return c;
    const u = c.toUpperCase();
    return (u.length === 1 && INDEX[u] !== undefined) ? u : null;
  }
  function glyphIndex(c) { const n = norm(c); return n === null ? UNK_I : INDEX[n]; }
  function isSpace(c) { return c === ' ' || c === '\t'; }

  // ---------- atlas cache (one canvas per color) ----------
  const atlases = {};
  function makeCanvas(w, h) {
    if (typeof OffscreenCanvas !== 'undefined') { try { return new OffscreenCanvas(w, h); } catch (e) { /* fallthrough */ } }
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }
  function atlas(color) {
    let a = atlases[color];
    if (a) return a;
    a = makeCanvas(CHARS.length * CELL, GH);
    const g = a.getContext('2d');
    g.fillStyle = color;
    for (let i = 0; i < CHARS.length; i++) {
      const rows = GLYPHS[CHARS[i]];
      for (let y = 0; y < GH; y++) {
        const r = rows[y];
        for (let x = 0; x < GW; x++) if (r.charCodeAt(x) === 35) g.fillRect(i * CELL + x, y, 1, 1);
      }
    }
    atlases[color] = a;
    return a;
  }

  // ---------- metrics ----------
  function charAdv(c, spacing) { return (isSpace(c) ? SPACE_ADV : ADV) + spacing; }
  function lineWidth(line, scale, spacing) {
    if (!line.length) return 0;
    let w = 0;
    for (const c of line) w += charAdv(c, spacing);
    return (w - spacing) * scale;
  }
  function measure(text, scale, spacing) {
    scale = scale || 1; spacing = spacing === undefined ? 1 : spacing;
    let m = 0;
    for (const l of String(text).split('\n')) m = Math.max(m, lineWidth(l, scale, spacing));
    return m;
  }
  function lineHeight(scale) { return LINE_H * (scale || 1); }

  function wrap(text, maxWidth, scale, spacing) {
    scale = scale || 1; spacing = spacing === undefined ? 1 : spacing;
    const out = [];
    for (const para of String(text).split('\n')) {
      if (!maxWidth || maxWidth <= 0) { out.push(para); continue; }
      const words = para.split(' ');
      let cur = '';
      for (let word of words) {
        // break words that are too long on their own
        while (lineWidth(word, scale, spacing) > maxWidth && word.length > 1) {
          if (cur) { out.push(cur); cur = ''; }
          let n = word.length - 1;
          while (n > 1 && lineWidth(word.slice(0, n), scale, spacing) > maxWidth) n--;
          out.push(word.slice(0, n));
          word = word.slice(n);
        }
        const cand = cur ? cur + ' ' + word : word;
        if (cur && lineWidth(cand, scale, spacing) > maxWidth) { out.push(cur); cur = word; }
        else cur = cand;
      }
      out.push(cur);
    }
    return out;
  }

  // ---------- drawing ----------
  function drawLines(ctx, lines, widths, x, y, scale, spacing, align, color) {
    const img = atlas(color);
    const gw = GW * scale, gh = GH * scale, top = TOP * scale, lh = LINE_H * scale;
    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      let cx = align === 'center' ? x - Math.floor(widths[li] / 2) : align === 'right' ? x - widths[li] : x;
      cx = Math.round(cx);
      const cy = Math.round(y + li * lh) - top;
      for (const c of line) {
        if (!isSpace(c)) ctx.drawImage(img, glyphIndex(c) * CELL, 0, GW, GH, cx, cy, gw, gh);
        cx += charAdv(c, spacing) * scale;
      }
    }
  }

  const DIRS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];

  const textCache = new Map();
  function draw(ctx, text, x, y, opts) {
    opts = opts || {};
    const color = opts.color || '#fff';
    const scale = Math.max(1, Math.round(opts.scale || 1));
    const align = opts.align || 'left';
    const spacing = opts.spacing === undefined ? 1 : opts.spacing;
    const outline = opts.outline || null, shadow = opts.shadow || null;
    text = text === undefined || text === null ? '' : String(text);
    const lines = opts.maxWidth ? wrap(text, opts.maxWidth, scale, spacing) : text.split('\n');
    const widths = lines.map(l => lineWidth(l, scale, spacing));
    const w = widths.length ? Math.max.apply(null, widths) : 0;
    const h = lines.length ? (lines.length - 1) * LINE_H * scale + 7 * scale : 0;
    if (!text.length) return { w: 0, h: 0 };

    ctx.imageSmoothingEnabled = false;
    // render each distinct (text, style) once into an offscreen canvas and blit it: an outlined line is 9 passes of
    // per-pixel fillRects, ~1 ms each on desktop, far too slow for low-end phones when a screen has dozens of them
    if (!opts.direct && HC.makeCanvas) {
      const key = text + '' + color + '|' + scale + '|' + align + '|' + spacing + '|' + outline + '|' + shadow + '|' + (opts.maxWidth || 0);
      let c = textCache.get(key);
      // room for the outline, the drop shadow, accents above the cap height and descenders below the baseline
      const pad = (outline ? scale : 0), up = TOP * scale + pad, ax = align === 'center' ? Math.floor(w / 2) : align === 'right' ? w : 0;
      if (!c) {
        if (textCache.size > 700) textCache.clear();
        c = HC.makeCanvas(w + pad * 2 + (shadow ? scale * 2 : 0) + 2, h + up + pad + GH * scale + (shadow ? scale * 2 : 0));
        draw(c.getContext('2d'), text, pad + ax, up, Object.assign({}, opts, { direct: true }));
        textCache.set(key, c);
      }
      ctx.drawImage(c, Math.round(x - ax) - pad, Math.round(y) - up);
      return { w: w, h: h };
    }
    if (shadow) {
      const s = scale;
      if (outline) for (const d of DIRS) drawLines(ctx, lines, widths, x + s + d[0] * s, y + s + d[1] * s, scale, spacing, align, shadow);
      drawLines(ctx, lines, widths, x + s, y + s, scale, spacing, align, shadow);
    }
    if (outline) for (const d of DIRS) drawLines(ctx, lines, widths, x + d[0] * scale, y + d[1] * scale, scale, spacing, align, outline);
    drawLines(ctx, lines, widths, x, y, scale, spacing, align, color);
    return { w: w, h: h };
  }

  HC.Font = {
    draw: draw,
    measure: (text, scale, spacing) => measure(text, scale || 1, spacing === undefined ? 1 : spacing),
    lineHeight: lineHeight,
    wrap: (text, maxWidth, scale, spacing) => wrap(text, maxWidth, scale || 1, spacing),
    has: (c) => norm(c) !== null,
    GLYPHS: GLYPHS,
  };
})(window.HC);

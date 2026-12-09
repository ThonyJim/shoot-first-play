/* SHOOT FIRST — AI opponent brains (medium / hard / ultra) with personalities */
window.HC = window.HC || {};
(function (HC) {
  const MOVES = ['rock', 'paper', 'scissors'];
  const IDX = { rock: 0, paper: 1, scissors: 2 };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const mv = (i) => MOVES[((i % 3) + 3) % 3];

  // counter(m) = the move that beats m. Order rock→paper→scissors: each beats the previous.
  function counter(m) { return mv(IDX[m] + 1); }
  function beats(a, b) { return IDX[a] === (IDX[b] + 1) % 3; }
  function outcome(a, b) { return a === b ? 0 : beats(a, b) ? 1 : -1; } // from a's view

  // English taunts (same order as each personality's Spanish list)
  const TAUNTS_EN = {"default": {"win": ["Read you!", "Point for me!", "Is that all?", "Too easy."], "lose": ["Beginner's luck.", "Well played...", "Won't happen again.", "Grr!"], "tie": ["Great minds...", "Again.", "Tie!", "Interesting..."]}, "novato": {"win": ["Wait, I WON?!", "Yes, yes, yes!", "Heh... luck?"], "lose": ["Oh no!", "My hands are shaking...", "Phew, so nervous."], "tie": ["Now what?", "So close!", "Uh... again?"]}, "artista": {"win": ["A masterpiece!", "Pure inspiration.", "Art always wins."], "lose": ["A smudge on the canvas.", "Nobody gets my art.", "Hmm, needs more color."], "tie": ["Same brush.", "A mirror... how poetic.", "Perfect symmetry."]}, "bolo": {"win": ["Saw it coming ages ago.", "Easy, kid.", "Patience and a steady hand.", "I let you believe."], "lose": ["Relax... it's all part of the plan.", "Uh-huh. I know you now.", "Don't rush."], "tie": ["We think alike, eh?", "Keep trying to read me.", "Hmm..."]}, "relojero": {"win": ["Precision.", "Tick, tock. Point.", "Calculated."], "lose": ["Acceptable deviation.", "Recalibrating.", "One second off."], "tie": ["Synchronized.", "Same tempo.", "Tick... tock..."]}, "laton": {"win": ["CLANG!", "Heavy metal!", "Iron fist."], "lose": ["Just a dent.", "Crrk!", "Need some oil..."], "tie": ["Clonk!", "Metal on metal.", "Tough as me."]}, "mark99": {"win": ["Target neutralized.", "Prediction correct.", "Efficiency: 99%."], "lose": ["Anomaly detected.", "Adjusting parameters.", "Improbable."], "tie": ["Null result.", "Retrying.", "Mirror pattern."]}, "titan": {"win": ["Kneel.", "None escape the Titan.", "Your will is breaking.", "Inevitable."], "lose": ["Interesting... go on.", "That only enrages me.", "Enjoy it. It will be your last."], "tie": ["You copy me. Useless.", "Not even a tie saves you.", "Again. For real this time."]}};
  // ---------- personalities ----------
  const P = {
    default: {
      think: [1.5, 6], rock: 0, fallback: 'random',
      taunts: {
        win: ['¡Te leí!', '¡Punto para mí!', '¿Eso es todo?', 'Demasiado fácil.'],
        lose: ['Suerte de principiante.', 'Bien jugado...', 'No volverá a pasar.', '¡Grr!'],
        tie: ['Pensamos igual.', 'Otra vez.', '¡Empate!', 'Interesante...'],
      },
    },
    novato: {
      think: [0.6, 2], rock: 0.18, fallback: 'random',
      taunts: {
        win: ['¡¿En serio gané?!', '¡Sí, sí, sí!', 'Je... ¿suerte?'],
        lose: ['¡Ay, no!', 'Me tiemblan las manos...', 'Uf, qué nervios.'],
        tie: ['¿Y ahora qué?', '¡Casi!', 'Eh... ¿otra?'],
      },
    },
    artista: {
      think: [1.5, 4.5], rock: 0, fallback: 'cycle',
      taunts: {
        win: ['¡Una obra maestra!', 'Pura inspiración.', 'El arte siempre gana.'],
        lose: ['Un borrón en el lienzo.', 'Nadie entiende mi arte.', 'Hmm, falta color.'],
        tie: ['Mismo pincel.', 'Un espejo... qué poético.', 'Simetría perfecta.'],
      },
    },
    bolo: {
      think: [5, 9], rock: 0, fallback: 'mind',
      taunts: {
        win: ['Lo vi venir hace rato.', 'Calma, mijo.', 'Paciencia y mano firme.', 'Te dejé creer.'],
        lose: ['Tranquilo... es parte del plan.', 'Ajá. Ya te conozco.', 'No corras.'],
        tie: ['Pensamos parecido, ¿eh?', 'Sigue intentando leerme.', 'Mmm...'],
      },
    },
    relojero: {
      think: [3.0, 3.3], rock: 0, fallback: 'random',
      taunts: {
        win: ['Precisión.', 'Tic, tac. Punto.', 'Calculado.'],
        lose: ['Desviación aceptable.', 'Recalibrando.', 'Error de un segundo.'],
        tie: ['Sincronizados.', 'Mismo compás.', 'Tic... tac...'],
      },
    },
    laton: {
      think: [2, 5], rock: 0.25, fallback: 'random',
      taunts: {
        win: ['¡CLANG!', '¡Metal pesado!', 'Puño de hierro.'],
        lose: ['Solo una abolladura.', '¡Crrk!', 'Necesito aceite...'],
        tie: ['¡Clonk!', 'Choque de metal.', 'Duro como yo.'],
      },
    },
    mark99: {
      think: [1, 2.5], rock: 0, fallback: 'random',
      taunts: {
        win: ['Objetivo neutralizado.', 'Predicción correcta.', 'Eficiencia: 99%.'],
        lose: ['Anomalía detectada.', 'Ajustando parámetros.', 'Improbable.'],
        tie: ['Resultado nulo.', 'Reintentando.', 'Patrón espejo.'],
      },
    },
    titan: {
      think: [2, 6], rock: 0, fallback: 'random',
      taunts: {
        win: ['Arrodíllate.', 'Nadie escapa del Titán.', 'Tu voluntad se quiebra.', 'Inevitable.'],
        lose: ['Interesante... sigue.', 'Eso solo me enfurece.', 'Disfrútalo. Será el último.'],
        tie: ['Me imitas. Inútil.', 'Ni el empate te salva.', 'Otra vez. Ahora en serio.'],
      },
    },
  };

  // ---------- tells: every rival leaks its move; how often the leak is TRUE defines the Tower curve ----------
  // honesty = P(tell shows the real move); bluff = P(it is a deliberate lie that counters the human's counter); rate = P(a tell appears)
  const TELLS = {
    novato: { kind: 'twitch', honesty: 0.85, rate: 0.9 },
    artista: { kind: 'spray', honesty: 0.75, rate: 0.8 },
    bolo: { kind: 'say', honesty: 0.55, bluff: 0.35, rate: 0.85 },
    relojero: { kind: 'watch', honesty: 0.65, rate: 0.8 },
    laton: { kind: 'creak', honesty: 0.7, rate: 0.8 },
    mark99: { kind: 'scan', honesty: 1, rate: 1 },
    titan: { kind: 'gem', honesty: 0.5, bluff: 0.15, rate: 0.8 },
    medium: { kind: 'glance', honesty: 0.75, rate: 0.7 },
    hard: { kind: 'glance', honesty: 0.6, rate: 0.6 },
    ultra: { kind: 'glance', honesty: 0.5, bluff: 0.1, rate: 0.5 },
  };

  function create(level, personality) {
    level = (level === 'hard' || level === 'ultra') ? level : 'medium';
    const pers = P[personality] || P.default;
    const H = [], A = [], R = [];   // human moves, ai moves, results (AI view)
    let cycleI = Math.floor(Math.random() * 3);

    // ----- personality-flavoured fallback (used wherever "random" is called for) -----
    function fallback() {
      if (pers.rock && Math.random() < pers.rock) return 'rock';
      if (pers.fallback === 'cycle' && Math.random() < 0.6) {
        // paper → scissors → rock
        const seq = ['paper', 'scissors', 'rock'];
        const m = seq[cycleI % 3]; cycleI++; return m;
      }
      if (pers.fallback === 'mind' && A.length && Math.random() < 0.4) {
        // second-level: expect the human to counter my last move, and beat that
        return counter(counter(A[A.length - 1]));
      }
      return pick(MOVES);
    }

    // ================= MEDIUM =================
    function chooseMedium() {
      if (!H.length) return Math.random() < 0.45 ? 'rock' : fallback();
      const last = R[R.length - 1], myLast = A[A.length - 1], hLast = H[H.length - 1];
      if (last === 'win' && Math.random() < 0.55) return myLast;            // win-stay
      if (last === 'lose' && Math.random() < 0.35) return counter(hLast);   // "beat what beat me"
      return fallback();
    }

    // ================= HARD =================
    function hardPredict() {
      const h = H.slice(-5), n = h.length;
      if (n < 2) return null;
      const a = n >= 1 ? h[n - 1] : null, b = n >= 2 ? h[n - 2] : null, c = n >= 3 ? h[n - 3] : null, d = n >= 4 ? h[n - 4] : null;
      if (n >= 3 && a === b && b === c) return a;                                   // AAA
      if (n >= 4 && a !== b && a === c && b === d) return b;                        // ABAB
      if (n >= 3) {                                                                 // cycle (either direction)
        const d1 = (IDX[b] - IDX[c] + 3) % 3, d2 = (IDX[a] - IDX[b] + 3) % 3;
        if (d1 === d2 && d1 !== 0) return mv(IDX[a] + d1);
      }
      // order-1 Markov over the window
      const cnt = [0, 0, 0];
      for (let i = 0; i < n - 1; i++) if (h[i] === a) cnt[IDX[h[i + 1]]]++;
      const max = Math.max(cnt[0], cnt[1], cnt[2]);
      if (max >= 2 && cnt.filter(v => v === max).length === 1) return MOVES[cnt.indexOf(max)];
      return null;
    }
    function chooseHard() {
      const p = hardPredict();
      if (p && Math.random() < 0.65) return counter(p);
      return fallback();
    }

    // ================= ULTRA =================
    // Base predictors guess the human's next move from history (H, A, R).
    function argmax3(c) {
      const m = Math.max(c[0], c[1], c[2]);
      if (m <= 0) return null;
      const ties = [0, 1, 2].filter(i => c[i] === m);
      return ties.length === 1 ? MOVES[ties[0]] : null;
    }
    const PREDICTORS = [
      function freq() {
        const c = [0, 0, 0];
        for (let i = 0; i < H.length; i++) c[IDX[H[i]]] += Math.pow(0.97, H.length - 1 - i);
        return argmax3(c);
      },
      function markov1() {
        const n = H.length; if (n < 2) return null;
        const c = [0, 0, 0], last = H[n - 1];
        for (let i = 0; i < n - 1; i++) if (H[i] === last) c[IDX[H[i + 1]]] += Math.pow(0.95, n - 2 - i);
        return argmax3(c);
      },
      function markov2() {
        const n = H.length; if (n < 3) return null;
        const c = [0, 0, 0], p1 = H[n - 2], p2 = H[n - 1];
        for (let i = 0; i < n - 2; i++) if (H[i] === p1 && H[i + 1] === p2) c[IDX[H[i + 2]]] += 1;
        return argmax3(c);
      },
      function shift() { // human's habitual shift from own last move (catches cycles)
        const n = H.length; if (n < 3) return null;
        const c = [0, 0, 0];
        for (let i = 1; i < n; i++) c[(IDX[H[i]] - IDX[H[i - 1]] + 3) % 3] += Math.pow(0.9, n - 1 - i);
        const m = Math.max(c[0], c[1], c[2]), s = c.indexOf(m);
        return mv(IDX[H[n - 1]] + s);
      },
      function reaction() { // shift after the human's own win / loss / tie (win-stay-lose-shift etc.)
        const n = H.length; if (n < 2) return null;
        const key = R[n - 1];          // AI view; same key space works
        const c = [0, 0, 0];
        for (let i = 1; i < n; i++) if (R[i - 1] === key) c[(IDX[H[i]] - IDX[H[i - 1]] + 3) % 3] += 1;
        const s = argmax3(c);
        if (s === null) return null;
        return mv(IDX[H[n - 1]] + IDX[s]);
      },
      function countersMe() { // human plays what beats my last move
        return A.length ? counter(A[A.length - 1]) : null;
      },
    ];
    // Each base predictor yields 3 strategies (rotations 0,1,2: plain, second-guess, triple-guess).
    const NS = PREDICTORS.length * 3;
    const scores = new Array(NS).fill(0);
    function strategies() {
      const out = new Array(NS).fill(null);
      for (let p = 0; p < PREDICTORS.length; p++) {
        const g = PREDICTORS[p]();
        if (!g) continue;
        for (let r = 0; r < 3; r++) out[p * 3 + r] = counter(mv(IDX[g] + r));
      }
      return out;
    }
    function chooseUltra(ctx) {
      const lead = (ctx.myScore || 0) - (ctx.oppScore || 0);
      const randomness = lead >= 2 ? 0.45 : 0.15;
      if (!H.length || Math.random() < randomness) return fallback();
      const strat = strategies();
      let best = -1, bestS = 0.3; // need some evidence before trusting a strategy
      for (let i = 0; i < NS; i++) if (strat[i] && scores[i] > bestS) { bestS = scores[i]; best = i; }
      return best >= 0 ? strat[best] : fallback();
    }

    // human next-move distribution: order-1 Markov with Laplace smoothing (falls back to frequency)
    function humanDist() {
      const n = H.length, c = [1, 1, 1];
      if (n >= 3) { const last = H[n - 1]; for (let i = 0; i < n - 1; i++) if (H[i] === last) c[IDX[H[i + 1]]] += 1.5; }
      for (let i = 0; i < n; i++) c[IDX[H[i]]] += 0.5 * Math.pow(0.9, n - 1 - i);
      const t = c[0] + c[1] + c[2]; return c.map(v => v / t);
    }
    const tellLog = [];   // { move, real, honest } per round with a tell
    let lastPred = null;

    // ================= public brain =================
    const brain = {
      level: level,
      personality: personality || null,
      history: { human: H, ai: A, results: R },
      choose(ctx) {
        ctx = ctx || {};
        if (personality === 'mark99') {   // plays exactly what its scan says: counter of its top prediction
          const d = humanDist(), i = d.indexOf(Math.max(...d)); lastPred = { move: MOVES[i], pct: Math.round(d[i] * 100) };
          if (H.length >= 2 && Math.random() < 0.8) return counter(lastPred.move);
          return fallback();
        }
        if (level === 'ultra') return chooseUltra(ctx);
        if (level === 'hard') return chooseHard(ctx);
        return chooseMedium(ctx);
      },
      observe(humanMove, aiMove, result) {
        if (IDX[humanMove] === undefined || IDX[aiMove] === undefined) return;
        if (level === 'ultra') {
          const strat = strategies(); // what each strategy would have played this round
          for (let i = 0; i < NS; i++) {
            scores[i] *= 0.85;
            if (strat[i]) scores[i] += outcome(strat[i], humanMove);
          }
        }
        H.push(humanMove); A.push(aiMove);
        R.push(result || (['tie', 'win', 'lose'][(outcome(aiMove, humanMove) + 3) % 3]));
      },
      // tell for this round: { kind, move, honest } or null.  Mark-99: { kind:'scan', predict, pct } (always honest).
      hint(aiMove) {
        const T = TELLS[personality] || TELLS[level] || TELLS.medium;
        if (Math.random() > T.rate) return null;
        if (T.kind === 'scan') {
          const p = lastPred || { move: pick(MOVES), pct: 34 };
          const h = { kind: 'scan', predict: p.move, pct: p.pct, move: aiMove, honest: true }; tellLog.push(h); return h;
        }
        let move = aiMove, honest = true;
        if (Math.random() > T.honesty) {
          honest = false;
          // a bluff shows the move whose counter loses to aiMove (baits the human); otherwise a random other move
          const bait = MOVES.find(m => counter(m) !== aiMove && m !== aiMove && beats(aiMove, counter(m)));
          move = (T.bluff && Math.random() < T.bluff / (1 - T.honesty) && bait) ? bait : pick(MOVES.filter(m => m !== aiMove));
        }
        const h = { kind: T.kind, move, honest, honesty: T.honesty }; tellLog.push(h); return h;
      },
      // post-match "reading report" numbers
      report() {
        const n = H.length, out = { rounds: n };
        let decided = 0, aiWins = 0; R.forEach(r => { if (r !== 'tie') { decided++; if (r === 'win') aiWins++; } });
        out.decided = decided; out.aiWins = aiWins;
        const c = [0, 0, 0]; H.forEach(m => c[IDX[m]]++); const fi = c.indexOf(Math.max(...c)); out.fav = MOVES[fi]; out.favPct = n ? Math.round(c[fi] / n * 100) : 0;
        let ws = 0, wn = 0, ls = 0, ln = 0;   // human win-stay / lose-shift (R is AI view)
        for (let i = 1; i < n; i++) { if (R[i - 1] === 'lose') { wn++; if (H[i] === H[i - 1]) ws++; } if (R[i - 1] === 'win') { ln++; if (H[i] !== H[i - 1]) ls++; } }
        out.winStay = wn >= 2 ? Math.round(ws / wn * 100) : null; out.loseShift = ln >= 2 ? Math.round(ls / ln * 100) : null;
        out.tells = tellLog.length; out.honestTells = tellLog.filter(t => t.honest).length;
        return out;
      },
      thinkTime() { return rnd(pers.think[0], pers.think[1]); },
      taunt(event) {
        const en = HC.Save && HC.Save.data.settings.lang === 'en', key = Object.keys(P).find(k => P[k] === pers);
        const list = (en && TAUNTS_EN[key] && TAUNTS_EN[key][event]) || pers.taunts[event];
        if (!list || Math.random() < 0.5) return null;
        return pick(list);
      },
      reset() { H.length = 0; A.length = 0; R.length = 0; scores.fill(0); tellLog.length = 0; },
    };
    return brain;
  }

  HC.AI = { MOVES: MOVES, beats: beats, counter: counter, create: create, PERSONALITIES: P, TELLS: TELLS };
})(window.HC);

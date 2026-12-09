/* SHOOT FIRST — online rooms by one-time code (WebRTC data channel via PeerJS; signaling on the free PeerJS cloud).
 *
 * A host opens a room: it gets a 6-character code, valid for 10 minutes and for ONE guest (the code dies once
 * someone joins). The guest types the code (or opens the invite link ?sala=CODE) and the two browsers talk
 * peer-to-peer. Moves use commit-reveal: each side first sends a hash of (move + secret nonce), and only reveals
 * the move once both hashes are in, so nobody can wait for the other's move and counter it.
 */
window.HC = window.HC || {};
(function (HC) {
  const PREFIX = 'shootfirst-v1-';
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';          // no 0/O, 1/I: easy to read aloud
  const CODE_LEN = 6, CODE_TTL = 10 * 60, PING_EVERY = 2, DEAD_AFTER = 10;

  const rnd = (n) => { const a = new Uint32Array(n); (window.crypto || window.msCrypto).getRandomValues(a); return a; };
  const makeCode = () => Array.from(rnd(CODE_LEN), v => ALPHA[v % ALPHA.length]).join('');
  const cleanCode = (s) => String(s || '').toUpperCase().split('').filter(ch => ALPHA.includes(ch)).join('').slice(0, CODE_LEN);
  // FNV-1a over the string, two seeds -> 64-bit hex. Not cryptographic, but the 64-bit random nonce makes guessing
  // the committed move from the hash impractical within a 20 s turn.
  function hash(str) {
    let h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0x5bd1e995;
    for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 ^ c, 2246822519) >>> 0; }
    return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
  }

  const listeners = {};
  const Net = HC.Net = {
    state: 'idle',            // idle | hosting | joining | connected | closed | error
    role: null, code: null, error: null, expiresAt: 0, peer: null, conn: null,
    remote: null,             // { cos, name } from the other side's hello
    inbox: {},                // 'lock:g:r' / 'reveal:g:r' -> message
    lastSeen: 0, _ping: null,
    available() { return typeof window.Peer === 'function'; },
    cleanCode, CODE_LEN, ALPHA,
    on(type, fn) { (listeners[type] = listeners[type] || []).push(fn); return () => Net.off(type, fn); },
    off(type, fn) { const l = listeners[type]; if (l) { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); } },
    emit(type, msg) { (listeners[type] || []).slice().forEach(fn => { try { fn(msg); } catch (e) { console.error(e); } }); },

    /** open a room; resolves with the code once the signaling server accepted it */
    host() {
      this.leave(true);
      return new Promise((resolve, reject) => {
        const tryOpen = (attempt) => {
          const code = makeCode();
          const peer = new window.Peer(PREFIX + code, { debug: 0 });
          this.peer = peer; this.role = 'host'; this.state = 'hosting'; this.code = code; this.error = null;
          peer.on('open', () => { this.expiresAt = Date.now() + CODE_TTL * 1000; resolve(code); });
          peer.on('connection', (conn) => {
            if (this.conn || Date.now() > this.expiresAt) { conn.on('open', () => { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 300); }); return; }
            this.attach(conn);
          });
          peer.on('error', (e) => {
            if (e.type === 'unavailable-id' && attempt < 4) { peer.destroy(); tryOpen(attempt + 1); return; }
            this.fail(e); reject(e);
          });
          peer.on('disconnected', () => { if (this.state === 'hosting' && !peer.destroyed) try { peer.reconnect(); } catch (e) { /* ignore */ } });
        };
        tryOpen(0);
      });
    },
    /** join a room by code; resolves when the data channel is open */
    join(code) {
      this.leave(true);
      code = cleanCode(code);
      return new Promise((resolve, reject) => {
        if (code.length !== CODE_LEN) { const e = { type: 'bad-code' }; this.fail(e); reject(e); return; }
        const peer = new window.Peer({ debug: 0 });
        this.peer = peer; this.role = 'guest'; this.state = 'joining'; this.code = code; this.error = null;
        let timer = setTimeout(() => { if (this.state === 'joining') { const e = { type: 'timeout' }; this.fail(e); reject(e); } }, 15000);
        peer.on('open', () => {
          const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
          this.attach(conn, () => { clearTimeout(timer); resolve(); });
        });
        peer.on('error', (e) => { clearTimeout(timer); this.fail(e.type === 'peer-unavailable' ? { type: 'no-room' } : e); reject(e); });
      });
    },
    attach(conn, onOpen) {
      this.conn = conn;
      conn.on('open', () => {
        this.state = 'connected'; this.lastSeen = performance.now() / 1000;
        // the code is single-use: once someone is in, stop listening for new guests
        if (this.role === 'host' && this.peer) try { this.peer.disconnect(); } catch (e) { /* ignore */ }
        clearInterval(this._ping);
        this._ping = setInterval(() => {
          if (this.state !== 'connected') return;
          this.send('ping');
          if (performance.now() / 1000 - this.lastSeen > DEAD_AFTER) this.drop('timeout');
        }, PING_EVERY * 1000);
        this.send('hello', { v: 1, cos: Net.packCos(HC.Save.data.cos), lang: HC.Save.data.settings.lang });
        onOpen && onOpen();
        this.emit('open');
      });
      conn.on('data', (m) => this.receive(m));
      conn.on('close', () => this.drop('closed'));
      conn.on('error', () => this.drop('error'));
    },
    receive(m) {
      if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
      this.lastSeen = performance.now() / 1000;
      if (m.t === 'ping') return;
      if (m.t === 'full') { this.fail({ type: 'full' }); return; }
      if (m.t === 'hello') this.remote = { cos: Net.unpackCos(m.cos) };
      if (m.t === 'lock' || m.t === 'reveal') this.inbox[m.t + ':' + (m.g | 0) + ':' + (m.r | 0)] = m;
      if (m.t === 'bye') { this.drop('left'); return; }
      this.emit(m.t, m);
    },
    send(t, data) { if (this.conn && this.conn.open) try { this.conn.send(Object.assign({ t }, data || {})); } catch (e) { /* ignore */ } },
    take(t, g, r) { return this.inbox[t + ':' + g + ':' + r] || null; },
    drop(reason) {
      if (this.state === 'closed' || this.state === 'idle') return;
      this.state = 'closed'; this.error = { type: reason };
      clearInterval(this._ping);
      this.emit('close', { reason });
    },
    fail(e) { this.state = 'error'; this.error = e || { type: 'error' }; clearInterval(this._ping); this.emit('error', this.error); },
    /** leave the room (tells the other side) and free the code */
    leave(silent) {
      if (this.conn && this.conn.open && !silent) this.send('bye');
      clearInterval(this._ping);
      const c = this.conn, p = this.peer;
      this.conn = null; this.peer = null; this.remote = null; this.inbox = {};
      setTimeout(() => { try { c && c.close(); } catch (e) { /* ignore */ } try { p && p.destroy(); } catch (e) { /* ignore */ } }, silent ? 0 : 200);
      this.state = 'idle'; this.role = null; this.code = null; this.error = null; this.expiresAt = 0;
    },
    secondsLeft() { return Math.max(0, Math.ceil((this.expiresAt - Date.now()) / 1000)); },
    inviteLink() { return location.origin + location.pathname + '?sala=' + (this.code || ''); },

    // ---------- commit-reveal for one move ----------
    commit(move) { const nonce = Array.from(rnd(2), v => v.toString(16).padStart(8, '0')).join(''); return { move, nonce, h: hash(move + ':' + nonce) }; },
    verify(lock, reveal) { return !!lock && !!reveal && ['rock', 'paper', 'scissors'].includes(reveal.m) && hash(reveal.m + ':' + reveal.n) === lock.h; },

    // ---------- cosmetics over the wire (validated: only known ids reach the renderer) ----------
    packCos(c) { return Object.assign({}, c, { tattoo: c.tattoo ? Array.from(c.tattoo) : null }); },
    unpackCos(c) {
      c = c && typeof c === 'object' ? c : {};
      const ok = (cat, id) => HC.CATALOG[cat] && HC.CATALOG[cat].some(it => it.id === id) ? id : undefined;
      const nails = c.nails && typeof c.nails === 'object' && HC.CATALOG.nails.some(it => JSON.stringify(it.v) === JSON.stringify(c.nails)) ? c.nails : { style: 'natural' };
      const out = {
        base: ok('base', c.base) || 'standard', tone: ok('tone', c.tone) || 'natural', wrist: ok('wrist', c.wrist) || 'none', nails,
        ring: ok('ring', c.ring) || 'none', bracelet: ok('bracelet', c.bracelet) || 'none', sleeve: ok('sleeve', c.sleeve) || 'none', trail: ok('trail', c.trail) || 'none',
        tattoo: null,
      };
      if (Array.isArray(c.tattoo) && c.tattoo.length === 256) out.tattoo = Uint8Array.from(c.tattoo, v => (v | 0) >= 0 && (v | 0) < (HC.INKS ? HC.INKS.length : 16) ? v | 0 : 0);
      return out;
    },
  };
  // a room code in the URL (?sala=ABC123) opens the join screen straight away
  try { const q = new URLSearchParams(location.search).get('sala'); if (q) HC.pendingRoom = cleanCode(q); } catch (e) { /* ignore */ }
  window.addEventListener('beforeunload', () => { if (Net.conn) Net.send('bye'); });
})(window.HC);

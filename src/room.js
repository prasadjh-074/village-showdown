import {
  address,
  Duel,
  goals,
  isCode,
  lines,
  nonce,
  proof,
  randomCode,
  validProfile,
  validToken,
} from './duel.js';
import { TARGET } from './match.js';

const embedded = globalThis.self !== globalThis.top;
const storageKey = 'village-room-v3' + (embedded ? '-frame' : '');
const timeout = 18000;
const grace = 90000;
const maxPacket = 4096;
const profile = ({ name, skin }) => ({ name, skin });
const help = {
  unsupported: 'This browser can’t open a game connection. Try a current browser.',
  missing: 'Room not found. Check the code and ask the host to keep the game open.',
  busy: 'That table already has two players. Try another team code.',
  network: 'Couldn’t reach the room service. Check your connection and try again.',
  firewall: 'Couldn’t connect to your friend. Check both networks and try again.',
  invalid: 'The game could not verify a move. Please make a new room.',
  ended: 'Your friend left the room.',
  closed: 'The host closed this room.',
  mismatch: 'These games use different rules. Open the same version and try again.',
  paused: 'Still disconnected. Keep both games open and retry.',
};

function removeSave() {
  try {
    sessionStorage.removeItem(storageKey);
  } catch {}
}

export function resumeRoom(fromCache = false) {
  try {
    // A newly opened tab may inherit a copy of its opener's session storage.
    // Only restore on an actual reload or history traversal.
    // Reloading an embedding page can report a fresh navigation in its frame.
    if (
      !fromCache &&
      !embedded &&
      !['reload', 'back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type)
    )
      return null;
    const save = JSON.parse(sessionStorage.getItem(storageKey));
    if (
      save &&
      Date.now() - save.saved < grace &&
      isCode(save.code) &&
      validToken(save.token) &&
      validProfile(save.me) &&
      (!save.friend || validProfile(save.friend)) &&
      (save.seat === 0 || save.seat === 1) &&
      goals.includes(save.goal)
    )
      return save;
  } catch {}
  return null;
}

export class Room {
  constructor({ me, code, goal = TARGET, save, Peer }, update, react) {
    this.Peer = Peer;
    this.update = update;
    this.react = react;
    this.me = save?.me ?? profile(me);
    this.seat = save?.seat ?? (code ? 1 : 0);
    this.code = save?.code ?? (code || randomCode());
    this.token = save?.token ?? nonce();
    this.rival = save?.rival ?? null;
    this.friend = save?.friend ?? null;
    this.duel = new Duel(this.code, this.seat, save?.goal ?? goal, save?.state);
    this.offset = save?.offset ?? 0;
    this.ping = null;
    this.link = 'connecting';
    this.error = '';
    this.restoring = !!save;
    this.closed = false;
    this.dial = 0;
    this.collisions = 0;
    this.lastLine = 0;
    this.lastReceived = 0;
    this.peer = null;
    this.channel = null;
    this.handshakes = new Set();
  }
  get paired() {
    return this.link === 'paired';
  }
  get clock() {
    return Date.now() + this.offset;
  }
  start() {
    if (!globalThis.RTCPeerConnection) return this.fail('unsupported');
    this.until = Date.now() + grace;
    this.tickId = setInterval(() => this.tick(), 1000);
    this.connect();
  }
  persist() {
    if (this.closed) return;
    try {
      const { me, seat, code, token, rival, friend, offset } = this;
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({
          me,
          seat,
          code,
          token,
          rival,
          friend,
          offset,
          state: this.duel.state,
          goal: this.duel.goal,
          saved: Date.now(),
        }),
      );
    } catch {} // Strict storage settings still permit a live match.
  }
  publish() {
    this.persist();
    this.update();
  }
  connect() {
    if (this.closed || this.peer) return;
    this.dial = Date.now();
    let peer;
    try {
      peer = this.peer = new this.Peer(this.seat ? 'vs-player-' + nonce() : address(this.code), {
        debug: 0,
        secure: true,
      });
    } catch {
      return this.fail('unsupported');
    }
    const current = () => this.peer === peer && !this.closed;
    peer.on('open', () => {
      if (!current()) return;
      if (this.seat) {
        try {
          const conn = peer.connect(address(this.code), { reliable: true, serialization: 'json' });
          if (!conn) return this.lost('network');
          this.watch(conn, true);
        } catch {
          this.lost('network');
        }
      } else {
        if (!this.friend) {
          this.link = 'waiting';
          this.restoring = false;
          this.until = Infinity;
          this.publish();
        }
      }
    });
    peer.on('connection', (conn) => {
      if (!current() || this.seat || conn.serialization !== 'json') return conn.close();
      this.watch(conn, false);
    });
    peer.on('call', (call) => call.close());
    peer.on('disconnected', () => {
      if (current() && !this.channel?.open) this.lost('network');
    });
    peer.on('error', (err) => {
      if (!current() || this.channel?.open) return;
      if (
        err.type === 'unavailable-id' &&
        !this.seat &&
        !this.restoring &&
        !this.friend &&
        this.link === 'connecting' &&
        ++this.collisions <= 3
      ) {
        this.drop();
        this.code = randomCode();
        this.duel = new Duel(this.code, this.seat, this.duel.goal);
        this.connect();
        return;
      }
      if (err.type === 'peer-unavailable') return this.lost('missing');
      if (err.type === 'browser-incompatible') return this.fail('unsupported');
      this.lost(err.type === 'webrtc' ? 'firewall' : 'network');
    });
  }
  watch(conn, joining) {
    const peer = this.peer;
    const live = () => !this.closed && this.peer === peer;
    let accepted = false;
    let began;
    const timer = setTimeout(() => {
      this.handshakes.delete(timer);
      if (!accepted) conn.close();
    }, timeout);
    this.handshakes.add(timer);
    const clearHandshake = () => {
      clearTimeout(timer);
      this.handshakes.delete(timer);
    };
    const reject = (reason) => {
      try {
        if (conn.open) conn.send({ kind: 'reject', reason });
      } catch {}
      setTimeout(() => conn.close(), 350);
    };
    conn.on('open', () => {
      if (!live()) return conn.close();
      if (joining) {
        began = Date.now();
        conn.send({
          kind: 'join',
          token: this.token,
          key: proof(this.code, this.seat, this.token),
          who: this.me,
          rx: this.duel.state.rx,
        });
      }
    });
    conn.on('data', (msg) => {
      if (!live()) return;
      if (!msg || typeof msg !== 'object' || JSON.stringify(msg).length > maxPacket) return conn.close();
      if (accepted) {
        if (this.channel === conn) this.receive(msg);
        return;
      }
      if (joining && msg.kind === 'reject')
        return this.fail(msg.reason === 'busy' ? 'busy' : 'mismatch');
      if (
        msg.kind !== (joining ? 'welcome' : 'join') ||
        !validProfile(msg.who) ||
        !validToken(msg.token) ||
        msg.key !== proof(this.code, 1 - this.seat, msg.token)
      ) {
        if (joining) this.fail('mismatch');
        else reject('mismatch');
        return;
      }
      if (this.rival && this.rival !== msg.token) {
        if (joining) this.fail('closed');
        else reject('busy');
        return;
      }
      // A reloaded guest can finish dialing before ICE notices the old tab
      // closed. Only the original seat token can replace that connection.
      if (this.channel) {
        const old = this.channel;
        this.channel = null;
        this.lastSent = 0;
        old.close();
      }
      if (joining) {
        if (
          !goals.includes(msg.goal) ||
          !Number.isSafeInteger(msg.clock) ||
          (this.rival && this.duel.goal !== msg.goal)
        )
          return this.fail('mismatch');
        this.duel.goal = msg.goal;
        this.sync(began, msg.clock);
      }
      if (!this.duel.ack(msg.rx)) {
        if (joining) this.fail('invalid');
        else reject('mismatch');
        return;
      }
      accepted = true;
      clearHandshake();
      this.channel = conn;
      this.friend = profile(msg.who);
      this.rival = msg.token;
      this.link = 'paired';
      this.restoring = false;
      this.lastSeen = Date.now();
      this.lastPing = 0;
      this.error = '';
      this.until = Infinity;
      if (!joining)
        this.send({
          kind: 'welcome',
          token: this.token,
          key: proof(this.code, this.seat, this.token),
          who: this.me,
          goal: this.duel.goal,
          rx: this.duel.state.rx,
          clock: Date.now(),
        });
      this.flush();
      this.pulse();
    });
    const end = () => {
      clearHandshake();
      if (live() && (this.channel === conn || (!accepted && joining))) this.lost('firewall');
    };
    conn.on('close', end);
    conn.on('error', end);
  }
  send(msg) {
    if (!this.paired) return;
    try {
      if (!this.channel?.open) throw Error('Closed');
      this.channel.send(msg);
    } catch {
      this.lost('network');
    }
  }
  sync(sent, clock) {
    const time = Date.now(),
      rtt = time - sent;
    if (!Number.isFinite(rtt) || rtt < 0 || rtt > timeout || !Number.isSafeInteger(clock)) return;
    // Use the lowest-latency exchange to avoid jitter during a countdown.
    if (this.ping === null || rtt <= this.ping) this.offset = Math.round(clock + rtt / 2 - time);
    this.ping = this.ping === null ? rtt : Math.min(this.ping, rtt);
  }
  pulse() {
    this.lastPing = Date.now();
    this.send({ kind: 'ping', time: this.lastPing });
  }
  receive(msg) {
    this.lastSeen = Date.now();
    switch (msg.kind) {
      case 'ping':
        this.send({ kind: 'pong', time: msg.time, clock: Date.now() });
        break;
      case 'pong':
        if (msg.time === this.lastPing) {
          if (this.seat) this.sync(msg.time, msg.clock);
          else this.ping = Date.now() - msg.time;
        }
        break;
      case 'ack':
        if (!this.duel.ack(msg.rx)) return this.fail('invalid');
        this.persist();
        break;
      case 'action': {
        const action = msg.action;
        if (
          action?.kind === 'go' &&
          (!Number.isSafeInteger(action.value) || action.value > this.clock + 3000)
        )
          return this.fail('invalid');
        if (!this.duel.receive(action)) return this.fail('invalid');
        this.flush();
        this.send({ kind: 'ack', rx: this.duel.state.rx });
        break;
      }
      case 'line':
        if (Number.isInteger(msg.id) && lines[msg.id] && Date.now() - this.lastReceived > 1600) {
          this.lastReceived = Date.now();
          this.react(lines[msg.id]);
        }
        break;
      case 'leave':
        this.fail(this.seat ? 'closed' : 'ended');
        break;
      case 'invalid':
        this.fail('invalid', false);
        break;
    }
  }
  flush() {
    this.duel.progress(this.clock);
    this.publish();
    // Only resend unacknowledged packets on connection recovery.
    for (const action of this.duel.state.pending) {
      if (action.id > (this.lastSent || 0)) {
        this.send({ kind: 'action', action });
        if (this.paired) this.lastSent = action.id;
      }
    }
  }
  ready() {
    if (!this.paired || !this.duel.submit('ready')) return false;
    this.flush();
    return true;
  }
  play(move) {
    if (!this.paired || !this.duel.choose(move, this.clock)) return false;
    this.flush();
    return true;
  }
  rematch() {
    if (!this.paired || !this.duel.submit('again')) return false;
    this.flush();
    return true;
  }
  say(id) {
    if (!this.paired || !Number.isInteger(id) || !lines[id] || Date.now() - this.lastLine <= 2000)
      return false;
    this.lastLine = Date.now();
    this.send({ kind: 'line', id });
    return true;
  }
  tick() {
    if (this.closed) return;
    const now = Date.now();
    if (this.paired) {
      if (now - this.lastSeen > timeout) return this.lost('network');
      if (now - this.lastPing > 3500) this.pulse();
    } else if (this.link === 'retry' || this.link === 'connecting') {
      if (now > this.until) return this.pause();
      if (!this.peer && now - this.dial > 2150) this.connect();
      else if (this.peer && now - this.dial > timeout && !(this.peer.open && !this.seat))
        this.lost('firewall');
    }
  }
  drop() {
    for (const timer of this.handshakes) clearTimeout(timer);
    this.handshakes.clear();
    const peer = this.peer;
    this.peer = null;
    this.channel = null;
    this.lastSent = 0;
    this.ping = null;
    peer?.destroy();
  }
  lost(reason) {
    if (this.closed) return;
    if (this.link === 'connecting' && !this.restoring && !this.rival) return this.fail(reason);
    if (this.link !== 'retry') this.until = Date.now() + grace;
    this.link = 'retry';
    this.error = '';
    this.dial = Date.now();
    // Keep a healthy room address available while the guest redials.
    if (!this.seat && this.peer?.open && this.rival && !this.peer.disconnected && reason !== 'missing') {
      const old = this.channel;
      this.channel = null;
      this.lastSent = 0;
      this.ping = null;
      old?.close();
    } else this.drop();
    this.publish();
  }
  pause() {
    this.link = 'paused';
    this.error = help.paused;
    this.drop();
    this.publish();
  }
  retry() {
    if (this.link !== 'paused' && this.link !== 'retry') return;
    this.until = Date.now() + grace;
    this.link = 'retry';
    this.error = '';
    this.drop();
    this.publish();
    this.connect();
  }
  fail(reason, notify = true) {
    if (this.closed) return;
    if (reason === 'invalid' && notify && this.channel?.open) this.channel.send({ kind: 'invalid' });
    this.error = help[reason] || help.network;
    this.link = this.friend ? 'ended' : 'error';
    this.stop(false);
    this.update();
  }
  stop(preserve = false, notify = false) {
    if (this.closed) return;
    if (preserve) this.persist();
    else removeSave();
    if (notify && this.channel?.open)
      try {
        this.channel.send({ kind: 'leave' });
      } catch {}
    this.closed = true;
    clearInterval(this.tickId);
    if (notify || this.link === 'ended') setTimeout(() => this.drop(), 300);
    else this.drop();
  }
}

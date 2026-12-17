import { outfits } from './outfits.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { MOVES, TARGET, outcome } from './match.js';

// Both browsers keep their own copy of the rules. The host only directs the clock.
// No message can set a score, choose for the other seat, or change a locked pick.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const goals = [3, TARGET, 7];
export const lines = ['Good luck!', 'Nice one!', 'So close!', 'Great minds!', 'Good game!', 'One more?'];
export const skins = outfits.map((o) => o.name);
export const codeSize = 6;
export const normalize = (value) => String(value).replace(/[\s-]/g, '').toUpperCase();
export const isCode = (value) =>
  typeof value === 'string' &&
  value.length === codeSize &&
  [...value].every((c) => alphabet.includes(c));
export const randomCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(codeSize)),
    (n) => alphabet[n % alphabet.length],
  ).join('');
export const nonce = () => bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
const digest = (...parts) => bytesToHex(sha256(utf8ToBytes(JSON.stringify(parts))));
export const address = (code) => 'vs3-' + digest('room', code).slice(0, 36);
export const proof = (code, side, token) => digest('seat', code, side, token);
export const validProfile = (p) =>
  !!p &&
  typeof p.name === 'string' &&
  /^[a-zA-Z0-9_-]{1,8}$/.test(p.name) &&
  Number.isInteger(p.skin) &&
  !!skins[p.skin];
export const validToken = (value) => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value);
export const validMove = (move) => Number.isInteger(move) && !!MOVES[move];
export const seal = (code, seat, game, turn, move, salt) =>
  digest('move', code, seat, game, turn, move, salt);
export const delay = 380;
const step = 325,
  count = 3 * step,
  resultTime = count + 260;
export const duration = resultTime + 1500;
const both = (pair) => Boolean(pair[0] && pair[1]);

function fresh(game = 1) {
  return {
    game,
    turn: 1,
    score: [0, 0],
    history: [],
    replay: null,
    done: false,
    votes: [false, false],
    locks: [null, null],
    opens: [null, null],
    secret: null,
  };
}

export class Duel {
  constructor(code, seat, goal = TARGET, save) {
    if (!isCode(code) || !goals.includes(goal) || ![0, 1].includes(seat))
      throw Error('Invalid settings');
    this.code = code;
    this.seat = seat;
    this.goal = goal;
    this.state = save || { ...fresh(), ready: [false, false], wins: [0, 0], tx: 0, rx: 0, pending: [] };
  }
  get started() {
    return both(this.state.ready);
  }
  // Keep unacknowledged commands across a reconnect. Replaying one never scores twice.
  ack(number) {
    const s = this.state;
    if (!Number.isSafeInteger(number) || number < 0 || number > s.tx) return false;
    s.pending = s.pending.filter((c) => c.id > number);
    return true;
  }
  submit(kind, value) {
    const s = this.state;
    const action = { id: s.tx + 1, game: s.game, turn: s.turn, kind, value };
    if (!this.apply(this.seat, action)) return false;
    s.tx++;
    s.pending.push(action);
    return true;
  }
  receive(action) {
    const s = this.state;
    if (!action || !Number.isSafeInteger(action.id) || action.id < 1) return false;
    if (action.id <= s.rx) return true;
    if (action.id !== s.rx + 1 || !this.apply(1 - this.seat, action)) return false;
    s.rx++;
    return true;
  }
  choose(move, clock) {
    const s = this.state;
    if (!validMove(move) || !this.canPick(clock)) return false;
    const salt = nonce();
    const lock = seal(this.code, this.seat, s.game, s.turn, move, salt);
    if (!this.submit('lock', lock)) return false;
    s.secret = { move, salt };
    return true;
  }
  canPick(clock) {
    const s = this.state;
    return (
      this.started && !s.done && !s.locks[this.seat] && (!s.replay || clock >= s.replay.at + duration)
    );
  }
  // Only release a secret once both salted commitments have arrived locally.
  progress(clock) {
    const s = this.state;
    if (both(s.locks) && !s.opens[this.seat] && s.secret) this.submit('show', s.secret);
    if (!this.seat && both(s.opens)) this.submit('go', Math.round(clock + delay));
  }
  apply(side, action) {
    const s = this.state;
    const { kind, game, turn, value } = action;
    if (game !== s.game || turn !== s.turn) return false;
    if (!this.started) {
      if (kind !== 'ready' || s.ready[side]) return false;
      s.ready[side] = true;
      return true;
    }
    if (s.done) {
      if (kind !== 'again' || s.votes[side]) return false;
      s.votes[side] = true;
      if (both(s.votes)) Object.assign(s, fresh(s.game + 1));
      return true;
    }
    if (kind === 'lock') {
      if (s.locks[side] || typeof value !== 'string' || !/^[0-9a-f]{64}$/.test(value)) return false;
      s.locks[side] = value;
      return true;
    }
    if (kind === 'show') {
      if (!both(s.locks) || s.opens[side] || !validMove(value?.move) || !validToken(value?.salt))
        return false;
      if (seal(this.code, side, game, turn, value.move, value.salt) !== s.locks[side]) return false;
      s.opens[side] = { move: value.move, salt: value.salt };
      return true;
    }
    if (kind !== 'go' || side !== 0 || !both(s.opens) || !Number.isSafeInteger(value)) return false;
    const moves = s.opens.map((p) => p.move);
    const result = outcome(...moves);
    s.replay = { moves, at: value, score: s.score.slice(), turn, result };
    s.history.unshift({ turn, moves, result });
    s.history.length = Math.min(s.history.length, 8);
    if (result !== 0) {
      const winner = result === 1 ? 0 : 1;
      if (++s.score[winner] === this.goal) {
        s.done = true;
        s.wins[winner]++;
      }
    }
    s.turn++;
    s.locks = [null, null];
    s.opens = [null, null];
    s.secret = null;
    return true;
  }

  // Derive the visible state from the shared timeline on every frame. This also
  // catches up after a sleeping tab wakes without replaying missed animations.
  frame(match, clock, local) {
    const s = this.state,
      a = s.replay,
      me = this.seat,
      other = 1 - me;
    const t = a ? clock - a.at : Infinity;
    const live = t < duration;
    const scores = live && t < resultTime ? a.score : s.score;
    match.you = scores[me];
    match.them = scores[other];
    match.round = live || s.done ? a.turn : s.turn;
    match.step = step;
    match.beat = -1;
    match.player = s.secret?.move ?? -1;
    match.rival = -1;
    match.result = null;
    let phase = s.locks[me] ? 'locked' : 'ready';
    if (live || s.done) {
      match.player = a.moves[me];
      if (t >= count) match.rival = a.moves[other];
      if (t < 0) phase = 'locked';
      else if (t < count) {
        phase = 'count';
        match.beat = Math.floor(t / step);
        match.since = local - t;
      } else if (t < resultTime) {
        phase = 'shoot';
        match.beat = 3;
        match.since = local - (t - count);
      } else {
        match.result = outcome(match.player, match.rival);
        phase = s.done && !live ? 'finished' : 'result';
        match.since = local - (t - (live ? resultTime : duration));
      }
    } else if (match.phase !== phase) match.since = local;
    match.phase = phase;
    return match;
  }
  history(clock) {
    const s = this.state;
    return s.history.slice(s.replay && clock < s.replay.at + resultTime ? 1 : 0, 5);
  }
}

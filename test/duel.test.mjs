import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  Duel,
  address,
  delay,
  duration,
  goals,
  isCode,
  normalize,
  nonce,
  proof,
  randomCode,
  seal,
  validProfile,
} from '../src/duel.js';
import { Match, outcome } from '../src/match.js';

const code = 'AZ45EF';
const when = 1780000000000;
function channel(goal = 5) {
  const pair = [new Duel(code, 0, goal), new Duel(code, 1, goal)];
  function transfer(side, now = when, duplicated = false) {
    const a = pair[side],
      b = pair[1 - side],
      packets = structuredClone(a.state.pending);
    for (const packet of packets) {
      assert.ok(b.receive(packet), JSON.stringify(packet));
      if (duplicated) assert.ok(b.receive(packet));
      b.progress(now);
      assert.ok(a.ack(packet.id));
    }
  }
  function sync(now = when) {
    for (let i = 0; i < 5; i++) {
      transfer(0, now, true);
      transfer(1, now, true);
      if (pair.every((p) => !p.state.pending.length)) return;
    }
    throw Error('Network did not settle');
  }
  function start() {
    assert.ok(!pair[0].choose(0, when));
    for (const p of pair) assert.ok(p.submit('ready'));
    sync();
    assert.ok(pair.every((p) => p.started));
  }
  function play(a, b, at = when, first = 0) {
    const moves = [a, b];
    for (const i of [first, 1 - first]) {
      const p = pair[i];
      assert.ok(p.choose(moves[i], at));
      assert.ok(!p.choose((moves[i] + 1) % 3, at));
      p.progress(at);
      transfer(i, at, true);
    }
    sync(at);
    assert.deepEqual(pair[0].state.score, pair[1].state.score);
    assert.deepEqual(pair[0].state.replay, pair[1].state.replay);
    return at + delay + duration;
  }
  return { pair, transfer, sync, start, play };
}

test('team codes normalize pasted separators, exclude ambiguous letters and use separate room and seat IDs', () => {
  assert.equal(normalize('  az4-5 ef \n'), code);
  for (const value of ['', '123456', 'AZ0BEO', 'IOUF9G', 'abc234', 'aaaaaa', 'AAAAAAA', null, 123])
    assert.ok(!isCode(value));
  for (let i = 0; i < 200; i++) assert.ok(isCode(randomCode()));
  assert.notEqual(address(code), address('AZ45EC'));
  const secret = nonce();
  assert.notEqual(proof(code, 0, secret), proof(code, 1, secret));
  assert.ok(!address(code).includes(code));
});
test('only compact nicknames and registered outfits are accepted', () => {
  assert.ok(validProfile({ name: 'Oak_99', skin: 3 }));
  for (const p of [
    { name: 'A'.repeat(9), skin: 0 },
    { name: '', skin: 0 },
    { name: '<tag>', skin: 0 },
    { name: 'x', skin: 4 },
    { name: 'Fox', skin: '2' },
    null,
  ])
    assert.ok(!validProfile(p));
});
test('neither side can choose before both ready or set the other score', () => {
  const {
    pair: [a, b],
    sync,
  } = channel();
  assert.ok(a.submit('ready'));
  sync();
  assert.ok(!a.submit('ready'));
  assert.ok(!b.choose(0, when));
  assert.ok(!a.choose(0, when));
  assert.ok(!a.receive({ id: 1, game: 1, turn: 1, kind: 'score', value: 5 }));
  assert.ok(!b.started);
  assert.deepEqual(a.state.score, [0, 0]);
  assert.ok(b.submit('ready'));
  sync();
  assert.ok(a.started && b.started);
});
test('the first network packet contains a salted commitment only and preemptive reveals fail', () => {
  const {
    pair: [a, b],
    start,
    transfer,
  } = channel();
  start();
  assert.ok(a.choose(1, when));
  a.progress(when);
  assert.equal(a.state.pending.length, 1);
  const [packet] = a.state.pending;
  assert.equal(packet.kind, 'lock');
  assert.match(packet.value, /^[0-9a-f]{64}$/);
  assert.ok(!JSON.stringify(packet).includes(a.state.secret.salt));
  assert.ok(!('move' in packet));
  transfer(0);
  assert.deepEqual(b.state.opens, [null, null]);
  assert.equal(b.state.secret, null);
  assert.ok(!a.submit('show', a.state.secret));
  assert.ok(!a.choose(0, when + 4000));
  assert.equal(a.frame(new Match(), when, 245).phase, 'locked');
  assert.equal(b.frame(new Match(), when, 245).phase, 'ready');
  assert.equal(b.frame(new Match(), when, 245).rival, -1);
  assert.ok(b.choose(2, when));
  transfer(1);
  assert.ok(!b.submit('show', { ...b.state.secret, move: 0 }));
  assert.ok(!b.submit('show', { ...b.state.secret, salt: nonce() }));
  assert.ok(!a.submit('go', when));
});
test('a proof is bound to the room, player, match, turn, move and nonce', () => {
  const input = [code, 1, 1, 1, 0, nonce()],
    key = seal(...input);
  for (const [i, v] of ['AZ45EX', 0, 2, 2, 1, nonce()].entries()) {
    const alternate = input.slice();
    alternate[i] = v;
    assert.notEqual(seal(...alternate), key);
  }
});
test('all 9 move combinations mirror both views and conceal the round history until the result', () => {
  for (let a = 0; a < 3; a++)
    for (let b = 0; b < 3; b++) {
      const { pair, start, play } = channel();
      start();
      const next = play(a, b, when, (a + b) % 2);
      const point = outcome(a, b);
      for (const [seat, duel] of pair.entries()) {
        const expected = seat === 0 ? point : outcome(b, a);
        const view = new Match();
        assert.equal(duel.frame(view, when, 0).phase, 'locked');
        for (const [t, phase, beat] of [
          [0, 'count', 0],
          [325, 'count', 1],
          [650, 'count', 2],
          [975, 'shoot', 3],
          [1235, 'result', -1],
        ]) {
          duel.frame(view, when + delay + t, t);
          assert.equal(view.phase, phase);
          assert.equal(view.beat, beat);
          assert.equal(view.player, seat ? b : a);
          assert.equal(view.rival, t >= 975 ? (seat ? a : b) : -1);
          assert.equal(duel.history(when + delay + t).length, t >= 1235 ? 1 : 0);
          assert.equal(view.you, Number(t >= 1235 && expected === 1));
          assert.equal(view.them, Number(t >= 1235 && expected === -1));
        }
        assert.ok(!duel.choose(0, next - 1));
        duel.frame(view, next, 4000);
        assert.equal(view.round, 2);
        assert.equal(view.phase, 'ready');
        assert.equal(view.player, -1);
        assert.equal(view.rival, -1);
      }
    }
});
for (const goal of goals)
  for (const winner of [0, 1])
    test(
      'first to ' + goal + ' with repeated ties, duplicate packets and seat ' + winner + ' winning',
      () => {
        const { pair, start, play, sync } = channel(goal);
        start();
        let t = when;
        for (let i = 0; i < goal - 1; i++) {
          t = play(0, 2, t);
          t = play(0, 1, t, 1);
        }
        for (let i = 0; i < 7; i++) t = play(i % 3, i % 3, t);
        assert.deepEqual(pair[0].state.score, [goal - 1, goal - 1]);
        assert.equal(pair[0].history(t).length, 5);
        t = play(winner ? 0 : 1, winner ? 1 : 0, t, winner);
        for (const p of pair) {
          assert.equal(p.state.wins[winner], 1);
          const view = p.frame(new Match(), t + 100000, 1);
          assert.equal(view.phase, 'finished');
          assert.equal(view.result, p.seat === winner ? 1 : -1);
          assert.ok(!p.choose(0, t + 6000));
        }
        assert.ok(pair[1].submit('again'));
        sync(t);
        assert.ok(!pair[1].submit('again'));
        assert.ok(pair[0].state.done);
        assert.ok(pair[0].submit('again'));
        sync(t);
        for (const p of pair) {
          assert.equal(p.state.game, 2);
          assert.equal(p.state.turn, 1);
          assert.deepEqual(p.state.score, [0, 0]);
          assert.equal(p.state.wins[winner], 1);
          assert.equal(p.state.history.length, 0);
        }
        play(2, 2, t + 5000);
      },
    );
test('a restored guest can retransmit a locked move after a dropped acknowledgment', () => {
  const { pair, start, transfer, sync } = channel();
  start();
  let guest = pair[1];
  assert.ok(guest.choose(2, when));
  const [message] = guest.state.pending;
  assert.ok(pair[0].receive(message));
  const saved = JSON.parse(JSON.stringify(guest.state));
  guest = pair[1] = new Duel(code, 1, 5, saved);
  assert.ok(!guest.choose(0, when));
  transfer(1);
  assert.ok(pair[0].choose(0, when));
  pair[0].progress(when);
  sync();
  assert.deepEqual(pair[0].state.score, [1, 0]);
  assert.deepEqual(pair[1].state.score, [1, 0]);
  assert.ok(pair[0].receive(message));
  assert.equal(pair[0].state.turn, 2);
  assert.equal(pair[0].state.locks[1], null);
});
test('disconnected clients resynchronize at every step of a reveal', () => {
  for (const stopAt of [0, 1, 2, 3, 4, 5]) {
    const { pair, start, transfer, sync } = channel();
    start();
    pair[0].choose(2, when);
    pair[1].choose(1, when);
    for (let i = 0; i < stopAt; i++) transfer(i % 2);
    for (const [i, duel] of pair.entries()) pair[i] = new Duel(code, i, 5, structuredClone(duel.state));
    sync(when + 5000);
    assert.deepEqual(pair[0].state.score, [1, 0]);
    assert.deepEqual(pair[0].state.score, pair[1].state.score);
    assert.deepEqual(pair[0].state.history, pair[1].state.history);
  }
});
test('invalid, stale, out of order and spoofed commands cannot overwrite a round', () => {
  const {
    pair: [a, b],
    start,
    play,
  } = channel();
  start();
  play(0, 0);
  const base = { id: a.state.rx + 1, game: 1, turn: 2, kind: 'lock', value: 'a'.repeat(64) };
  for (const fragment of [
    { turn: 1 },
    { game: 2 },
    { value: 'a' },
    { id: 0 },
    { id: 1.2 },
    { id: base.id + 1 },
    { kind: 'ready' },
    { kind: 'go', value: when },
    { kind: 'again' },
  ])
    assert.ok(!a.receive({ ...base, ...fragment }));
  assert.ok(!a.ack(a.state.tx + 1));
  assert.ok(!a.ack(NaN));
  assert.equal(a.state.turn, 2);
  assert.deepEqual(a.state.locks, [null, null]);
  for (const move of [3, -1, '2', 1.1, null, NaN]) assert.ok(!b.choose(move, when + 10000));
});

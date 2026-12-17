import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { Room } from '../src/room.js';

// An ordered, asynchronous peer transport with no external network dependency.
// Wire messages are serialized to catch accidental shared-object mutations.
const peers = new Map();
const settle = () => new Promise((resolve) => setImmediate(resolve));
class Channel extends EventEmitter {
  open = false;
  serialization = 'json';
  send(msg) {
    if (!this.open) throw Error('Disconnected');
    const wire = JSON.stringify(msg);
    queueMicrotask(() => {
      if (this.mate.open) this.mate.emit('data', JSON.parse(wire));
    });
  }
  close() {
    if (!this.open) return;
    const other = this.mate;
    this.open = other.open = false;
    queueMicrotask(() => {
      this.emit('close');
      other.emit('close');
    });
  }
}
class FakePeer extends EventEmitter {
  constructor(id) {
    super();
    this.id = id;
    this.channels = [];
    queueMicrotask(() => {
      if (this.destroyed) return;
      if (peers.has(id)) return this.emit('error', { type: 'unavailable-id' });
      peers.set(id, this);
      this.open = true;
      this.emit('open');
    });
  }
  connect(id) {
    const remote = peers.get(id);
    const a = new Channel(),
      b = new Channel();
    a.mate = b;
    b.mate = a;
    this.channels.push(a);
    queueMicrotask(() => {
      if (!remote) return this.emit('error', { type: 'peer-unavailable' });
      remote.channels.push(b);
      remote.emit('connection', b);
      a.open = b.open = true;
      b.emit('open');
      a.emit('open');
    });
    return a;
  }
  destroy() {
    this.destroyed = true;
    this.open = false;
    for (const c of this.channels) c.close();
    if (peers.get(this.id) === this) peers.delete(this.id);
  }
}
function player(t, code, options = {}) {
  const messages = [];
  const room = new Room(
    {
      Peer: FakePeer,
      me: { name: code ? 'Sky' : 'Sun', skin: code ? 2 : 0 },
      code,
      goal: code ? 5 : 3,
      ...options,
    },
    () => {},
    (line) => messages.push(line),
  );
  room.messages = messages;
  room.connect();
  t.after(() => {
    room.stop();
    room.drop();
  });
  return room;
}
async function connect(t) {
  const a = player(t);
  await settle();
  assert.equal(a.link, 'waiting');
  const b = player(t, a.code);
  await settle();
  assert.ok(a.paired && b.paired);
  return [a, b];
}
test('players exchange settings, names, and ready states; an unknown room returns a recoverable error', async (t) => {
  const [a, b] = await connect(t);
  assert.equal(b.duel.goal, 3);
  assert.deepEqual(b.me, a.friend);
  assert.deepEqual(a.me, b.friend);
  assert.ok(a.ready());
  await settle();
  assert.equal(b.duel.started, false);
  assert.ok(b.ready());
  await settle();
  assert.ok(a.duel.started);
  assert.equal(a.play(1), true);
  await settle();
  assert.equal(b.duel.state.opens[0], null);
  assert.ok(b.play(0));
  await settle();
  assert.deepEqual(a.duel.state.score, [1, 0]);
  assert.deepEqual(b.duel.state.score, [1, 0]);
  const wrong = player(t, a.code === 'AAAAAA' ? 'BBBBBB' : 'AAAAAA');
  await settle();
  assert.equal(wrong.link, 'error');
  assert.match(wrong.error, /not found/);
});
test('a third guest is refused and cannot replace an existing opponent', async (t) => {
  const [a, b] = await connect(t);
  const extra = player(t, a.code);
  await settle();
  assert.equal(extra.link, 'error');
  assert.match(extra.error, /two players/);
  assert.equal(a.rival, b.token);
  assert.ok(a.paired && b.paired);
});
test('only preset reactions get through, with rate limits on both sides', async (t) => {
  const [a, b] = await connect(t);
  assert.ok(!a.say(-1));
  assert.ok(!a.say('1'));
  assert.ok(a.say(4));
  assert.ok(!a.say(5));
  a.send({ kind: 'line', id: 0 });
  a.send({ kind: 'line', id: '<bad>' });
  await settle();
  assert.deepEqual(b.messages, ['Good game!']);
});
test('the original seat and turn survive a reconnect; another player cannot claim the spot', async (t) => {
  const [a, b] = await connect(t);
  a.ready();
  b.ready();
  await settle();
  b.play(0);
  await settle();
  const hostPeer = a.peer;
  b.channel.close();
  await settle();
  assert.equal(a.link, 'retry');
  assert.equal(b.link, 'retry');
  assert.equal(a.peer, hostPeer);
  assert.equal(a.play(2), false);
  const other = player(t, a.code);
  await settle();
  assert.equal(other.link, 'error');
  b.connect();
  await settle();
  assert.ok(a.paired && b.paired);
  assert.ok(!b.play(2));
  assert.ok(a.play(1));
  await settle();
  assert.deepEqual(a.duel.state.score, [1, 0]);
  assert.deepEqual(b.duel.state.score, [1, 0]);
});
test('a host refresh recovers the same room with an unacknowledged choice', async (t) => {
  const [a, b] = await connect(t);
  a.ready();
  b.ready();
  await settle();
  assert.ok(a.play(1));
  const save = structuredClone({
    me: a.me,
    seat: a.seat,
    code: a.code,
    token: a.token,
    rival: a.rival,
    friend: a.friend,
    state: a.duel.state,
    goal: a.duel.goal,
  });
  a.stop(true);
  await settle();
  assert.equal(b.link, 'retry');
  const restored = player(t, undefined, { save });
  await settle();
  b.connect();
  await settle();
  assert.ok(restored.paired && b.paired);
  assert.ok(!restored.play(2));
  assert.ok(b.play(2));
  await settle();
  assert.deepEqual(b.duel.state.score, [0, 1]);
  assert.deepEqual(restored.duel.state.score, [0, 1]);
});
test('a clean exit ends the room immediately on both sides', async (t) => {
  const [a, b] = await connect(t);
  a.stop(false, true);
  await settle();
  assert.ok(a.closed && b.closed);
  assert.equal(b.link, 'ended');
  assert.match(b.error, /host closed/);
});
test('a bad reveal ends the session without assigning a point', async (t) => {
  const [a, b] = await connect(t);
  a.ready();
  b.ready();
  await settle();
  assert.ok(a.play(2));
  await settle();
  b.send({
    kind: 'action',
    action: { id: 2, game: 1, turn: 1, kind: 'show', value: { move: 0, salt: '0'.repeat(32) } },
  });
  await settle();
  assert.ok(a.closed && b.closed);
  assert.deepEqual(a.duel.state.score, [0, 0]);
  assert.deepEqual(b.duel.state.score, [0, 0]);
});

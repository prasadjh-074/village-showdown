import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, outcome, throwForMerchant } from '../src/match.js';
test('all nine comparisons', () => {
  const expected = [
    [0, -1, 1],
    [1, 0, -1],
    [-1, 1, 0],
  ];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) assert.equal(outcome(i, j), expected[i][j]);
});
test('sampling gives each move equal weight and rejects the extra byte', () => {
  const counts = [0, 0, 0];
  let i = 255;
  const rng = {
    getRandomValues(bytes) {
      bytes[0] = i++ % 256;
    },
  };
  for (let k = 0; k < 255; k++) counts[throwForMerchant(rng)]++;
  assert.deepEqual(counts, [85, 85, 85]);
  assert.equal(i, 511);
});
for (const win of [true, false])
  test('full match, ties and scoring lock ' + (win ? 'won' : 'lost'), () => {
    const m = new Match(() => 0);
    let time = 0;
    for (let i = 0; i < 6; i++) {
      assert.equal(m.round, i + 1);
      assert.ok(m.play(i ? (win ? 1 : 2) : 0, time));
      assert.equal(m.beat, 0);
      assert.ok(!m.play(1, time + 1));
      for (const beat of [1, 2, 3]) {
        m.advance(time + beat * 325);
        assert.equal(m.beat, beat);
      }
      assert.equal(m.phase, 'shoot');
      m.advance(time + 1250);
      m.advance(time + 1251);
      assert.equal(m.phase, 'result');
      assert.equal(m.you, win ? i : 0);
      assert.equal(m.them, win ? 0 : i);
      time += 2700;
      m.advance(time);
    }
    assert.equal(m.phase, 'finished');
    assert.ok(!m.play(0, time));
    m.reset();
    assert.equal(m.round, 1);
    assert.equal(m.you + m.them, 0);
    assert.ok(m.play(2, time, true));
    m.advance(time + 600);
    assert.equal(m.phase, 'shoot');
  });
test('reset while counting or revealing fully discards a move', () => {
  for (const delay of [1, 400, 1000, 1300]) {
    const m = new Match(() => 1);
    m.play(2, 0);
    m.advance(delay);
    m.reset();
    m.advance(9999);
    assert.equal(m.phase, 'ready');
    assert.equal(m.player, -1);
    assert.equal(m.you + m.them, 0);
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Match, TARGET } from '../src/match.js';
import { framePose } from '../src/world.js';

test('rapid inputs cannot re-roll the opponent or overwrite a selected move', () => {
  let rolls = 0;
  const game = new Match(() => {
    rolls++;
    return 1;
  });
  for (const bad of [-1, 3, NaN, '1', null, 0.5]) assert.equal(game.play(bad, 0), false);
  assert.equal(rolls, 0);
  assert.ok(game.play(2, 0));
  for (let t = 1; t < 2500; t += 5) {
    game.advance(t);
    assert.equal(game.play(0, t), false);
    assert.equal(game.player, 2);
  }
  assert.equal(rolls, 1);
  assert.equal(game.you, 1);
  assert.equal(game.them, 0);
});

test('a 4–4 tie stays live until a deciding point', () => {
  const game = new Match(() => 0);
  let t = 0;
  for (const pick of [1, 2, 1, 2, 1, 2, 1, 2, 0, 0, 1]) {
    assert.equal(game.phase, 'ready');
    game.play(pick, t);
    game.advance(t + 975);
    game.advance(t + 1235);
    game.advance(t + 2585);
    t += 2600;
  }
  assert.equal(game.phase, 'finished');
  assert.equal(game.you, TARGET);
  assert.equal(game.them, TARGET - 1);
  assert.equal(game.round, 11);
});

test('reduced motion skips the hand bounce, while the normal animation lifts both hands', () => {
  const game = new Match(() => 2);
  game.play(0, 0);
  assert.ok(framePose(game, 162).shake > 0.99);
  assert.equal(framePose(game, 162, true).shake, 0);
  game.advance(975);
  assert.equal(framePose(game, 975, true).reveal, 1);
  game.advance(1235);
  assert.ok(framePose(game, 1250, true).lose > 0);
});

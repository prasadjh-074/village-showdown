import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assemble } from '../src/bundle.js';
import { makeInviteURL } from '../src/invite.js';

test('a saved game invite is the standalone build with just its six-character code added', async () => {
  const src = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
  let shell = src;
  function take(open, close, token) {
    const start = shell.indexOf(open);
    assert.ok(start >= 0);
    const end = shell.indexOf(close, start + open.length);
    assert.ok(end > start);
    const result = shell.slice(start + open.length, end);
    shell = shell.slice(0, start) + token + shell.slice(end + close.length);
    return result;
  }
  const css = take('<style id="game-style">', '</style>', '<!-- STYLE -->');
  const js = take('<script id="game-script">', '</script>', '<!-- SCRIPT -->');
  const invite = assemble(shell, css, js, 'AZ39NC');
  assert.ok(invite.includes('name="team-code" content="AZ39NC"'));
  assert.equal(invite.length, src.length + 6);
  assert.ok(invite.replace('content="AZ39NC"', 'content=""') === src);
  assert.ok(!/<(?:link|script|img) [^>]*(?:src|href)="https?:/i.test(shell));
  assert.ok(css.includes('data:font/woff2;base64,'));
});

test('a link opens the same HTTPS page directly into the join screen', () => {
  assert.equal(
    makeInviteURL('https://play.example/game?temporary=secret#old', 'AZ39NC'),
    'https://play.example/game#team=AZ39NC',
  );
  assert.equal(makeInviteURL('https://play.example/', 'ABC234'), 'https://play.example/#team=ABC234');
  assert.equal(makeInviteURL('file:///Users/player/game.html', 'AZ39NC'), null);
  assert.equal(makeInviteURL('http://localhost:8080/', 'AZ39NC'), null);
  assert.equal(makeInviteURL('https://play.example/', 'BAD001'), null);
  assert.equal(makeInviteURL('https://name:secret@play.example/', 'AZ39NC'), null);
});

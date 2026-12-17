import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assemble } from '../src/bundle.js';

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

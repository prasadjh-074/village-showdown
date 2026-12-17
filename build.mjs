import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assemble } from './src/bundle.js';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const dest = path.resolve(process.argv[2] || 'dist');
const fonts = ['press-start-2p', 'vt323'];
const text = (filename) => readFile(filename, 'utf8');
let css = (await text('src/style.css')) + '\n' + (await text('src/friends.css'));
for (const face of fonts) {
  const file = await readFile(
    'node_modules/@fontsource/' + face + '/files/' + face + '-latin-400-normal.woff2',
  );
  css = css.replace('@' + face + '@', 'data:font/woff2;base64,' + file.toString('base64'));
}
const dependencies = [
  'three',
  ...fonts.map((name) => '@fontsource/' + name),
  '@noble/hashes',
  'peerjs',
  'eventemitter3',
  'peerjs-js-binarypack',
  'webrtc-adapter',
  'sdp',
  '@msgpack/msgpack',
];
const licenses = await Promise.all(
  dependencies.map(
    async (dep) =>
      dep +
      '\n' +
      (await text('node_modules/' + dep + '/LICENSE' + (dep === 'webrtc-adapter' ? '.md' : ''))),
  ),
);
const friends = await text('src/friends.html');
const template = (await text('src/index.html'))
  .replace('<!-- FRIENDS -->', () => friends)
  .replace(
    '<!-- LICENSES -->',
    () => '<!-- Third party notices\n' + licenses.join('\n').replaceAll('--', '—') + '\n-->',
  );
const js = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  format: 'iife',
  target: ['safari16', 'chrome105', 'firefox106'],
  minify: true,
  legalComments: 'none',
  define: { __SHELL__: JSON.stringify(template) },
});
const html = assemble(template, css, js.outputFiles[0].text);
await mkdir(dest, { recursive: true });
await writeFile(path.join(dest, 'index.html'), html);
console.log(
  'Built ' + path.join(dest, 'index.html') + ' (' + Math.ceil(Buffer.byteLength(html) / 1024) + ' KiB)',
);

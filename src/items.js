import * as T from 'three';
import { Batch, clamp } from './voxels.js';

// Orthographic collectibles. The inventory and the in-world reveal use the same
// geometry. The small hover animation is rendered just once, into a sprite sheet.
function stoneBlock() {
  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const fill = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  fill(0, 0, 16, 16, '#68778c');
  const stones = [
    [0, 0, 6, 5, 1],
    [7, 0, 4, 4, 0],
    [12, 0, 4, 6, 2],
    [0, 6, 4, 4, 2],
    [5, 6, 6, 5, 1],
    [12, 7, 4, 3, 0],
    [0, 11, 5, 5, 0],
    [6, 12, 6, 4, 2],
    [13, 11, 3, 5, 1],
  ];
  for (const [x, y, w, h, t] of stones) {
    fill(x, y, w, h, ['#dde7ee', '#c7d5df', '#adbfce'][t]);
    fill(x + 1, y, w - 1, 1, t === 2 ? '#d6e5ee' : '#fafbff');
    fill(x, y + 1, 1, h - 2, t === 1 ? '#dbe8ec' : '#c3cdd3');
    fill(x + w - 1, y + 1, 1, h - 1, '#99aabd');
    fill(x + 1, y + h - 1, w - 1, 1, t === 0 ? '#9fb1c5' : '#8d9fb1');
    fill(x + 1, y + 2, 2, 1, t === 0 ? '#c9d6e0' : '#acbbc8');
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = T.NearestFilter;
  texture.minFilter = T.NearestFilter;
  texture.generateMipmaps = false;
  const geometry = new T.BoxGeometry(18, 18, 18);
  const rgb = [];
  for (const shade of [0xacb1b9, 0xced7df, 0xffffff, 0x53606b, 0xd9e0ea, 0x818896]) {
    const c = new T.Color(shade);
    for (let i = 0; i < 4; i++) rgb.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  const cube = new T.Mesh(geometry, new T.MeshBasicMaterial({ map: texture, vertexColors: true }));
  const rim = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.BackSide, color: 0x171623 }));
  rim.scale.setScalar(1.108);
  cube.add(rim);
  return cube;
}

function cutout(image, paper) {
  const value = image.getContext('2d').getImageData(0, 0, 32, 32).data;
  const b = new Batch();
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      const p = (32 * y + x) * 4;
      if (value[p + 3] < 128) continue;
      const tint = value[p] * 65536 + value[p + 1] * 256 + value[p + 2];
      const h = paper ? 1.12 : y > 18 ? 3.86 : 2.2;
      const z = paper ? (x > 19 && y < 13 ? 0.48 : 0) : y > 18 ? 0.41 : x < 16 && y < 12 ? -0.54 : 0;
      b.box(x - 15.5, 15.5 - y, z, 1.01, 1.01, h, tint, 'flat', 1);
    }
  const group = new T.Group();
  const mesh = b.mesh(group, new T.MeshBasicMaterial({ vertexColors: true }), false, false);
  const a = mesh.geometry.attributes.color.array;
  for (let j = 0; j < a.length; j++) a[j] *= (Math.floor(j / 12) % 6 === 0 ? 1 : 0.48) / 1.34;
  return mesh;
}

function pose(m, index, a) {
  const twist = Math.sin(Math.PI * a);
  if (index === 0) m.rotation.set(0.486 + 0.08 * twist, -0.768 + a * 0.53, -twist * 0.032);
  else m.rotation.set(0.07 + 0.09 * twist, -0.09 - a * 0.58, twist * 0.07 + a * 0.134);
}

export function collectibles(renderer, sources) {
  const gallery = new T.Scene();
  const camera = new T.OrthographicCamera(0, 1, 1, 0, 1, 2048);
  camera.position.z = 1024;
  const items = [stoneBlock(), cutout(sources[1], true), cutout(sources[2], false)];
  const alternate = items.map((obj) => obj.clone());
  function size(w, h) {
    camera.right = w;
    camera.top = h;
    camera.updateProjectionMatrix();
  }
  const tile = 128,
    frames = 8;
  renderer.setSize(tile * 3, tile * frames, false);
  renderer.setClearAlpha(0);
  size(tile * 3, tile * frames);
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < frames; i++) {
      const current = items[j].clone();
      pose(current, j, i / (frames - 1));
      current.scale.setScalar(tile / 32);
      current.position.set((j + 0.5) * tile, (frames - i - 0.5) * tile, 0);
      gallery.add(current);
    }
  }
  renderer.render(gallery, camera);
  const sheet = renderer.domElement.toDataURL();
  gallery.clear();
  document.querySelector('#moves').style.setProperty('--sprites', 'url(' + sheet + ')');
  document.querySelector('#game').classList.add('models');
  let anchors = [];
  function align() {
    anchors = Array.from(document.querySelectorAll('.itemImage'), (el) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      return { x: left + width / 2, y: innerHeight - top - height / 2, scale: width / 32 };
    });
    size(innerWidth, innerHeight);
  }
  function show(game, anim, still) {
    if (!['shoot', 'result'].includes(game.phase)) return;
    if (!anchors.length) align();
    const t = game.phase === 'shoot' ? anim.time : 260 + anim.time;
    const enter = still ? 1 : clamp(t / 232);
    const ease = 1 - (1 - enter) ** 3;
    gallery.clear();
    for (let i = 0; i < 2; i++) {
      const id = i ? game.rival : game.player;
      const current = (i ? alternate : items)[id];
      const { x, y, scale } = anchors[i],
        sgn = i ? 1 : -1;
      const wobble = still ? 0 : Math.sin(t * 0.005) * 0.38;
      pose(current, id, still ? 0 : 0.53 * (1 - ease) * sgn + wobble);
      current.rotation.z += sgn * (1 - ease) * 0.41;
      current.position.set(x, y - scale * 9 * (1 - ease) + wobble * scale * 1.5, 0);
      current.scale.setScalar(scale * (0.5 + 0.5 * ease + 0.095 * Math.sin(enter * Math.PI)));
      gallery.add(current);
    }
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(gallery, camera);
    renderer.autoClear = true;
  }
  return {
    show,
    realign() {
      anchors = [];
    },
  };
}

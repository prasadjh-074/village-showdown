import * as T from 'three';

export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
export function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export const pick = (a, r) => a[Math.floor(r() * a.length)];
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
const W = 512,
  H = 192;
// All surfaces share one atlas. Each face gets a different area, so the block
// pattern doesn't repeat across adjacent planks or leaves.
const rows = [
  'flat',
  'cloth',
  'stone',
  'wood',
  'leaf',
  'grass',
  'straw',
  'cobble',
  'bark',
  'skin',
  'shingle',
  'plaster',
];
const scale = [4, 27, 17, 18, 11, 12, 24, 13, 12, 26, 12, 15];
function makeAtlas() {
  const r = seeded(7381);
  const cvs = document.createElement('canvas');
  cvs.width = W;
  cvs.height = rows.length * H;
  const g = cvs.getContext('2d');
  const rect = (x, y, w, h, q) => {
    g.fillStyle = 'rgb(' + q + ',' + q + ',' + q + ')';
    g.fillRect(x, y, w, h);
  };
  rows.forEach((type, k) => {
    g.save();
    g.translate(0, k * H);
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    rect(0, 0, W, H, 224);
    const patch = (count, dx, dy, dark, range) => {
      for (let i = 0; i < count; i++)
        rect(~~(r() * W), ~~(r() * H), 1 + ~~(r() * dx), 1 + ~~(r() * dy), dark + ~~(r() * range));
    };
    switch (type) {
      case 'cloth':
        patch(2500, 5, 4, 208, 31);
        patch(5500, 2, 1, 201, 39);
        break;
      case 'skin':
        patch(2300, 4, 3, 211, 24);
        patch(4300, 2, 2, 205, 36);
        break;
      case 'stone':
        patch(4700, 7, 4, 186, 61);
        patch(14200, 3, 2, 168, 84);
        break;
      case 'grass':
        patch(5800, 7, 6, 198, 51);
        patch(15000, 3, 3, 170, 80);
        patch(13000, 1, 1, 147, 109);
        break;
      case 'leaf':
        patch(5000, 6, 5, 126, 101);
        patch(12400, 3, 3, 100, 147);
        patch(22100, 2, 1, 141, 114);
        patch(4500, 1, 1, 74, 90);
        break;
      case 'wood':
      case 'straw':
      case 'bark': {
        const isStraw = type === 'straw',
          isBark = type === 'bark';
        const d = isBark ? 56 : isStraw ? 37 : 30;
        for (let y = 0; y < H; y++) rect(0, y, W, 1, 224 + ~~((r() - 0.5) * d));
        patch(2150, isBark ? 12 : 21, 2, 225 - d, Math.floor(d * 1.7));
        patch(3400, 8, 1, 218 - d, d * 2);
        for (let i = 0; i < (isStraw ? 1100 : 310); i++) {
          const x = ~~(r() * W),
            y = ~~(r() * H),
            w = 2 + ~~(r() * (isStraw ? 5 : 14));
          rect(x, y, w, 1, ~~(r() * 28) + 164);
          rect(x + 2, y + 1, w, 1, 238 + ~~(r() * 17));
          if (!isStraw) rect(x + w, y - 1, ~~(r() * 7), 1, 185);
        }
        if (type === 'wood')
          for (let i = 0; i < 25; i++) {
            const x = ~~(r() * W),
              y = ~~(r() * H);
            rect(x - 4, y, 14, 1, 171);
            rect(x - 1, y - 1, 7, 3, 155);
            rect(x, y - 1, 4, 2, 124);
            rect(x - 2, y - 2, 9, 1, 192);
            rect(x - 1, y + 2, 12, 1, 251);
          }
        break;
      }
      case 'shingle':
      case 'cobble': {
        const tile = type === 'shingle';
        rect(0, 0, W, H, tile ? 142 : 145);
        let y = 0;
        while (y < H) {
          const h = tile ? 6 : 5 + ~~(r() * 4);
          for (let x = -~~(r() * 14); x < W;) {
            const w = tile ? 8 : 5 + ~~(r() * 8),
              q = 186 + ~~(r() * 56);
            rect(x, y, w - 1, h - 1, q);
            rect(x + 1, y, w - 2, 1, q + 17);
            rect(x, y + 1, 1, h - 2, q + 8);
            rect(x + 1, y + h - 2, w - 2, 1, q - 24);
            if (!tile) {
              rect(x, y, 1, 1, 147);
              rect(x + w - 2, y + h - 2, 1, 1, 144);
            }
            x += w;
          }
          y += h;
        }
        patch(5000, 2, 1, 161, 90);
        break;
      }
      case 'plaster':
        patch(5500, 4, 3, 207, 32);
        patch(10000, 1, 1, 198, 48);
        break;
    }
    g.restore();
  });
  const tex = new T.CanvasTexture(cvs);
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = T.NearestFilter;
  tex.minFilter = T.NearestMipmapLinearFilter;
  tex.generateMipmaps = true;
  return tex;
}
const dirs = [
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  [
    [0, 0, -1],
    [0, 1, 0],
    [1, 0, 0],
  ],
  [
    [-1, 0, 0],
    [0, 1, 0],
    [0, 0, -1],
  ],
  [
    [0, 0, 1],
    [0, 1, 0],
    [-1, 0, 0],
  ],
  [
    [1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
  ],
  [
    [1, 0, 0],
    [0, 0, 1],
    [0, -1, 0],
  ],
];
const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
const color = new T.Color();
const cached = new Map();
const coordRng = seeded(99140);
const uvRows = Object.fromEntries(rows.map((n, i) => [n, i]));
export class Batch {
  constructor() {
    this.points = [];
    this.normals = [];
    this.colors = [];
    this.uvs = [];
    this.tris = [];
  }
  // Dimensions are full extents. A six-bit face mask omits hidden surfaces.
  box(x, y, z, w, h, d, tint, tex = 'flat', ao = 1, mask = 63) {
    let row = uvRows[tex] ?? 0;
    const turned = tex === 'log' || tex === 'bark';
    if (tex === 'log') row = 3;
    let rgb = cached.get(tint);
    if (!rgb) {
      rgb = color.set(tint).multiplyScalar(1.34).toArray();
      cached.set(tint, rgb);
    }
    const step = scale[row];
    for (let face = 0; face < 6; face++) {
      if (!(mask & (1 << face))) continue;
      const [u, v, n] = dirs[face];
      const side = face < 4;
      const fl = turned && side;
      const su = face === 1 || face === 3 ? d : w,
        sv = side ? h : d;
      const tw = Math.min((fl ? sv : su) * step, W - 8),
        th = Math.min((fl ? su : sv) * step, H - 8);
      const ox = 4 + Math.floor(coordRng() * (W - tw - 8)),
        oy = 4 + Math.floor(coordRng() * (H - th - 8)) + row * H;
      const id = this.points.length / 3;
      for (const [a, b] of corners) {
        this.points.push(
          x + (n[0] + a * u[0] + b * v[0]) * w * 0.5,
          y + (n[1] + a * u[1] + b * v[1]) * h * 0.5,
          z + (n[2] + a * u[2] + b * v[2]) * d * 0.5,
        );
        this.normals.push(n[0], n[1], n[2]);
        const s = face === 5 ? 0.81 * ao : side && b < 0 ? ao : 1;
        this.colors.push(rgb[0] * s, rgb[1] * s, rgb[2] * s);
        this.uvs.push(
          (ox + ((fl ? b : a) + 1) * 0.5 * tw) / W,
          1 - (oy + ((fl ? a : b) + 1) * 0.5 * th) / (H * rows.length),
        );
      }
      this.tris.push(id, id + 1, id + 2, id, id + 2, id + 3);
    }
    return this;
  }
  top(x, y, z, w, d, tint, tex = 'flat') {
    this.box(x, y, z, w, 0, d, tint, tex, 1, 16);
  }
  mesh(parent, material, cast = true, receive = true) {
    const geo = new T.BufferGeometry();
    geo.setIndex(this.tris);
    for (const [attribute, data, n] of [
      ['position', this.points, 3],
      ['normal', this.normals, 3],
      ['color', this.colors, 3],
      ['uv', this.uvs, 2],
    ]) {
      geo.setAttribute(attribute, new T.Float32BufferAttribute(data, n));
    }
    const mesh = new T.Mesh(geo, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  }
}
export function brushes() {
  const map = makeAtlas();
  const lit = new T.MeshLambertMaterial({ vertexColors: true, map });
  const unlit = new T.MeshBasicMaterial({ vertexColors: true, map });
  // A feathered contact shadow grounds objects even when the main light is behind them.
  const img = document.createElement('canvas');
  img.width = img.height = 64;
  const g = img.getContext('2d'),
    gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'white');
  gradient.addColorStop(0.4, 'rgba(255,255,255,.76)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 64, 64);
  const soft = new T.CanvasTexture(img);
  const plane = new T.PlaneGeometry(1, 1);
  function contact(parent, x, y, z, w, d, opacity = 0.55) {
    const shadow = new T.Mesh(
      plane,
      new T.MeshBasicMaterial({
        color: 0x331614,
        map: soft,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
    shadow.position.set(x, y + 0.003, z);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(w, d, 1);
    parent.add(shadow);
    return shadow;
  }
  function glow(parent, x, y, z, size, tint, opacity = 0.5) {
    const dot = new T.Sprite(
      new T.SpriteMaterial({
        color: tint,
        map: soft,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    dot.scale.setScalar(size);
    dot.position.set(x, y, z);
    parent.add(dot);
    return dot;
  }
  return { lit, unlit, contact, glow };
}

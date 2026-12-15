import * as T from 'three';
import { Batch, seeded, pick, group, clamp } from './voxels.js';

const grassColors = [0x85bf3a, 0x83ba32, 0x80ba39, 0x91c83b, 0x92c73e, 0x92c23b, 0x89c43a];
const moss = [0x518f25, 0x5b9d27, 0x649b31, 0x7bb737];
const trunk = 0x794424;

function skyAndHills(scene, brushes) {
  const r = seeded(25109);
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {},
      vertexShader: `varying vec2 at;
      void main(){ at=uv; gl_Position=vec4(position.xy,1.,1.); }`,
      fragmentShader: `varying vec2 at;
      void main(){
        float h = smoothstep(.515,1.175,at.y);
        vec3 air=mix(vec3(.88,.961,1.),vec3(.035,.625,1.),pow(h,.60));
        air+=vec3(.115,.046,.004)*pow(max(0.,1.-length((at-vec2(.16,.99))*vec2(1.25,2.25))),3.);
        gl_FragColor=vec4(air,1.);
      }`,
      depthWrite: false,
      depthTest: false,
    }),
  );
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  scene.add(sky);

  // Separate ranges with snow caps, grassy terraces and exposed cliff bands.
  const ridge = new Batch();
  for (let row = 0; row < 3; row++) {
    for (let i = -30; i <= 30; i++) {
      const w = [1.45, 1.03, 0.84][row],
        x = i * w,
        z = [-29, -23, -17.5][row] + r() * 1.65;
      const q =
        Math.abs(Math.sin(0.28 * x + row * 0.9)) * 0.62 +
        Math.abs(Math.sin(0.57 * x + 1.8 * row)) * 0.38;
      const h =
        0.57 * Math.round(([2.7, 2.25, 1.55][row] + q * [4.9, 3.1, 2.2][row] + r() * 0.83) / 0.57);
      const rock = pick([0x74819b, 0x8186a6, 0x74869b, 0x566881], r);
      ridge.box(x, h * 0.5 - 1, z, w, h + 2, 2.45, rock, 'stone', 0.56, 27);
      if (!row && h >= 6.5) {
        ridge.box(x, h - 0.24, z, w + 0.025, 0.56, 2.56, 0xe9faff, 'stone', 0.96, 27);
        ridge.box(x, h - 0.75, z + 0.89, w * 0.56, 0.85, 0.83, 0xd9e6f0, 'stone', 0.92, 27);
      } else ridge.box(x, h - 0.17, z, w + 0.025, 0.42, 2.51, pick(moss, r), 'grass', 0.76, 27);
      const ht = h * (0.35 + 0.36 * r());
      ridge.box(
        x,
        ht / 2 - 0.26,
        z + 2.12,
        w,
        ht + 0.42,
        1.9,
        pick([0x658149, 0x72664a, 0x677368], r),
        'stone',
        0.46,
        27,
      );
      ridge.box(x, ht, z + 2.15, w + 0.008, 0.36, 1.92, pick(moss, r), 'grass', 0.48, 27);
      if (row > 0 && r() > 0.25) {
        const y = ht + 0.91 + r() * 0.8;
        ridge.box(x, ht + 0.33, z + 2.5, 0.18, 1.08, 0.18, 0x433e2b, 'bark', 0.5, 27);
        for (let n = 0; n < 3; n++)
          ridge.box(
            x,
            y + n * 0.48,
            z + 2.58,
            1.45 - n * 0.42,
            0.61,
            1.4 - n * 0.42,
            0x317746 + n * 0x091005,
            'leaf',
            0.62,
            27,
          );
      }
    }
  }
  ridge.mesh(scene, brushes.lit, false, false);
  const clouds = [];
  const cloudMaterial = brushes.unlit.clone();
  cloudMaterial.fog = false;
  for (let i = -6; i <= 6; i++) {
    const cloud = new Batch();
    const cw = 2.2 + r() * 3.1,
      randH = r() * 1.8;
    cloud.box(0, 0, 0, cw, 0.34, 1.25, 0xf9fdff, 'flat', 0.98);
    cloud.box(-cw * 0.35, 0.16, -0.36, cw * 0.71, 0.33, 1.28, 0xfdffff);
    cloud.box(cw * 0.12, 0.36, 0.05, cw * 0.53, 0.6, 1.1, 0xf9ffff);
    cloud.box(cw * 0.025, 0.68, -0.28, cw * 0.24, 0.56, 1, 0xfeffff);
    cloud.box(cw * 0.3, -0.12, 0.39, cw * 0.67, 0.21, 0.81, 0xe3f4ff);
    cloud.box(-cw * 0.12, -0.18, 0.03, cw * 0.68, 0.25, 1.46, 0xd9efff);
    cloud.box(cw * 0.74, 0, -0.15, 0.72, 0.22, 0.63, 0xf8fdff);
    const obj = cloud.mesh(scene, cloudMaterial, false, false);
    const x = i * 7.7 - 2.9,
      z = -19 - r() * 7;
    obj.position.set(x, 2.4 + (5.35 - z) * (0.115 + 0.047 * randH + (i % 2 === 0 ? 0.043 : 0)), z);
    clouds.push({ obj, x, speed: 0.035 + 0.041 * r() });
  }
  return (t) => {
    for (const { obj, x, speed } of clouds) obj.position.x = ((x + 54 + t * speed) % 108) - 54;
  };
}

function oak(b, x, y, z, s, r, kind = 0) {
  const bx = (u, a, v, w, h, d, c, t = 'leaf', ao = 0.6) =>
    b.box(x + u * s, y + a * s, z + v * s, w * s, h * s, d * s, c, t, ao);
  bx(0, 1.33, 0, 0.54, 2.73, 0.54, trunk, 'bark', 0.43);
  bx(0.23, 1.93, 0.04, 0.88, 0.35, 0.38, trunk, 'wood');
  bx(-0.47, 2.16, 0.03, 0.65, 0.34, 0.43, trunk, 'wood');
  bx(-0.68, 2.49, 0, 0.37, 0.53, 0.38, trunk, 'bark');
  const pal =
    kind === 0
      ? [0x487b1f, 0x568f24, 0x6aab2a, 0x75bc31, 0x84c533]
      : kind === 1
        ? [0x33712a, 0x48822b, 0x51942a, 0x65a837, 0x6eba2e]
        : [0x497326, 0x638e1a, 0x7ba52b, 0x95ba32, 0xb0d143];
  for (let n = 0; n < 4; n++) {
    const radius = [1.17, 1.45, 1.05, 0.61][n];
    bx(0.04 * n, 2.4 + 0.54 * n, 0, radius * 2, 0.65, radius * 1.79, pal[n], 'leaf', 0.5);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4,
        dist = radius * (0.75 + r() * 0.34);
      bx(
        Math.cos(a) * dist + 0.04 * n,
        2.4 + 0.54 * n + ~~(r() * 3) * 0.1,
        Math.sin(a) * dist,
        0.46 + 0.45 * r(),
        0.49 + r() * 0.37,
        0.52 + 0.48 * r(),
        pal[n + ~~(r() * 2)],
      );
    }
  }
  for (let i = 0; i < 22; i++) {
    const a = r() * Math.PI * 2,
      dist = 0.86 + r() * 0.88,
      q = 0.14 + r() * 0.36;
    bx(Math.cos(a) * dist, 2.19 + r() * 0.9, Math.sin(a) * dist, q, 0.28 + r() * 0.39, q, pick(pal, r));
  }
}

function garden(b, x, y, z, s, c, r) {
  const a = 0x447822,
    l = 0x72a22b;
  b.box(x, y + s * 0.38, z, s * 0.08, 0.8 * s, 0.08 * s, a, 'flat', 0.5, 27);
  b.box(x - s * 0.12, y + s * 0.29, z, s * 0.29, 0.13 * s, 0.1 * s, l);
  b.box(x + s * 0.12, y + s * 0.46, z, s * 0.33, 0.11 * s, 0.15 * s, l);
  b.box(x + 0.25 * s, y + 0.55 * s, z, 0.1 * s, 0.19 * s, 0.13 * s, a);
  const q = s * 0.163,
    h = y + 0.89 * s,
    k = r();
  b.box(x, h, z, q * 2.68, q * 1.29, q * 1.6, c);
  b.box(x, h + 0.02 * s, z, q * 1.28, q * 2.73, q * 1.64, c);
  b.box(x, h, z + 0.86 * q, 0.89 * q, 0.88 * q, 0.35 * q, k > 0.2 ? 0xffc230 : 0xffec88);
}

function fence(b, x, z, n, direction = 0) {
  const wood = 0xa66a31;
  for (let i = 0; i <= n; i++) {
    const X = x + (direction ? 0 : i * 1.22),
      Z = z - (direction ? i * 1.22 : 0);
    b.box(X, 0.415, Z, 0.19, 0.92, 0.19, wood, 'log', 0.58);
    b.box(X, 0.849, Z, 0.218, 0.095, 0.219, 0xd29854, 'wood');
    if (i < n)
      for (const y of [0.36, 0.641]) {
        b.box(
          X + (direction ? 0 : 0.61),
          y,
          Z - (direction ? 0.61 : 0),
          direction ? 0.106 : 1.13,
          0.12,
          direction ? 1.13 : 0.106,
          0xc08a44,
          'wood',
          0.78,
        );
      }
  }
}

function cottage(scene, brushes, x, z, rot, size, theme) {
  const g = group(scene, x, 0, z);
  g.rotation.y = rot;
  g.scale.setScalar(size);
  const b = new Batch(),
    r = seeded(84574 + ~~Math.abs(4 * x));
  const beam = 0x74401f,
    deep = 0x452819,
    pale = 0xffe1a3;
  const roof = [0xde431e, 0xe88824, 0x7a5640][theme];
  const trim = [0xf57630, 0xffb441, 0xaa7753][theme];
  const shutter = [0x287e77, 0x5c8542, 0x356572][theme];
  b.box(0, 0.33, 0, 4.7, 0.82, 3.99, 0x8c8b85, 'cobble', 0.55);
  b.box(0, 1.61, 0, 4.53, 2.02, 3.92, pale, 'plaster', 0.78);
  b.box(0, 2.52, 0, 4.78, 0.23, 4.12, beam, 'wood', 0.79);
  b.box(0, 0.69, 0, 4.69, 0.14, 4.01, beam, 'wood');
  for (const side of [-1, 1]) {
    for (const col of [-2.18, -0.65, 0.65, 2.18])
      b.box(col, 1.43, side * 1.981, 0.205, 2.56, 0.23, beam, 'log', 0.72);
    for (const col of [-1.85, 0, 1.85])
      b.box(side * 2.26, 1.51, col, 0.2, 2.35, 0.17, beam, 'log', 0.73);
    for (let i = 0; i < 6; i++) {
      const u = side * (2.49 - 0.42 * i),
        v = 2.62 + 0.336 * i;
      b.box(u, v, 0, 0.55, 0.35, 4.96, roof, 'shingle', 0.78);
      b.box(u, v + 0.142, 0, 0.56, 0.103, 4.94, trim, 'wood', 0.8);
      b.box(u, v - 0.073, -0.022, 0.528, 0.329, 4.18, deep, 'log', 0.68);
      b.box(u, v + 0.03, 2.495, 0.58, 0.376, 0.19, beam, 'wood', 0.68);
      b.box(u, v + 0.205, 2.51, 0.58, 0.083, 0.2, trim, 'wood');
    }
  }
  b.box(0, 4.64, 0, 0.6, 0.365, 5.04, roof, 'wood');
  b.box(0, 4.755, 0, 0.63, 0.185, 5.17, trim, 'wood');
  for (let i = 0; i < 6; i++)
    b.box(0, 2.76 + i * 0.33, 0, 4.5 - 0.775 * i, 0.34, 3.97, pale, 'plaster', 0.91);
  b.box(0, 3.58, 2, 0.2, 2.07, 0.28, beam, 'log');
  b.box(0, 3.14, 2, 3.6, 0.136, 0.21, beam, 'wood');
  for (const sign of [-1, 1]) {
    b.box(sign * 0.885, 3.27, 2, 0.14, 1.19, 0.24, beam, 'log');
    b.box(sign * 0.499, 3.325, 2.01, 0.6, 0.85, 0.245, deep, 'wood');
    for (const l of [-1, 1]) b.box(sign * 0.495, 3.32 + l * 0.17, 2.15, 0.444, 0.274, 0.03, 0xffbe56);
  }
  b.box(0.005, 0.97, 2.06, 1.26, 2.03, 0.21, deep, 'log');
  b.box(0, 0.995, 2.18, 1.037, 1.87, 0.052, 0x995024, 'log');
  for (let i = 0; i < 6; i++) b.box((i - 2.5) * 0.181, 1, 2.223, 0.011, 1.83, 0.038, beam);
  for (const v of [0.35, 1.21, 1.83]) b.box(0, v, 2.24, 1.075, 0.129, 0.05, 0x794326, 'wood', 0.81);
  b.box(0.34, 0.894, 2.308, 0.109, 0.12, 0.1, 0xf3ad3f);
  b.box(0, 2.17, 2.3, 1.77, 0.134, 0.84, 0x6d3c1c, 'wood');
  b.box(0, 2.256, 2.35, 1.82, 0.142, 0.79, roof, 'shingle');
  b.box(0, 0.102, 2.35, 1.43, 0.236, 0.68, 0xa89d8e, 'stone');
  for (const sign of [-1, 1]) {
    const cx = 1.42 * sign;
    b.box(cx, 1.556, 2.055, 1.026, 1.066, 0.157, deep, 'wood');
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        b.box(
          cx + u * 0.213,
          1.54 + v * 0.223,
          2.148,
          0.361,
          0.378,
          0.02,
          v === 1 ? 0x7aabba : 0x52818b,
        );
        b.box(cx + u * 0.213 - 0.138, 1.645 + v * 0.223, 2.169, 0.041, 0.139, 0.02, 0xade7e8);
      }
    b.box(cx, 2.14, 2.11, 1.29, 0.117, 0.22, beam, 'wood');
    for (const u of [-1, 1]) b.box(cx + 0.587 * u, 1.556, 2.077, 0.184, 1.08, 0.103, shutter, 'log');
    b.box(cx, 0.923, 2.16, 1.212, 0.285, 0.425, 0xad5f31, 'wood', 0.64);
    b.box(cx, 1.024, 2.16, 1.27, 0.112, 0.466, 0x7c4123, 'wood');
    for (let j = 0; j < 6; j++) {
      b.box(cx - 0.49 + j * 0.18, 1.114, 2.238, 0.226, 0.153 + r() * 0.102, 0.242, 0x77a22e, 'leaf');
      garden(
        b,
        cx - 0.47 + j * 0.18,
        1.12,
        2.334,
        0.142 + r() * 0.155,
        pick([0xf83a2b, 0xffc930, 0xfffcdb], r),
        r,
      );
    }
    for (const v of [-0.88, 0.88]) {
      b.box(sign * 2.291, 1.54, v, 0.105, 1.19, 1.08, deep, 'wood');
      for (const m of [-1, 1])
        for (const n of [-1, 1])
          b.box(sign * 2.36, 1.57 + m * 0.241, v + n * 0.222, 0.03, 0.42, 0.387, 0x7098a1);
    }
  }
  for (const a of [-1.73, 1.73]) b.box(a, 2.433, 2.19, 0.221, 0.27, 0.415, deep, 'log');
  const chimney = theme === 0 ? -1.33 : 1.48;
  b.box(chimney, 4.07, -0.55, 0.617, 1.725, 0.681, 0x937b68, 'cobble');
  b.box(chimney, 4.928, -0.55, 0.752, 0.23, 0.761, 0x6d5e59, 'stone');
  b.mesh(g, brushes.lit);
  brushes.contact(g, 0, 0.023, 0, 7.79, 6.83, 0.62);
  const puffs = [];
  const smokeMat = new T.MeshBasicMaterial({
    color: 0xfff5ed,
    opacity: 0.47,
    transparent: true,
    depthWrite: false,
  });
  for (let i = 0; i < 4; i++) {
    const puff = new T.Mesh(new T.BoxGeometry(), smokeMat);
    g.add(puff);
    puffs.push(puff);
  }
  return {
    obj: g,
    animate(t) {
      puffs.forEach((p, i) => {
        const f = (t * 0.18 + i * 0.25) % 1;
        p.position.set(chimney + f * 0.83, 5 + f * 2.45, -0.54);
        p.scale.setScalar(0.1 + 0.29 * Math.sin(f * Math.PI));
      });
    },
  };
}

function hen(scene, brushes, x, z, s) {
  const c = group(scene, x, 0.903, z);
  c.rotation.y = -0.68;
  c.scale.setScalar(s);
  const leg = new Batch(),
    b = new Batch();
  for (const sign of [-1, 1]) {
    leg.box(0.096 * sign, 0.103, 0, 0.049, 0.2, 0.042, 0xfca415);
    leg.box(0.096 * sign, 0.035, 0.046, 0.08, 0.052, 0.151, 0xe58611);
    b.box(0.175 * sign, 0.299, -0.01, 0.076, 0.19, 0.289, 0xf1e7ca, 'cloth', 0.77);
  }
  b.box(0, 0.32, 0, 0.328, 0.307, 0.395, 0xfff9eb, 'cloth', 0.82);
  b.box(0, 0.482, -0.215, 0.211, 0.147, 0.136, 0xf4ebd5);
  b.box(0, 0.546, 0.211, 0.242, 0.262, 0.225, 0xfffcf3);
  b.box(0, 0.713, 0.214, 0.082, 0.104, 0.161, 0xe74424);
  b.box(0, 0.541, 0.368, 0.175, 0.084, 0.126, 0xffb522);
  b.box(0, 0.468, 0.336, 0.086, 0.11, 0.079, 0xe52618);
  for (const sign of [-1, 1]) b.box(0.082 * sign, 0.597, 0.327, 0.037, 0.048, 0.016, 0x1e1516);
  leg.mesh(c, brushes.lit);
  const body = b.mesh(c, brushes.lit);
  brushes.contact(c, 0, 0.018, 0, 0.91, 0.74);
  return (t) => {
    c.rotation.y = -0.96 + Math.sin(t * 0.79) * 0.31;
    c.position.y = 0.903 + Math.max(0, Math.sin(t * 2.09) - 0.865) * 0.48;
    const v = Math.max(0, Math.cos(t * 1.64) - 0.4);
    body.rotation.x = 0.86 * v;
    body.position.y = -0.19 * v;
  };
}

export function village(scene, brushes) {
  const r = seeded(649937);
  const updates = [skyAndHills(scene, brushes)];
  const floor = new Batch(),
    planting = new Batch(),
    wood = new Batch();
  const walk = [0xdbaa62, 0xe3b569, 0xeaba72, 0xcfa060, 0xe7ba79];
  const stones = [0xb9aa8d, 0xc9bda3, 0xab9b85, 0xbdb097];
  const centre = (z) => Math.sin(-0.57 * z - 0.56) * 1.56;
  for (let i = -24; i < 24; i++)
    for (let j = -19; j < 5; j++) {
      const x = i + 0.5,
        z = j + 0.5;
      floor.top(x, 0, z, 1, 1, pick(grassColors, r), 'grass');
      if (z > 2 || z < -16) continue;
      const path =
        Math.abs(x - centre(z)) < 1.44 ||
        (Math.abs(z + 3.24) < 1.1 && Math.abs(x) < 5.9) ||
        (Math.abs(z + 6.46) < 1.22 && Math.abs(x) < 6.97);
      if (path) {
        floor.top(x, 0.005, z, 1, 1, pick(walk, r), 'stone');
        for (let q = 0; q < 4; q++) {
          if (r() < 0.21) continue;
          const u = x + ((q % 2) - 0.5) * 0.5,
            v = z + ((q >> 1) - 0.5) * 0.5;
          floor.box(
            u,
            0.009,
            v,
            0.415 + r() * 0.065,
            0.017 + r() * 0.021,
            0.409 + r() * 0.071,
            pick(stones, r),
            'stone',
            0.69,
            27,
          );
        }
      }
    }
  floor.mesh(scene, brushes.lit, false);
  for (let i = 0; i < 1750; i++) {
    const x = r() * 25 - 12.5,
      z = r() * 14 - 11.65;
    if (
      Math.abs(x - centre(z)) < 1.5 ||
      (Math.abs(z + 6.46) < 1.22 && Math.abs(x) < 6.97) ||
      (Math.abs(z + 3.24) < 1.16 && Math.abs(x) < 5.9) ||
      (Math.abs(x) < 1.22 && z > -0.95)
    )
      continue;
    const blade = 0.075 + r() * 0.21,
      c = pick([0x519029, 0x669f28, 0x82b831, 0xaaca39], r);
    planting.box(x, blade * 0.47, z, 0.028 + r() * 0.048, blade, 0.039, c, 'flat', 0.47, 27);
    if (r() < 0.36)
      planting.box(x + 0.072, blade * 0.24, z, 0.047, blade * 0.55, 0.036, c, 'flat', 0.46, 27);
    if (r() < 0.11)
      garden(
        planting,
        x,
        0.02,
        z,
        0.22 + r() * 0.25,
        pick([0xf73522, 0xffbd12, 0xfffbdd, 0xfffcf1, 0x5570eb], r),
        r,
      );
  }
  // Flowers on both sides of the table, like little islands of colour.
  for (const [x, z, n] of [
    [-2.32, -0.88, 14],
    [2.87, -1.38, 17],
    [1.71, -1.82, 7],
    [-3.24, 0.13, 10],
    [3.38, 0.52, 15],
    [-1.39, -1.35, 9],
    [-4.02, -3.9, 10],
    [4.05, -4.91, 10],
  ]) {
    for (let i = 0; i < n; i++) {
      const dx = x + (r() - 0.5) * 1.08,
        dz = z + (r() - 0.5) * 0.65;
      garden(
        planting,
        dx,
        0.01,
        dz,
        0.255 + r() * 0.35,
        pick([0xff3425, 0xffce19, 0xfffbe2, 0xfffefe, 0xef2d16, 0x7177ff], r),
        r,
      );
    }
  }
  planting.mesh(scene, brushes.lit, false);
  fence(wood, -9.78, -1.93, 6);
  fence(wood, 2.26, -2.26, 7);
  fence(wood, 2.26, -2.26, 2, 1);
  fence(wood, -2.46, -1.93, 2, 1);
  fence(wood, -6, -6.48, 4);
  fence(wood, 1.82, -6.6, 5);
  wood.mesh(scene, brushes.lit);
  const nearOaks = new Batch();
  for (const [x, z, s, k] of [
    [5.95, -3.36, 1.04, 0],
    [-5.64, -2.24, 0.96, 1],
    [7.6, -3.2, 1.2, 2],
    [-9, -4.6, 1.26, 0],
    [3.39, -10.21, 0.68, 2],
    [-2.53, -7.91, 0.55, 0],
    [-3.63, -12.13, 0.72, 1],
    [8.86, -8.53, 1.2, 1],
  ]) {
    oak(nearOaks, x, 0, z, s, r, k);
    brushes.contact(scene, x, 0.012, z, 5 * s, 4 * s, 0.47);
  }
  nearOaks.mesh(scene, brushes.lit);
  const farTrees = new Batch();
  for (let i = -8; i <= 8; i++)
    oak(farTrees, i * 2.4, 0.1, -12.35 - r() * 3.25, 0.48 + r() * 0.44, r, ~~(r() * 3));
  farTrees.mesh(scene, brushes.lit, false, false);
  const houses = [
    cottage(scene, brushes, -5.92, -8.58, -0.187, 0.9, 1),
    cottage(scene, brushes, 6.24, -9.44, 0.12, 0.893, 0),
    cottage(scene, brushes, -0.28, -13.39, 0.27, 0.58, 2),
    cottage(scene, brushes, 11.61, -10.9, -0.6, 1.14, 1),
    cottage(scene, brushes, -12.16, -9.75, 0.48, 1.09, 0),
  ];
  updates.push(...houses.map((h) => h.animate));
  updates.push(hen(scene, brushes, 2.26, -3.48, 0.92));
  return {
    resize(aspect) {
      const narrow = clamp((1.32 - aspect) / 0.9);
      houses[0].obj.position.x = -5.92 + 2.97 * narrow;
      houses[1].obj.position.x = 6.24 - 2.96 * narrow;
      houses[0].obj.position.z = -8.58 - 1.33 * narrow;
      houses[1].obj.position.z = -9.44 - 1.25 * narrow;
    },
    tick(t) {
      for (const fn of updates) fn(t);
    },
  };
}

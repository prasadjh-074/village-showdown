import * as T from 'three';
import { Batch, group, seeded, clamp } from './voxels.js';

function lantern(parent, brushes) {
  const b = new Batch(),
    glass = new Batch();
  const rim = 0x453444,
    iron = 0x372535,
    edge = 0x776059,
    brass = 0xbe7334;
  b.box(0, 0.047, 0, 0.485, 0.09, 0.485, iron, 'stone');
  b.box(0, 0.092, 0, 0.491, 0.028, 0.492, edge);
  b.box(0, 0.144, 0, 0.443, 0.093, 0.443, rim, 'stone');
  b.box(0, 0.193, 0, 0.402, 0.036, 0.403, brass);
  b.box(0, 0.518, 0, 0.417, 0.046, 0.417, brass);
  b.box(0, 0.565, 0, 0.458, 0.076, 0.459, iron);
  b.box(0, 0.622, 0, 0.505, 0.053, 0.5, edge, 'stone');
  b.box(0, 0.673, 0, 0.407, 0.066, 0.421, rim, 'stone');
  b.box(0, 0.729, 0, 0.323, 0.058, 0.326, iron);
  b.box(0, 0.768, 0, 0.176, 0.06, 0.195, brass);
  for (const sign of [-1, 1]) {
    for (const u of [-1, 1]) {
      b.box(sign * 0.187, 0.337, 0.187 * u, 0.044, 0.432, 0.044, rim);
      b.box(sign * 0.188, 0.165, 0.19 * u, 0.056, 0.056, 0.056, 0xeaa044);
      b.box(sign * 0.187, 0.53, 0.191 * u, 0.048, 0.048, 0.049, 0xeaa044);
    }
    b.box(sign * 0.107, 0.862, 0, 0.038, 0.163, 0.045, rim);
    b.box(sign * 0.085, 0.955, 0, 0.043, 0.057, 0.044, rim);
  }
  b.box(0, 0.975, 0, 0.159, 0.043, 0.045, rim);
  glass.box(0, 0.351, 0, 0.352, 0.331, 0.352, 0xff951e);
  for (const s of [-1, 1]) {
    glass.box(0, 0.336, s * 0.178, 0.235, 0.227, 0.012, 0xffdc35);
    glass.box(s * 0.178, 0.336, 0, 0.012, 0.223, 0.234, 0xffd945);
    glass.box(0, 0.359, s * 0.186, 0.128, 0.185, 0.013, 0xfffeab);
    glass.box(s * 0.186, 0.359, 0, 0.013, 0.185, 0.146, 0xfffeab);
    glass.box(0.064, 0.298, s * 0.195, 0.051, 0.054, 0.013, 0xfff6a2);
  }
  b.mesh(parent, brushes.lit);
  glass.mesh(parent, brushes.unlit, false, false);
  brushes.contact(parent, 0, 0.009, 0, 1.033, 0.968, 0.88);
  const light = brushes.glow(parent, 0, 0.349, 0.28, 0.99, 0xff9c22, 0.35);
  const ember = brushes.glow(parent, 0.23, 0.351, 0.051, 0.86, 0xffa113, 0.3);
  const shine = new T.PointLight(0xff941f, 0.415, 1.71, 1.45);
  shine.position.set(0.02, 0.388, 0.089);
  parent.add(shine);
  return (t) => {
    const f = Math.sin(t * 9) * 0.035 + Math.sin(t * 2.39) * 0.06 + Math.cos(t * 11.5) * 0.016;
    light.material.opacity = 0.38 + f;
    ember.material.opacity = 0.25 + f;
    shine.intensity = 0.56 + f;
  };
}

function pot(parent, brushes) {
  const b = new Batch();
  b.box(0, 0.04, 0, 0.35, 0.075, 0.35, 0x713625, 'stone', 0.7);
  b.box(0, 0.185, 0, 0.393, 0.24, 0.393, 0xbb4927, 'stone', 0.57);
  b.box(0, 0.304, 0, 0.452, 0.083, 0.452, 0x923319, 'stone', 0.81);
  b.box(0, 0.343, 0, 0.478, 0.07, 0.478, 0xd56435, 'stone', 0.79);
  b.box(0, 0.372, 0, 0.393, 0.03, 0.392, 0x542915, 'stone');
  for (const s of [-1, 1]) {
    b.box(s * 0.096, 0.195, 0.203, 0.029, 0.05, 0.012, 0xe8713b);
    b.box(s * 0.126, 0.234, 0.201, 0.029, 0.031, 0.012, 0xe8713b);
    b.box(s * 0.104, 0.212, 0.206, 0.025, 0.022, 0.01, 0xf29a52);
  }
  b.box(0, 0.161, 0.202, 0.111, 0.055, 0.011, 0xe0703a);
  b.box(0, 0.6, 0, 0.042, 0.441, 0.04, 0x42801a);
  b.box(-0.046, 0.768, 0.003, 0.051, 0.168, 0.049, 0x588d14);
  for (const s of [-1, 1]) {
    const ht = 0.51 + s * 0.066;
    b.box(s * 0.072, ht, 0, 0.177, 0.069, 0.159, 0x428a1b, 'leaf');
    b.box(s * 0.152, ht + 0.046, 0, 0.151, 0.089, 0.165, 0x65b322, 'leaf');
    b.box(s * 0.222, ht + 0.108, 0, 0.089, 0.074, 0.14, 0x8acd26);
  }
  b.box(0.112, 0.542, 0.038, 0.042, 0.35, 0.069, 0x2a860e);
  b.box(0.172, 0.715, 0.036, 0.157, 0.051, 0.092, 0xfffcda);
  b.box(0.172, 0.715, 0.036, 0.053, 0.159, 0.093, 0xfffceb);
  b.box(0.172, 0.716, 0.1, 0.055, 0.054, 0.037, 0xffb115);
  b.box(-0.046, 0.832, 0, 0.218, 0.116, 0.167, 0xbb2412);
  b.box(-0.046, 0.929, 0, 0.298, 0.171, 0.191, 0xff3724, 'cloth', 0.81);
  b.box(-0.087, 1.01, 0, 0.172, 0.056, 0.132, 0xff4c29);
  b.box(0.073, 0.995, 0, 0.072, 0.089, 0.108, 0xe71c13);
  b.box(-0.108, 0.961, 0.102, 0.086, 0.06, 0.021, 0xff9560);
  b.box(-0.015, 0.888, 0.105, 0.152, 0.058, 0.022, 0xff1b16);
  b.mesh(parent, brushes.lit);
  brushes.contact(parent, 0, 0.006, 0, 0.887, 0.894, 0.87);
}

export function createTable(scene, brushes) {
  const base = group(scene, 0, 1.38, 0.46),
    top = group(base);
  const b = new Batch(),
    r = seeded(93420);
  b.box(0, -0.174, 1.8, 5.94, 0.19, 3.6, 0x472314, 'wood');
  b.box(0, -0.114, 1.82, 5.956, 0.103, 3.61, 0x5e311a, 'wood');
  const planks = [0xb06a36, 0xc1793b, 0xb97539, 0xb4713c, 0xbc7b40, 0xbd7939, 0xad6534, 0xb37038];
  for (let i = 0; i < 8; i++) {
    const z = i * 0.456 + 0.224;
    b.box(0, -0.056, z, 5.943, 0.112, 0.446, planks[i], 'wood', 0.74);
    b.box(0, 0.001, z - 0.212, 5.936, 0.004, 0.022, 0xe09b54, 'wood');
    b.box(0, -0.001, z + 0.213, 5.936, 0.006, 0.02, 0x85441e, 'wood');
    for (let n = 0; n < 14; n++) {
      b.top(
        (r() - 0.5) * 5.43,
        0.0025 + r() * 0.0009,
        z + (r() - 0.5) * 0.36,
        0.06 + r() * 0.39,
        0.011 + r() * 0.018,
        r() > 0.45 ? 0xa05b2c : 0xd38d4c,
      );
    }
    for (const sign of [-1, 1]) {
      b.box(sign * 2.68, 0.001, z, 0.068, 0.017, 0.061, 0x744126, 'stone');
      b.box(sign * 2.68, 0.011, z, 0.048, 0.015, 0.037, 0x91613f, 'stone');
    }
  }
  for (const s of [-1, 1]) {
    b.box(s * 2.967, -0.082, 1.827, 0.118, 0.193, 3.691, 0x804729, 'log');
    b.box(s * 2.843, -0.036, 1.826, 0.149, 0.125, 3.687, 0x794025, 'log');
    for (let i = 0; i < 6; i++) {
      b.box(s * 2.845, 0.024, 0.22 + 0.631 * i, 0.082, 0.02, 0.081, 0x423333);
      b.box(s * 2.845, 0.039, 0.22 + 0.631 * i, 0.061, 0.02, 0.061, 0xa08361);
    }
  }
  b.mesh(top, brushes.lit);
  const lamp = group(base, 0, 0, 0.714);
  lamp.rotation.y = 0.391;
  const tick = lantern(lamp, brushes);
  const flowers = group(base, 0, 0, 0.727);
  flowers.rotation.y = -0.334;
  pot(flowers, brushes);
  return {
    resize(aspect) {
      const wide = Math.max(0.615, aspect / 1.6);
      top.scale.x = wide;
      const x = aspect * (1.265 + 0.159 * clamp((0.84 - aspect) / 0.42));
      lamp.position.x = -x;
      flowers.position.x = x;
      const size = clamp(aspect * 0.84, 0.37, 0.82);
      lamp.scale.setScalar(size);
      flowers.scale.setScalar(size);
    },
    tick,
  };
}

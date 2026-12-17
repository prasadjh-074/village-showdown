import { outfits } from './outfits.js';
import { Batch, group, clamp, smooth } from './voxels.js';

const skin = 0xf2a36e,
  skinMid = 0xd6784c,
  skinLight = 0xffbb80,
  cheek = 0xf17354;
const dark = 0x42201a,
  hair = 0x703822,
  chestnut = 0x8c4423,
  brow = 0x47221a;
const gold = 0xffb52a,
  lemon = 0xffec8f,
  bronze = 0xad591c;
const red = 0xce3524,
  shirt = 0xffe6bd,
  cuff = 0xd5af7b;
const leather = 0x864221;
const tableY = 1.38;

function hat(parent, brushes, skin) {
  const dye = outfits[skin];
  const pivot = group(parent, 0, 0.361, 0);
  pivot.rotation.z = -0.042;
  const h = new Batch();
  // Woven, terraced brim and crown.
  h.box(0, -0.019, 0, 1.39, 0.084, 1.115, skin ? dye.hat[0] : 0x9c4f1a, 'straw');
  h.box(0, 0.014, 0, 1.56, 0.091, 0.948, skin ? dye.hat[0] : 0xd78a25, 'straw', 0.75);
  h.box(0, 0.014, 0.007, 1.438, 0.091, 1.09, skin ? dye.hat[1] : 0xe39b34, 'straw', 0.71);
  h.box(0, 0.014, 0.009, 1.3, 0.091, 1.206, skin ? dye.hat[1] : 0xe8a139, 'straw', 0.76);
  h.box(0, 0.071, 0, 1.57, 0.056, 0.972, skin ? dye.hat[2] : 0xffcb55, 'straw');
  h.box(0, 0.071, 0.007, 1.452, 0.056, 1.098, skin ? dye.hat[2] : 0xffdc67, 'straw');
  h.box(0, 0.071, 0.009, 1.317, 0.056, 1.216, skin ? dye.hat[2] : 0xffd762, 'straw');
  h.box(0, 0.177, 0, 1.021, 0.225, 0.891, skin ? dye.hat[1] : 0xf0aa36, 'straw', 0.8);
  h.box(0, 0.296, 0, 0.943, 0.074, 0.83, skin ? dye.hat[1] : 0xfbc950, 'straw', 0.86);
  h.box(0, 0.334, 0, 0.822, 0.04, 0.719, skin ? dye.hat[2] : 0xffdf7a, 'straw');
  h.box(0, 0.157, 0, 1.055, 0.121, 0.922, dye.band[0], 'cloth');
  h.box(0, 0.181, 0, 1.069, 0.083, 0.935, dye.band[1], 'cloth');
  h.box(0, 0.216, 0, 1.073, 0.024, 0.94, dye.band[2]);
  for (const sign of [-1, 1]) {
    h.box(sign * 0.56, 0.088, 0.369, 0.143, 0.061, 0.224, skin ? dye.hat[2] : 0xffd65c, 'straw');
    h.box(sign * 0.505, 0.111, 0.217, 0.07, 0.041, 0.13, skin ? dye.hat[1] : 0xeb9d36, 'straw');
    h.box(sign * 0.433, 0.044, 0.623, 0.131, 0.017, 0.008, skin ? dye.hat[0] : 0xcc7721);
    h.box(sign * 0.211, 0.047, 0.623, 0.081, 0.013, 0.008, skin ? dye.hat[2] : 0xffef97);
  }
  // A brass pin with two stepped laurel leaves.
  h.box(0.386, 0.168, 0.491, 0.146, 0.151, 0.057, 0x9a501c);
  h.box(0.387, 0.184, 0.517, 0.147, 0.15, 0.038, gold);
  h.box(0.397, 0.19, 0.542, 0.089, 0.091, 0.031, 0x088058);
  h.box(0.416, 0.203, 0.563, 0.043, 0.042, 0.012, 0x5df495);
  for (let i = 0; i < 4; i++) {
    h.box(
      0.471 + i * 0.058,
      0.245 + i * 0.043,
      0.484,
      0.083,
      0.083,
      0.035,
      i === 3 ? 0x8acc35 : 0x378d23,
    );
    h.box(
      0.466 + i * 0.032,
      0.289 + i * 0.066,
      0.46,
      0.068,
      0.114,
      0.041,
      i === 3 ? 0x73c933 : 0x228643,
    );
  }
  h.box(0.524, 0.393, 0.49, 0.025, 0.135, 0.015, 0xa7e255);
  h.box(0.57, 0.501, 0.49, 0.022, 0.067, 0.015, 0xadf85c);
  h.mesh(pivot, brushes.lit);
  return pivot;
}

function makeEye(parent, sign, brushes) {
  const root = group(parent, sign * 0.221, 0.079, 0.437);
  const blink = group(root);
  const white = new Batch();
  white.box(0, 0, 0.006, 0.188, 0.146, 0.049, 0x5e2f22);
  white.box(0, -0.013, 0.036, 0.18, 0.123, 0.024, 0xfff9dc);
  white.box(0, 0.066, 0.043, 0.196, 0.03, 0.024, 0x56251b);
  white.mesh(blink, brushes.lit, false);
  const pupil = new Batch();
  pupil.box(0, -0.006, 0.063, 0.104, 0.126, 0.019, 0x153f32);
  pupil.box(0, -0.032, 0.077, 0.088, 0.072, 0.016, 0x16915a);
  pupil.box(-0.01, 0.004, 0.087, 0.06, 0.088, 0.018, 0x141617);
  pupil.box(0.019, -0.049, 0.091, 0.034, 0.019, 0.01, 0x5cdb73);
  pupil.box(-0.026, 0.028, 0.104, 0.038, 0.037, 0.013, 0xfffdf1);
  const iris = pupil.mesh(blink, brushes.unlit, false, false);
  const browPivot = group(root, 0, 0.126, 0.042),
    arch = new Batch();
  arch.box(-0.004 * sign, 0.001, 0.001, 0.227, 0.058, 0.063, brow, 'cloth', 0.67);
  arch.box(sign * -0.022, 0.03, 0.003, 0.19, 0.029, 0.061, 0x6e371e);
  arch.box(sign * 0.112, -0.014, 0, 0.049, 0.043, 0.057, brow);
  arch.mesh(browPivot, brushes.lit);
  return (x, y, openness, mood, puzzle) => {
    blink.scale.y = 0.085 + 0.915 * openness;
    iris.position.set(-sign * 0.014 + x, y, 0);
    browPivot.position.y = 0.135 + 0.029 * mood + sign * puzzle * 0.043;
    browPivot.rotation.z = sign * (0.048 - 0.18 * mood) + puzzle * 0.16;
  };
}

function face(parent, brushes) {
  const pivot = group(parent, 0, 2.354, 0);
  const f = new Batch();
  f.box(0, 0.027, -0.022, 0.93, 0.799, 0.872, skin, 'skin', 0.84);
  f.box(0, 0.05, 0.373, 0.885, 0.619, 0.097, skin, 'skin', 0.92);
  f.box(0, 0.205, -0.16, 0.965, 0.573, 0.641, hair, 'cloth', 0.68);
  f.box(0, 0.34, 0.273, 0.91, 0.069, 0.318, chestnut, 'cloth');
  f.box(-0.233, 0.29, 0.414, 0.301, 0.091, 0.047, hair);
  f.box(-0.274, 0.242, 0.423, 0.103, 0.068, 0.044, chestnut);
  f.box(0.172, 0.311, 0.419, 0.249, 0.054, 0.044, hair);
  for (const s of [-1, 1]) {
    // Ears, sideburns and warm squares of sunburn.
    f.box(s * 0.48, 0.004, -0.006, 0.149, 0.237, 0.227, skinMid, 'skin', 0.74);
    f.box(s * 0.501, 0.012, 0.081, 0.103, 0.186, 0.103, skin, 'skin', 0.76);
    f.box(s * 0.514, 0.003, 0.142, 0.057, 0.098, 0.015, 0xc46541);
    f.box(s * 0.451, 0.212, 0.291, 0.068, 0.239, 0.289, hair, 'cloth');
    f.box(s * 0.432, 0.172, 0.421, 0.077, 0.192, 0.066, chestnut, 'cloth', 0.68);
    f.box(s * 0.445, -0.203, 0.134, 0.081, 0.349, 0.55, hair, 'cloth');
    f.box(s * 0.395, -0.192, 0.416, 0.111, 0.294, 0.075, hair, 'cloth');
    f.box(s * 0.365, -0.092, 0.451, 0.069, 0.09, 0.036, 0x9c4d29, 'cloth');
    f.box(s * 0.275, -0.071, 0.434, 0.139, 0.066, 0.016, cheek, 'skin');
    f.box(s * 0.322, -0.069, 0.448, 0.038, 0.024, 0.015, 0xffae78);
    f.box(s * 0.28, -0.06, 0.45, 0.026, 0.024, 0.016, 0xffb18a);
    f.box(s * 0.17, -0.084, 0.451, 0.024, 0.023, 0.018, 0xbc5b37);
    f.box(s * 0.374, 0.052, 0.429, 0.024, 0.084, 0.02, skinMid);
    f.box(s * 0.276, 0.206, 0.423, 0.139, 0.032, 0.014, skinLight);
  }
  f.box(-0.512, -0.115, 0.119, 0.073, 0.093, 0.064, gold);
  f.box(-0.513, -0.138, 0.158, 0.045, 0.049, 0.014, lemon);
  // A square beard with a stepped silhouette, split moustache and projecting nose.
  f.box(0, -0.286, 0.094, 0.867, 0.231, 0.722, dark, 'cloth', 0.84);
  f.box(0, -0.341, 0.201, 0.704, 0.191, 0.575, hair, 'cloth', 0.81);
  f.box(0, -0.435, 0.178, 0.538, 0.099, 0.545, dark, 'cloth');
  f.box(0, -0.238, 0.448, 0.565, 0.137, 0.047, 0xa74a28);
  f.box(0, -0.253, 0.474, 0.299, 0.086, 0.037, 0x341712);
  f.box(0, -0.278, 0.495, 0.153, 0.039, 0.028, 0xe76b50);
  f.box(0, -0.323, 0.47, 0.213, 0.044, 0.06, 0x9c4d28);
  for (const s of [-1, 1]) {
    f.box(s * 0.233, -0.285, 0.469, 0.142, 0.192, 0.061, 0x72341c, 'cloth');
    f.box(s * 0.289, -0.238, 0.491, 0.148, 0.145, 0.05, 0x904222, 'cloth', 0.74);
    f.box(s * 0.255, -0.355, 0.495, 0.061, 0.094, 0.033, 0x532516);
    f.box(s * 0.139, -0.404, 0.487, 0.047, 0.056, 0.021, chestnut);
    f.box(s * 0.142, -0.165, 0.513, 0.254, 0.121, 0.137, 0x74381b, 'cloth', 0.6);
    f.box(s * 0.249, -0.195, 0.525, 0.148, 0.12, 0.085, chestnut, 'cloth', 0.69);
    f.box(s * 0.312, -0.222, 0.508, 0.08, 0.097, 0.095, 0x69321c, 'cloth');
    f.box(s * 0.16, -0.122, 0.577, 0.181, 0.036, 0.026, 0xac5c2d);
  }
  f.box(0, -0.024, 0.496, 0.155, 0.222, 0.161, 0xe68a54, 'skin', 0.72);
  f.box(0, -0.061, 0.594, 0.207, 0.168, 0.176, 0xf29961, 'skin', 0.77);
  f.box(0, 0.014, 0.617, 0.213, 0.037, 0.138, skinLight, 'skin', 0.95);
  f.box(0.021, -0.096, 0.681, 0.149, 0.049, 0.018, 0xdc7646);
  f.box(-0.057, -0.029, 0.688, 0.065, 0.039, 0.012, 0xffbc84);
  f.mesh(pivot, brushes.lit);
  const grin = new Batch()
    .box(0, -0.248, 0.498, 0.25, 0.049, 0.023, 0xfff2ce)
    .mesh(pivot, brushes.lit, false);
  const eyes = [makeEye(pivot, -1, brushes), makeEye(pivot, 1, brushes)];

  return { pivot, grin, eyes };
}

function torso(parent, brushes, skinIndex) {
  const [deepTeal, teal, lightTeal] = outfits[skinIndex].coat;
  const b = new Batch();
  b.box(0, 1.14, -0.082, 1.057, 1.357, 0.665, deepTeal, 'cloth', 0.63);
  b.box(0, 1.614, -0.021, 1.049, 0.556, 0.711, teal, 'cloth', 0.78);
  b.box(0, 1.674, 0.318, 0.513, 0.593, 0.093, shirt, 'cloth');
  b.box(0, 1.881, 0.048, 0.485, 0.306, 0.516, skinMid, 'skin');
  for (const s of [-1, 1]) {
    b.box(s * 0.418, 1.578, 0.234, 0.286, 0.646, 0.323, teal, 'cloth', 0.7);
    b.box(s * 0.313, 1.643, 0.393, 0.141, 0.486, 0.047, deepTeal, 'cloth', 0.64);
    b.box(s * 0.279, 1.64, 0.427, 0.037, 0.511, 0.019, 0xfbbc4b);
    b.box(s * 0.444, 1.587, 0.407, 0.129, 0.135, 0.043, leather, 'cloth');
    b.box(s * 0.444, 1.615, 0.442, 0.091, 0.084, 0.043, gold);
    b.box(s * 0.433, 1.635, 0.468, 0.033, 0.034, 0.015, lemon);
    b.box(s * 0.337, 1.86, 0.202, 0.412, 0.136, 0.424, lightTeal, 'cloth', 0.76);
    b.box(s * 0.312, 1.844, 0.386, 0.208, 0.122, 0.108, 0xffdf97, 'cloth');
    b.box(s * 0.186, 1.766, 0.402, 0.133, 0.107, 0.095, 0xf9d48c, 'cloth');
  }
  b.box(0, 1.876, 0.403, 0.628, 0.127, 0.106, 0x982a1e, 'cloth');
  b.box(0, 1.826, 0.449, 0.479, 0.111, 0.051, red, 'cloth');
  b.box(0, 1.685, 0.399, 0.154, 0.221, 0.078, 0xc4321e, 'cloth');
  b.box(0, 1.739, 0.456, 0.231, 0.217, 0.118, bronze, 'cloth');
  b.box(0, 1.756, 0.494, 0.204, 0.196, 0.094, gold, 'cloth', 0.85);
  b.box(0, 1.756, 0.548, 0.134, 0.142, 0.043, 0x076848);
  b.box(0, 1.742, 0.575, 0.087, 0.101, 0.014, 0x18dc7c);
  b.box(-0.023, 1.785, 0.581, 0.052, 0.04, 0.016, 0x96ffd2);
  for (let i = 0; i < 6; i++) {
    b.box(0.43 - 0.133 * i, 1.788 - 0.098 * i, 0.459, 0.188, 0.144, 0.041, leather, 'cloth', 0.76);
    b.box(0.443 - 0.133 * i, 1.838 - 0.098 * i, 0.482, 0.116, 0.039, 0.023, 0xb96630);
  }
  return b.mesh(parent, brushes.lit);
}

function arm(parent, brushes, sign) {
  const joint = group(parent, 0.629 * sign, 1.636, 0.052);
  const upper = new Batch();
  upper.box(0.012 * sign, 0, 0.045, 0.35, 0.41, 0.424, shirt, 'cloth', 0.78);
  upper.box(sign * 0.031, -0.058, 0.152, 0.342, 0.374, 0.319, 0xf6d3a2, 'cloth', 0.75);
  upper.box(sign * 0.03, -0.052, 0.293, 0.362, 0.368, 0.102, cuff, 'cloth');
  upper.box(sign * 0.027, 0.061, 0.308, 0.366, 0.123, 0.126, shirt, 'cloth');
  const sleeve = upper.mesh(joint, brushes.lit);
  const elbow = group(joint, 0, -0.081, 0.224);
  const forearm = new Batch();
  forearm.box(0, 0, 0.202, 0.306, 0.307, 0.401, skinMid, 'skin');
  forearm.box(0, 0.004, 0.267, 0.342, 0.336, 0.215, leather, 'cloth', 0.75);
  for (let i = 0; i < 2; i++)
    forearm.box(0, 0.002, 0.18 + 0.167 * i, 0.36, 0.359, 0.048, 0xaf6633, 'cloth', 0.81);
  forearm.box(0, 0.184, 0.266, 0.132, 0.036, 0.134, bronze);
  forearm.box(0, 0.203, 0.256, 0.102, 0.026, 0.114, gold);
  forearm.box(0, 0.002, 0.486, 0.336, 0.299, 0.246, skin, 'skin', 0.8);
  forearm.box(0, 0.009, 0.58, 0.314, 0.289, 0.109, skinLight, 'skin', 0.77);
  for (let i = -1; i <= 1; i++) {
    forearm.box(i * 0.102, -0.017, 0.64, 0.095, 0.174, 0.031, skin, 'skin', 0.78);
    forearm.box(i * 0.102, 0.047, 0.662, 0.086, 0.059, 0.019, skinLight);
  }
  forearm.box(-sign * 0.161, 0.026, 0.546, 0.102, 0.156, 0.139, skinMid, 'skin');
  forearm.box(-sign * 0.167, 0.049, 0.573, 0.095, 0.133, 0.087, skinLight, 'skin');
  forearm.mesh(elbow, brushes.lit);
  const shadow = brushes.contact(parent, sign * 0.624, tableY + 0.009, 0.791, 0.83, 0.761, 0.69);
  return (raise, travel, tension, move) => {
    joint.position.x = sign * (0.629 + 0.04 * raise + travel);
    joint.position.y = 1.636 + raise * 0.136 + 0.035 * tension;
    sleeve.rotation.x = -0.26 * raise;
    elbow.rotation.x = -1.02 * raise - 0.075 * tension;
    elbow.rotation.y = -sign * (0.115 - 0.09 * raise + 0.09 * move);
    elbow.rotation.z = sign * 0.04 * raise;
    shadow.material.opacity = 0.69 * (1 - 0.8 * raise);
  };
}

export function merchant(scene, brushes) {
  const base = group(scene, 0, tableY, 0);
  const local = group(base, 0, -tableY, 0);
  const lift = group(local),
    body = group(lift);
  let jacket = torso(body, brushes, 0);
  const { pivot, grin, eyes } = face(body, brushes);
  let cap = hat(pivot, brushes, 0);
  const left = arm(local, brushes, -1),
    right = arm(local, brushes, 1);
  brushes.contact(local, 0, tableY + 0.009, 0.57, 1.91, 0.705, 0.62);
  return {
    base,
    dress(index) {
      jacket.removeFromParent();
      jacket.geometry.dispose();
      cap.removeFromParent();
      cap.traverse((object) => object.geometry?.dispose());
      jacket = torso(body, brushes, index);
      cap = hat(pivot, brushes, index);
    },
    tick(t, anim, gaze, still) {
      const { shake, throwing, win, lose, draw, reveal, phase, fidget } = anim;
      const amt = still ? 0 : 1;
      const idle = Math.sin(t * 2.48) * amt;
      const laugh = win * amt * (0.5 + 0.5 * Math.sin(t * 17));
      const bounce = idle * 0.008 + Math.sin(t * 5.7) * 0.002 * amt;
      const pout = lose * amt * Math.sin(t * 16) * 0.055;
      body.position.y = bounce + 0.061 * laugh - 0.094 * lose - 0.034 * shake;
      body.rotation.z = (Math.sin(t * 1.3) * 0.009 + 0.024 * fidget) * amt - 0.053 * draw;
      body.rotation.x = 0.047 * lose;
      pivot.rotation.y =
        amt * (0.069 * Math.sin(t * 0.76) + 0.041 * Math.sin(t * 1.45) - 0.051) +
        gaze.x * 0.13 +
        pout * 2;
      pivot.rotation.x =
        0.013 + gaze.y * 0.069 + 0.016 * idle + 0.145 * lose - 0.056 * win + 0.077 * shake;
      pivot.rotation.z = -0.014 + Math.sin(t * 1.13) * amt * 0.022 - 0.153 * draw + 0.06 * fidget;
      const blink = Math.min(
        1,
        Math.abs(((t + 1.86) % 4.17) - 2.89) * 11,
        Math.abs(((t + 0.81) % 6.41) - 4.25) * 14,
      );
      const mood = clamp(win - lose - 0.51 * throwing + 0.55 * fidget, -1, 1);
      for (const eye of eyes)
        eye(
          0.012 * gaze.x,
          -0.008 * gaze.y,
          still ? 1 : blink * (1 - 0.3 * lose),
          mood,
          draw + fidget * 0.35,
        );
      grin.visible = win > 0.22;
      const j = win * (0.85 + 0.2 * laugh),
        a = shake * 0.79 + 0.44 * reveal;
      left(j + 0.12 * throwing, 0, lose, 0);
      right(Math.max(a, j * 0.86), 0.157 * throwing, lose, phase === 'ready' ? 1 : 0);
    },
  };
}

export function playerArm(camera, brushes, index) {
  const coat = outfits[index]?.coat ?? [0x1f6b87, 0x119294, 0x33c7b8];
  const hand = group(camera);
  const b = new Batch();
  b.box(0, -0.31, 0.003, 0.287, 0.48, 0.31, coat[0], 'cloth');
  b.box(0, -0.103, 0, 0.303, 0.159, 0.325, coat[1], 'cloth', 0.91);
  b.box(0, -0.146, 0, 0.318, 0.039, 0.334, coat[2]);
  b.box(0, -0.032, 0, 0.314, 0.036, 0.334, 0x9b4e28);
  b.box(0, 0.027, 0, 0.294, 0.086, 0.315, 0xb46736, 'cloth');
  b.box(0, 0.038, 0.16, 0.103, 0.07, 0.023, gold);
  b.box(0, 0.18, -0.017, 0.29, 0.258, 0.285, skin, 'skin', 0.73);
  b.box(0, 0.315, -0.015, 0.265, 0.047, 0.256, skinLight, 'skin');
  b.box(0.118, 0.205, 0.056, 0.118, 0.162, 0.162, skinLight, 'skin');
  for (let k = 0; k < 3; k++)
    b.box(-0.146, 0.254, (k - 1) * 0.08 - 0.027, 0.027, 0.11, 0.074, skinMid, 'skin');
  b.mesh(hand, brushes.lit, false, false);
  return hand;
}

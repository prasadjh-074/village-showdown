import * as T from 'three';
import { brushes, clamp, seeded, smooth, mix } from './voxels.js';
import { village } from './landscape.js';
import { merchant, playerArm } from './merchant.js';
import { software } from './software.js';
import { collectibles } from './items.js';
import { createTable } from './table.js';

function pollen(scene) {
  const r = seeded(7734),
    geom = new T.BufferGeometry(),
    count = 76;
  const data = Array.from({ length: count }, () => [
    r() * 14 - 7,
    r() * 4 + 0.1,
    r() * 8.6 - 6.5,
    0.3 + r() * 0.4,
  ]);
  const coords = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geom.setAttribute('position', coords);
  const material = new T.PointsMaterial({
    color: 0xffed91,
    transparent: true,
    opacity: 0.72,
    size: 0.021,
    sizeAttenuation: true,
    depthWrite: false,
  });
  const dots = new T.Points(geom, material);
  dots.frustumCulled = false;
  scene.add(dots);
  return (t, still) => {
    dots.visible = !still;
    for (let i = 0; i < count; i++) {
      const [x, y, z, k] = data[i];
      const a = ((x + 7 + t * k * 0.29) % 14) - 7;
      coords.setXYZ(i, a, (y + t * 0.11 * k + 0.13 * Math.sin(t * k + i)) % 4.1, z);
    }
    coords.needsUpdate = true;
  };
}

export function framePose(game, now, still = false, chat = false) {
  const phase = game.phase;
  const time = Math.max(0, now - game.since);
  const active = phase === 'count',
    shoot = phase === 'shoot',
    result = phase === 'result',
    finished = phase === 'finished';
  const reveal = shoot ? 1 : result ? 1 - smooth((time - 920) / 430) : 0;
  const attack = active ? (still ? 1 : smooth(time / 130)) : reveal;
  const pulse = active ? Math.sin(Math.PI * ((time / game.step) % 1)) ** 2 : 0;
  const react = result
    ? still
      ? 0.85
      : smooth(time / 165) * (1 - smooth((time - 920) / 418))
    : finished
      ? 0.55
      : 0;
  return {
    phase,
    time,
    shake: still ? 0 : pulse,
    throwing: attack,
    reveal,
    win: game.result === -1 ? react : 0,
    lose: game.result === 1 ? react : 0,
    draw: game.result === 0 ? react : 0,
    fidget: chat && !still ? 0.8 : 0,
  };
}

export function world(canvas, sources) {
  const spare = document.getElementById('postcard');
  const options = { antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false };
  const context = canvas.getContext('webgl2', options);
  const renderer = context ? new T.WebGLRenderer({ canvas, context, ...options }) : null;
  const items = renderer ? collectibles(renderer, sources) : null;
  const stage = new T.Group();
  const scene = new T.Scene();
  scene.background = new T.Color(0x81ceff);
  scene.fog = new T.Fog(0xaddcfe, 6.5, 47);
  const camera = new T.PerspectiveCamera(42, 1, 0.06, 88);
  scene.add(camera, stage);
  const mats = brushes();
  const ambient = new T.HemisphereLight(0xe6f3ff, 0xffdabc, 1.52);
  const sun = new T.DirectionalLight(0xfff3ce, 3.17);
  const fill = new T.DirectionalLight(0xb3e7ff, 0.58);
  fill.position.set(4.3, 4.6, -8.3);
  sun.position.set(-11, 16, 6.8);
  sun.target.position.set(0, 0.4, -2);
  scene.add(ambient, sun, sun.target, fill);
  if (renderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    sun.castShadow = true;
    const mapSize = matchMedia('(pointer:coarse)').matches ? 1024 : 2048;
    sun.shadow.mapSize.set(mapSize, mapSize);
    const sc = sun.shadow.camera;
    Object.assign(sc, { left: -10, right: 10, bottom: -9, top: 11, near: 1, far: 39 });
    sc.updateProjectionMatrix();
    sun.shadow.bias = -0.00017;
    sun.shadow.normalBias = 0.009;
  }
  const surroundings = village(stage, mats),
    table = createTable(stage, mats),
    rival = merchant(scene, mats);
  let soft = null;
  function useCPU() {
    if (!soft) soft = software(spare, mats.lit.map.image);
    spare.hidden = false;
    document.querySelector('#game').classList.remove('models');
  }
  if (!renderer) useCPU();
  const dust = pollen(scene);
  let hand = playerArm(camera, mats);
  function dress(own, other = 0) {
    hand.removeFromParent();
    hand.traverse((object) => object.geometry?.dispose());
    hand = playerArm(camera, mats, own);
    rival.dress(other);
    shadowTime = -1000;
  }
  let aspect = 1,
    w = 0,
    h = 0,
    scale = 1,
    limit = 1.6,
    lastPixelRatio = 0;
  let prev = 0,
    average = 16,
    observations = 0,
    shadowTime = -1000;
  const gaze = { x: 0, y: 0 };
  function resize(width, height) {
    w = Math.max(1, width);
    h = Math.max(1, height);
    items?.realign();
    aspect = w / h;
    const ratio = Math.max(0.65, Math.min(devicePixelRatio || 1, limit, Math.sqrt(2700000 / (w * h))));
    if (soft) soft.resize(w, h);
    else {
      if (lastPixelRatio !== ratio) {
        renderer.setPixelRatio(ratio);
        lastPixelRatio = ratio;
      }
      renderer.setSize(w, h, false);
    }
    shadowTime = -1000;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    scale = clamp(0.728 + aspect * 0.185, 0.73, 0.953);
    rival.base.scale.setScalar(scale);
    table.resize(aspect);
    surroundings.resize(aspect);
  }
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    useCPU();
    resize(w, h);
    window.dispatchEvent(new Event('resize'));
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (!renderer) return;
    soft = null;
    spare.hidden = true;
    document.querySelector('#game').classList.add('models');
    window.dispatchEvent(new Event('resize'));
  });
  function render(now, game, point, still, chat) {
    const t = still ? 0 : now / 1000,
      anim = framePose(game, now, still, chat);
    const dt = clamp(now - prev, 0, 110);
    if (!soft && !still && dt < 90 && prev > 0 && observations < 195) {
      average = average * 0.92 + dt * 0.08;
      if ((++observations === 80 || observations === 190) && average > 43 && lastPixelRatio > 0.86) {
        limit = lastPixelRatio * 0.8;
        resize(w, h);
      }
    }
    prev = now;
    gaze.x = mix(gaze.x, still ? 0 : point.x, 1 - Math.exp(-dt * 0.006));
    gaze.y = mix(gaze.y, still ? 0 : point.y, 1 - Math.exp(-dt * 0.006));
    const hit = game.phase === 'shoot' && !still ? Math.sin(Math.min(1, anim.time / 255) * Math.PI) : 0;
    const dx = 0.083 * gaze.x * clamp(aspect, 0.33, 1),
      dy = -gaze.y * 0.021;
    if (soft) {
      camera.position.set(0, 2.4, 5.35);
      camera.rotation.set(-0.095, 0, 0);
    } else {
      camera.position.set(dx, 2.4 + dy + 0.023 * hit, 5.35 - 0.066 * hit - 0.014 * anim.shake);
      camera.rotation.order = 'YXZ';
      camera.rotation.set(-0.095 - dy / 5.34, dx / 5.36, 0);
    }
    surroundings.tick(t);
    table.tick(t);
    rival.tick(t, anim, gaze, still);
    dust(t, still);
    hand.visible = anim.throwing > 0.012;
    if (hand.visible) {
      const x = -Math.min(0.417, aspect * 0.378);
      const entrance = still ? 1 : anim.throwing;
      const narrow = clamp(aspect / 1.08, 0.46, 0.86);
      hand.position.set(x, -0.279 - 0.72 * (1 - entrance) + 0.138 * anim.shake - 0.017 * hit, -1.483);
      hand.scale.setScalar(narrow);
      hand.rotation.set(-0.54 - 0.34 * anim.shake, -0.35, -0.57 + 0.24 * anim.shake);
    }
    if (soft) {
      soft.render(now, camera, stage, rival.base, hand, still);
      return;
    }
    if (still || game.phase !== 'ready' || now - shadowTime >= 60) {
      renderer.shadowMap.needsUpdate = true;
      shadowTime = now;
    }
    renderer.render(scene, camera);
    items.show(game, anim, still);
  }
  return { resize, render, dress };
}

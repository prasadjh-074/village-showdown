import * as T from 'three';
import { clamp } from './voxels.js';

// A small CPU renderer for machines without WebGL 2. It projects the same
// Three.js models and caches the stationary part of the village with depth.
export function software(canvas, atlas) {
  const context = canvas.getContext('2d', { alpha: false });
  const tex = atlas.getContext('2d').getImageData(0, 0, atlas.width, atlas.height).data;
  const aw = atlas.width,
    ah = atlas.height;
  let w,
    h,
    image,
    pixels,
    depth,
    back,
    backZ,
    lastFrame = 0;
  const pv = new T.Matrix4(),
    mvp = new T.Matrix4(),
    n = new T.Vector3();
  const point = new T.Vector3(),
    sizing = new T.Vector3();
  const light = new T.Vector3(-11, 15.6, 8.8).normalize();
  const rim = new T.Vector3(4.3, 4.6, -8.3).normalize();
  const face = Array.from({ length: 4 }, () => ({ x: 0, y: 0, z: 0, u: 0, v: 0 }));
  function resize(width, height) {
    const scale = Math.min(1.2, Math.sqrt(540000 / (width * height)));
    w = canvas.width = Math.max(1, Math.round(width * scale));
    h = canvas.height = Math.max(1, Math.round(height * scale));
    image = context.createImageData(w, h);
    pixels = image.data;
    depth = new Float32Array(w * h);
    back = null;
    backZ = null;
    lastFrame = 0;
  }
  function triangle(a, b, c, R, G, B, fog) {
    const ax = a.x,
      ay = a.y,
      x1 = b.x - ax,
      y1 = b.y - ay,
      x2 = c.x - ax,
      y2 = c.y - ay;
    const determinant = x1 * y2 - x2 * y1;
    if (determinant >= -0.005) return;
    const xMin = Math.max(0, Math.ceil(Math.min(ax, b.x, c.x)));
    const xMax = Math.min(w - 1, Math.floor(Math.max(ax, b.x, c.x)));
    const yMin = Math.max(0, Math.ceil(Math.min(ay, b.y, c.y)));
    const yMax = Math.min(h - 1, Math.floor(Math.max(ay, b.y, c.y)));
    if (xMax < xMin || yMax < yMin) return;
    const ds = y2 / determinant,
      dt = -y1 / determinant;
    for (let y = yMin; y <= yMax; y++) {
      let s = ((xMin - ax) * y2 - (y - ay) * x2) / determinant;
      let t = ((y - ay) * x1 - (xMin - ax) * y1) / determinant;
      let k = y * w + xMin;
      for (let x = xMin; x <= xMax; x++, k++, s += ds, t += dt) {
        if (s < -0.0004 || t < -0.0004 || s + t > 1.0004) continue;
        const l = 1 - s - t,
          z = l * a.z + s * b.z + t * c.z;
        if (depth[k] > z) continue;
        depth[k] = z;
        const u = (l * a.u + s * b.u + t * c.u) / z,
          v = (l * a.v + s * b.v + t * c.v) / z;
        const lightness = tex[4 * ((v | 0) * aw + (u | 0))];
        const i = k * 4;
        pixels[i] = lightness * R + 173 * fog;
        pixels[i + 1] = lightness * G + 220 * fog;
        pixels[i + 2] = lightness * B + 254 * fog;
        pixels[i + 3] = 255;
      }
    }
  }
  function drawMesh(obj) {
    if (!obj.isMesh || !obj.geometry.attributes.color) return;
    const { position, color, normal, uv } = obj.geometry.attributes;
    const unlit = obj.material.isMeshBasicMaterial;
    const p = position.array,
      q = color.array,
      d = normal.array,
      texcoord = uv.array;
    const m = mvp.multiplyMatrices(pv, obj.matrixWorld).elements;
    for (let offset = 0; offset < p.length; offset += 12) {
      let valid = true;
      for (let j = 0; j < 4; j++) {
        const index = offset + 3 * j,
          a = p[index],
          b = p[index + 1],
          c = p[index + 2];
        const z = m[3] * a + m[7] * b + m[11] * c + m[15];
        if (z < 0.06) {
          valid = false;
          break;
        }
        const v = face[j];
        v.z = 1 / z;
        v.x = (1 + (m[0] * a + m[4] * b + m[8] * c + m[12]) / z) * w * 0.5 - 0.5;
        v.y = (1 - (m[1] * a + m[5] * b + m[9] * c + m[13]) / z) * h * 0.5 - 0.5;
        v.u = (texcoord[(index / 3) * 2] * aw) / z;
        v.v = ((1 - texcoord[(index / 3) * 2 + 1]) * ah) / z;
        if (j === 2) {
          const f = face[0],
            g = face[1];
          if ((g.x - f.x) * (v.y - f.y) - (g.y - f.y) * (v.x - f.x) >= 0) {
            valid = false;
            break;
          }
        }
      }
      if (!valid) continue;
      const [a, b, c, e] = face;
      if (
        Math.max(a.x, b.x, c.x, e.x) < 0 ||
        Math.min(a.x, b.x, c.x, e.x) >= w ||
        Math.max(a.y, b.y, c.y, e.y) < 0 ||
        Math.min(a.y, b.y, c.y, e.y) >= h
      )
        continue;
      n.set(d[offset], d[offset + 1], d[offset + 2]).transformDirection(obj.matrixWorld);
      const sun = Math.max(0, n.dot(light)),
        fill = Math.max(0, n.dot(rim));
      const distance = 1 / a.z;
      let fog = obj.material.fog ? clamp((distance - 6.5) / 40.5) : 0;
      fog = fog * fog * (3 - 2 * fog);
      const base = 0.43 + n.y * 0.018;
      const r =
        (1 - fog) * Math.sqrt((unlit ? 1 : base + sun + 0.1 * fill) * (q[offset] + q[offset + 6]) * 0.5);
      const g =
        (1 - fog) *
        Math.sqrt((unlit ? 1 : base + 0.91 * sun + 0.16 * fill) * (q[offset + 1] + q[offset + 7]) * 0.5);
      const blue =
        (1 - fog) *
        Math.sqrt((unlit ? 1 : base + 0.7 * sun + 0.2 * fill) * (q[offset + 2] + q[offset + 8]) * 0.5);
      triangle(a, b, c, r, g, blue, fog);
      triangle(a, c, e, r, g, blue, fog);
    }
  }
  function softShadow(obj) {
    if (!obj.isSprite && !(obj.isMesh && obj.geometry.type === 'PlaneGeometry' && obj.material.map))
      return;
    point.setFromMatrixPosition(obj.matrixWorld);
    sizing.setFromMatrixScale(obj.matrixWorld);
    const z =
      1 /
      (pv.elements[3] * point.x +
        pv.elements[7] * point.y +
        pv.elements[11] * point.z +
        pv.elements[15]);
    point.applyMatrix4(pv);
    const x = (1 + point.x) * w * 0.5,
      y = (1 - point.y) * h * 0.5;
    const rx = h * 0.655 * z * sizing.x,
      ry = h * 0.655 * z * sizing.y * (obj.isSprite ? 1 : 0.233);
    const left = Math.max(0, Math.floor(x - rx)),
      right = Math.min(w, Math.ceil(x + rx));
    const top = Math.max(0, Math.floor(y - ry)),
      bottom = Math.min(h, Math.ceil(y + ry));
    const gain = obj.material.opacity * (obj.isSprite ? 1.24 : 0.74);
    for (let j = top; j < bottom; j++)
      for (let i = left; i < right; i++) {
        const k = w * j + i;
        if (depth[k] > z * 1.1) continue;
        const factor = gain * Math.max(0, 1 - ((i - x) / rx) ** 2 - ((j - y) / ry) ** 2) ** 2;
        if (obj.isSprite) {
          pixels[k * 4] += 255 * factor;
          pixels[k * 4 + 1] += 156 * factor;
          pixels[k * 4 + 2] += 30 * factor;
        } else {
          pixels[k * 4] *= 1 - factor * 0.78;
          pixels[k * 4 + 1] *= 1 - factor * 0.95;
          pixels[k * 4 + 2] *= 1 - factor;
        }
      }
  }
  function render(now, camera, stage, rival, hand, force) {
    if (back && !force && now - lastFrame < 29) return;
    lastFrame = now;
    camera.updateMatrixWorld(true);
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (!back) {
      for (let y = 0; y < h; y++) {
        const t = clamp((y / h) * 2.44);
        for (let x = 0; x < w; x++) {
          const k = (x + y * w) * 4;
          pixels[k] = 79 + t * 145;
          pixels[k + 1] = 172 + t * 73;
          pixels[k + 2] = 255;
          pixels[k + 3] = 255;
        }
      }
      stage.updateMatrixWorld(true);
      stage.traverseVisible(drawMesh);
      stage.traverseVisible(softShadow);
      back = pixels.slice();
      backZ = depth.slice();
    } else {
      pixels.set(back);
      depth.set(backZ);
    }
    rival.updateMatrixWorld(true);
    rival.traverseVisible(softShadow);
    rival.traverseVisible(drawMesh);
    if (hand.visible) hand.traverseVisible(drawMesh);
    context.putImageData(image, 0, 0);
  }
  return { resize, render };
}

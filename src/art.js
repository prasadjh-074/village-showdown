import { outfits } from './outfits.js';
import { seeded } from './voxels.js';

// Low-resolution art stays on a strict pixel grid, including sloped edges.
function art(w, h = w) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  const rect = (x, y, a, b, c) => {
    if (!c) g.clearRect(x, y, a, b);
    else {
      g.fillStyle = c;
      g.fillRect(x, y, a, b);
    }
  };
  const dot = (x, y, c) => rect(x, y, 1, 1, c);
  const line = (x, y, x1, y1, c, k = 1) => {
    const l = Math.max(1, Math.abs(y1 - y), Math.abs(x1 - x));
    for (let i = 0; i <= l; i++)
      rect(Math.round(x + ((x1 - x) * i) / l), Math.round(y + ((y1 - y) * i) / l), k, k, c);
  };
  const poly = (points, c) => {
    // Scanline fill leaves stair steps instead of blurred diagonal edges.
    for (let y = 0; y < h; y++) {
      const xs = [];
      for (let i = 0; i < points.length; i++) {
        const [x1, y1] = points[i],
          [x2, y2] = points[(i + 1) % points.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y))
          xs.push(Math.round(x1 + ((x2 - x1) * (y + 0.5 - y1)) / (y2 - y1)));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length; i += 2) rect(xs[i], y, xs[i + 1] - xs[i], 1, c);
    }
  };
  function rim(col = '#171622', size = 1, drop = 1) {
    const pixels = g.getImageData(0, 0, w, h).data;
    g.globalCompositeOperation = 'destination-over';
    for (let x = 0; x < w; x++)
      for (let y = 0; y < h; y++) {
        if (pixels[(y * w + x) * 4 + 3])
          rect(x - size, y - size, size * 2 + 1, size * 2 + 1 + drop, col);
      }
    g.globalCompositeOperation = 'source-over';
  }
  return { canvas, g, rect, dot, line, poly, rim };
}

function rock() {
  const { canvas, poly, line, rect, rim } = art(32);
  const a = '#f4fbfd',
    b = '#c8d6db',
    c = '#9bafbb',
    d = '#728493',
    e = '#536375',
    f = '#394458',
    q = '#798c99';
  // Broken flagstones on three differently illuminated planes.
  poly(
    [
      [2, 8],
      [16, 2],
      [30, 8],
      [16, 15],
    ],
    q,
  );
  poly(
    [
      [2, 8],
      [16, 14],
      [16, 29],
      [2, 22],
    ],
    e,
  );
  poly(
    [
      [16, 14],
      [30, 8],
      [30, 22],
      [16, 29],
    ],
    f,
  );
  poly(
    [
      [3, 8],
      [9, 5],
      [15, 8],
      [9, 11],
    ],
    b,
  );
  poly(
    [
      [11, 5],
      [16, 2],
      [22, 5],
      [17, 8],
    ],
    a,
  );
  poly(
    [
      [18, 8],
      [23, 5],
      [29, 8],
      [24, 10],
    ],
    b,
  );
  poly(
    [
      [10, 11],
      [16, 8],
      [22, 11],
      [16, 14],
    ],
    a,
  );
  line(4, 8, 9, 6, a);
  line(11, 5, 16, 3, b);
  line(12, 11, 16, 9, b);
  line(15, 12, 18, 11, b);
  line(22, 7, 24, 6, a);
  line(22, 9, 25, 8, c);
  // Mortar, chipped highlights and narrow deep seams.
  poly(
    [
      [2, 9],
      [8, 11],
      [8, 15],
      [6, 16],
      [2, 14],
    ],
    c,
  );
  poly(
    [
      [9, 12],
      [15, 15],
      [15, 19],
      [10, 17],
      [9, 16],
    ],
    d,
  );
  poly(
    [
      [2, 15],
      [5, 17],
      [5, 21],
      [2, 20],
    ],
    d,
  );
  poly(
    [
      [6, 17],
      [10, 18],
      [11, 22],
      [9, 23],
      [6, 21],
    ],
    c,
  );
  poly(
    [
      [12, 19],
      [16, 21],
      [16, 26],
      [12, 24],
    ],
    c,
  );
  poly(
    [
      [2, 21],
      [6, 22],
      [8, 25],
      [2, 22],
    ],
    b,
  );
  poly(
    [
      [8, 24],
      [11, 24],
      [16, 27],
      [16, 29],
      [8, 25],
    ],
    d,
  );
  line(2, 9, 7, 11, b);
  line(9, 12, 14, 14, b);
  line(6, 17, 9, 18, b);
  line(2, 15, 4, 16, b);
  line(12, 20, 15, 21, b);
  rect(4, 12, 2, 2, d);
  rect(12, 16, 3, 1, c);
  rect(8, 20, 3, 1, d);
  poly(
    [
      [17, 15],
      [21, 13],
      [21, 18],
      [17, 20],
    ],
    d,
  );
  poly(
    [
      [22, 12],
      [29, 9],
      [29, 13],
      [23, 16],
    ],
    e,
  );
  poly(
    [
      [17, 21],
      [24, 17],
      [24, 21],
      [17, 25],
    ],
    e,
  );
  poly(
    [
      [26, 16],
      [30, 14],
      [30, 20],
      [26, 22],
    ],
    d,
  );
  poly(
    [
      [17, 26],
      [20, 24],
      [20, 27],
      [17, 29],
    ],
    d,
  );
  poly(
    [
      [21, 24],
      [25, 22],
      [29, 21],
      [21, 26],
    ],
    e,
  );
  line(17, 15, 20, 13, c);
  line(22, 12, 29, 9, d);
  line(17, 21, 23, 18, d);
  line(26, 16, 29, 15, c);
  rect(27, 18, 2, 2, e);
  rect(19, 21, 2, 1, c);
  rect(15, 15, 1, 4, b);
  rim();
  return canvas;
}

function paper() {
  const { canvas, poly, line, rect, rim } = art(32);
  const shadow = '#8b9cae',
    cool = '#c1d1dd',
    ink = '#879aaf';
  poly(
    [
      [10, 3],
      [26, 8],
      [29, 13],
      [22, 29],
      [3, 23],
    ],
    shadow,
  );
  poly(
    [
      [10, 3],
      [25, 7],
      [28, 13],
      [21, 27],
      [3, 22],
    ],
    cool,
  );
  poly(
    [
      [10, 2],
      [23, 6],
      [28, 13],
      [22, 26],
      [3, 21],
    ],
    '#fffced',
  );
  line(10, 3, 21, 6, '#ffffff');
  line(10, 3, 4, 20, '#ffffff');
  line(4, 21, 21, 26, '#e1e7ed');
  poly(
    [
      [22, 6],
      [20, 13],
      [28, 14],
    ],
    '#8e9bac',
  );
  poly(
    [
      [23, 6],
      [21, 12],
      [28, 13],
    ],
    '#ccdce7',
  );
  line(23, 7, 27, 12, '#edf9ff');
  line(11, 8, 17, 10, ink);
  line(10, 11, 16, 13, '#a9b7be');
  line(9, 14, 22, 18, ink);
  line(8, 17, 20, 21, '#acb7be');
  rect(10, 22, 3, 1, '#ffffff');
  line(5, 23, 21, 28, '#c2cfdb');
  rim();
  return canvas;
}

function shears() {
  const { canvas, rect, dot, poly, line, rim } = art(32);
  const edge = '#212534',
    shadow = '#62778a',
    mid = '#a8bac3',
    metal = '#dce9ed',
    shine = '#ffffff';
  // Two metal blades crossing at a single brass pivot.
  poly(
    [
      [4, 2],
      [7, 2],
      [24, 21],
      [19, 24],
      [6, 9],
    ],
    edge,
  );
  poly(
    [
      [4, 2],
      [7, 3],
      [23, 21],
      [20, 22],
      [6, 8],
    ],
    shadow,
  );
  poly(
    [
      [4, 2],
      [7, 3],
      [20, 18],
      [17, 17],
      [6, 7],
    ],
    metal,
  );
  line(5, 3, 14, 13, shine);
  line(7, 8, 15, 17, mid);
  poly(
    [
      [25, 3],
      [28, 2],
      [27, 9],
      [12, 24],
      [8, 21],
    ],
    edge,
  );
  poly(
    [
      [26, 3],
      [28, 2],
      [26, 9],
      [11, 23],
      [9, 21],
    ],
    shadow,
  );
  poly(
    [
      [26, 3],
      [28, 2],
      [25, 8],
      [11, 22],
      [9, 21],
    ],
    metal,
  );
  line(27, 2, 10, 20, shine);
  line(26, 7, 17, 17, mid);
  rect(13, 12, 6, 6, edge);
  rect(14, 13, 4, 4, '#c27a30');
  rect(14, 13, 3, 3, '#ffe59a');
  dot(14, 13, shine);
  for (const side of [-1, 1]) {
    const x = side === -1 ? 3 : 19;
    const deep = '#921627',
      red = '#ef3726',
      hot = '#fe6c43',
      flash = '#ffb07a';
    rect(x + 2, 19, 6, 10, edge);
    rect(x, 21, 10, 6, edge);
    rect(x + 1, 20, 8, 8, edge);
    rect(x + 2, 20, 6, 9, deep);
    rect(x, 22, 10, 5, deep);
    rect(x + 1, 21, 8, 7, deep);
    rect(x, 21, 9, 5, red);
    rect(x + 1, 20, 7, 7, red);
    rect(x + 2, 19, 5, 8, red);
    rect(x + 2, 19, 5, 1, hot);
    rect(x + 1, 20, 3, 1, hot);
    rect(x, 21, 1, 4, hot);
    rect(x + 2, 21, 5, 5, edge);
    rect(x + 3, 22, 4, 4, null);
    rect(x + 3, 20, 2, 1, flash);
    rect(x + 3, 26, 4, 1, hot);
    const j = side === -1 ? 10 : 19;
    line(j, 21, j - side * 2, 18, deep, 3);
    line(j, 20, j - side * 2, 18, red, 2);
  }
  rim();
  // Cut the finger holes through the final black outline too.
  rect(6, 22, 4, 4, null);
  rect(22, 22, 4, 4, null);
  return canvas;
}

function portrait(merchant, style = 0) {
  const dye = outfits[style];
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  const { canvas, rect, dot, rim } = art(22);
  const hair = merchant ? '#643119' : '#412534',
    warm = '#e69759',
    skin = '#ffc085',
    shade = '#ac593b';
  rect(3, 17, 16, 5, merchant ? hex(dye.coat[0]) : '#117d98');
  rect(4, 17, 14, 4, merchant ? hex(dye.coat[2]) : '#25ccd1');
  rect(8, 18, 6, 3, merchant ? '#e83a29' : '#cf733d');
  rect(4, 4, 14, 14, hair);
  rect(5, 6, 12, 10, warm);
  rect(6, 6, 9, 8, skin);
  rect(3, 10, 2, 4, warm);
  rect(17, 10, 2, 4, shade);
  if (merchant) {
    rect(4, 13, 14, 5, '#6a311e');
    rect(6, 17, 10, 2, '#502117');
    rect(9, 15, 4, 1, '#2e1010');
    rect(7, 13, 8, 2, '#87431b');
    rect(9, 11, 4, 3, '#dc7742');
    rect(9, 11, 3, 2, skin);
    rect(4, 2, 14, 5, hex(dye.hat[0]));
    rect(5, 1, 12, 4, hex(dye.hat[1]));
    rect(4, 4, 14, 2, hex(dye.band[1]));
    rect(1, 6, 20, 2, hex(dye.hat[0]));
    rect(1, 6, 19, 1, hex(dye.hat[2]));
    rect(15, 3, 2, 2, '#4ba72b');
  } else {
    rect(5, 15, 12, 3, warm);
    rect(7, 17, 8, 1, shade);
    rect(9, 15, 4, 1, '#8b412d');
    rect(3, 4, 16, 4, hair);
    rect(4, 2, 14, 5, hair);
    rect(6, 1, 10, 3, hair);
    rect(6, 2, 6, 2, '#754028');
    rect(5, 3, 4, 2, '#703d26');
    rect(10, 3, 5, 1, '#975235');
    rect(3, 7, 3, 4, hair);
    rect(16, 7, 2, 4, hair);
    rect(8, 7, 3, 2, hair);
    rect(3, 5, 16, 2, '#128e9a');
    rect(4, 5, 12, 1, '#36ead0');
    rect(14, 5, 2, 2, '#efb842');
  }
  for (const x of [6, 13]) {
    rect(x, 9, 3, 1, hair);
    rect(x, 10, 3, 2, '#fff9df');
    rect(x + (x === 6 ? 1 : 0), 10, 2, 2, '#17252c');
    dot(x + 1, 11, merchant ? '#2fb358' : '#388cfb');
  }
  if (!merchant) rect(10, 13, 2, 1, '#ed884b');
  rim('#211522', 1, 0);
  return canvas;
}

// Hand-drawn display lettering with a shaded extrusion.
const letters = {
  V: ['##...##', '##...##', '##...##', '##...##', '.##.##.', '.##.##.', '..###..', '..###..'],
  I: ['###', '###', '###', '###', '###', '###', '###', '###'],
  L: ['##...', '##...', '##...', '##...', '##...', '##...', '#####', '#####'],
  A: ['.####.', '######', '##..##', '##..##', '######', '######', '##..##', '##..##'],
  G: ['.#####', '######', '##....', '##.###', '##..##', '##..##', '######', '.####.'],
  E: ['######', '######', '##....', '#####.', '#####.', '##....', '######', '######'],
  S: ['.#####', '######', '##....', '#####.', '.#####', '....##', '######', '#####.'],
  H: ['##..##', '##..##', '##..##', '######', '######', '##..##', '##..##', '##..##'],
  O: ['.####.', '######', '##..##', '##..##', '##..##', '##..##', '######', '.####.'],
  W: ['##...##', '##...##', '##...##', '##.#.##', '##.#.##', '#######', '#######', '.##.##.'],
  D: ['#####.', '######', '##..##', '##..##', '##..##', '##..##', '######', '#####.'],
  N: ['##...##', '###..##', '####.##', '#######', '#######', '##.####', '##..###', '##...##'],
};
function wordmark() {
  const { canvas, rect, rim } = art(134, 49);
  const draw = (word, top, colors, side, sz) => {
    const total =
      Array.from(word).reduce((sum, letter) => sum + (letters[letter][0].length + 1) * sz, 0) - sz;
    let x = Math.round((134 - total) / 2);
    for (const letter of word) {
      const pic = letters[letter];
      pic.forEach((row, j) => {
        for (let i = 0; i < row.length; i++)
          if (row[i] === '#') {
            const a = x + i * sz,
              v = top + j * 2;
            rect(a, v, sz, 6, '#271921');
            rect(a, v, sz, 5, side);
            rect(a, v, sz, 2, colors[j]);
            if (!j || pic[j - 1][i] !== '#') rect(a, v, sz, 1, colors[0]);
            if (i === 0 || row[i - 1] !== '#') rect(a, v, 1, 2, colors[j > 2 ? 2 : 0]);
          }
      });
      x += (pic[0].length + 1) * sz;
    }
  };
  draw(
    'VILLAGE',
    3,
    ['#ffffff', '#fffcdb', '#fff9da', '#fff3cc', '#fbe6ad', '#f8da9e', '#f2cb88', '#e8b976'],
    '#9f5734',
    3,
  );
  draw(
    'SHOWDOWN',
    24,
    ['#fff7a8', '#ffec69', '#ffdc36', '#ffce24', '#ffba14', '#ffad12', '#ff9811', '#f98b0d'],
    '#ba4211',
    2,
  );
  rim('#281722', 2, 1);
  return canvas;
}

export function scoreboardTexture() {
  const { canvas, rect } = art(256, 44);
  const r = seeded(171);
  rect(0, 0, 256, 44, '#351c17');
  rect(1, 1, 254, 41, '#7e4321');
  rect(2, 1, 252, 39, '#c17a36');
  rect(3, 1, 250, 1, '#ffcc77');
  rect(2, 2, 252, 1, '#e49c49');
  rect(2, 39, 252, 2, '#92501d');
  rect(3, 39, 250, 1, '#cd7d32');
  rect(3, 4, 250, 35, '#572814');
  rect(4, 5, 248, 33, '#9b5325');
  for (let j = 0; j < 3; j++) {
    const y = 5 + 11 * j;
    rect(4, y, 248, 11, '#83451f');
    rect(4, y + 1, 248, 9, '#8f4f25');
    rect(4, y, 248, 1, '#a76230');
    rect(4, y + 10, 248, 1, '#612f1c');
    for (let i = 0; i < 94; i++) {
      const shade = ['#78411e', '#71391d', '#ab5e2a', '#975025', '#70351b'][~~(r() * 5)];
      const x = 4 + ~~(240 * r()),
        len = 1 + ~~(16 * r());
      rect(x, y + 1 + ~~(r() * 9), Math.min(252 - x, len), 1, shade);
    }
    rect(5, y + 2, 246, 7, '#3e170b32');
  }
  for (let x of [3, 248])
    for (let y of [3, 34]) {
      rect(x - 1, y - 1, 6, 6, '#4f2716');
      rect(x, y, 4, 4, '#a96229');
      rect(x, y, 4, 3, '#ffbb51');
      rect(x, y, 3, 1, '#fff49b');
      rect(x + 2, y + 2, 1, 1, '#ffdc64');
    }
  return canvas.toDataURL();
}

export function stoneTexture() {
  const { canvas, rect } = art(60);
  const r = seeded(7181);
  rect(0, 0, 60, 60, '#464550');
  for (let i = 0; i < 184; i++) {
    rect(
      ~~(r() * 60),
      ~~(r() * 60),
      1 + ~~(r() * 5),
      1 + ~~(r() * 3),
      r() > 0.54 ? '#4d4d58' : '#3e3f49',
    );
  }
  return canvas.toDataURL();
}
export function graphics() {
  return {
    items: [rock(), paper(), shears()],
    them: portrait(true),
    outfits: outfits.map((_, i) => portrait(true, i).toDataURL()),
    you: portrait(false),
    logo: wordmark(),
  };
}

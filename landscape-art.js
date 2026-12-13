// Pixel brushes and scenery for the lookout. All coordinates are logical pixels.
const { sin, cos, floor, round, min, max, PI } = Math;
const tau = 2 * PI;
const clamp = (v, a, b) => max(a, min(b, v));
const mix = (a, b, t) => a + (b - a) * t;

function random(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

const field = Float32Array.from({ length: 65536 }, random(113));
function noise(x, y) {
  const i = floor(x), j = floor(y), u = x - i, v = y - j;
  const p = (i + j * 256) & 65535;
  return mix(mix(field[p], field[(p + 1) & 65535], u),
    mix(field[(p + 256) & 65535], field[(p + 257) & 65535], u), v);
}

function layer(w, h) {
  const surface = document.createElement('canvas');
  surface.width = w;
  surface.height = h;
  return surface.getContext('2d');
}

function rect(c, color, x, y, w = 1, h = 1) {
  c.fillStyle = color;
  c.fillRect(round(x), round(y), round(w), round(h));
}

function line(c, color, x, y, endX, endY, width = 1) {
  const n = max(1, Math.ceil(max(Math.abs(endX - x), Math.abs(endY - y))));
  c.fillStyle = color;
  for (let i = 0; i <= n; i++) c.fillRect(round(mix(x, endX, i / n)), round(mix(y, endY, i / n)), width, 1);
}

// The ridgelines are composed by hand. Each profile runs across the entire
// viewport; high-frequency detail stays at the same scale on wider displays.
function profile(points, u) {
  let i = 2;
  while (i < points.length - 2 && u > points[i]) i += 2;
  return mix(points[i - 1], points[i + 1], (u - points[i - 2]) / (points[i] - points[i - 2]));
}
const ranges = [
  [0,397, .1,390, .23,421, .277,398, .307,410, .349,396, .362,401, .39,390, .416,399, .455,371, .486,391, .507,389, .538,409, .567,393, .601,399, .675,388, .692,369, .735,399, .795,371, .845,398, .884,405, .917,386, .95,402, 1,386],
  [0,361, .025,374, .057,349, .083,375, .121,396, .146,384, .194,414, .232,439, .272,426, .317,451, .358,445, .39,434, .435,437, .49,456, .56,419, .607,391, .637,372, .664,389, .695,384, .73,402, .785,383, .817,398, .857,391, .896,417, .965,380, 1,395],
  [0,399, .055,404, .102,420, .152,419, .202,449, .261,445, .32,467, .36,450, .408,430, .451,402, .48,406, .54,435, .579,424, .613,402, .665,431, .709,416, .753,409, .785,429, .836,425, .885,410, .938,382, .96,386, 1,354],
  [0,414, .06,427, .105,429, .164,446, .21,459, .273,466, .32,487, .414,497, .51,491, .575,478, .612,462, .668,456, .723,427, .751,421, .784,406, .818,414, .859,398, .9,407, .94,398, 1,368]
];
const stone = [
  ['#8acdcc','#a0dad6','#b7e5de','#dcf5ec','#f6fff5'],
  ['#4c9998','#60afaa','#83c9bc','#b4e4d5','#e2f7e7'],
  ['#387e81','#499797','#62b0a7','#7cc3b2'],
  ['#255f6b','#32747a','#418a89','#509d96']
];

function mountains(c, w, Y, scale) {
  const rand = random(1729);
  const bottom = Y(486), origin = Y(335);
  const image = c.createImageData(w, bottom - origin);
  const skyline = new Int32Array(w).fill(bottom);
  // Work front to back so that we never shade terrain hidden by a nearer ridge.
  for (let k = ranges.length - 1; k >= 0; k--) {
    const colors = stone[k].map(hex => parseInt(hex.slice(1), 16));
    const seed = 39 * k;
    const top = x => Y(profile(ranges[k], x / w)) +
      6 * noise(x / 16, seed) + 3 * noise(x / 4, seed + 1) + 1.6 * noise(x, seed + 2) - 5;
    for (let x = 0; x < w; x++) {
      const start = round(top(x));
      const slope = (top(x + 6) - top(x - 6)) / 12;
      const snow = k < 2 ? max(0, (Y(k ? 368 : 413) - start) * .57) : 0;
      for (let y = start; y < skyline[x]; y++) {
        const d = y - start;
        // Slant rock strata away from the summit; broken bands become snow
        // chutes near the crest and spruce thickets further down the slope.
        const a = x - y * .89 + 9 * noise(x / 14, y / 18 + seed);
        const rock = noise(a / 17, y / 29 + seed) * .62 + noise(a / 4, y / 9 + seed) * .38;
        const grain = rand();
        const light = rock + .15 * (grain - .5) + .21 * slope * Math.exp(-d / (32 * scale));
        let tone = light < .33 ? 0 : light < .61 ? 1 : light < .79 ? 2 : 3;
        if (d < snow * (rock * 1.7 + .38 * grain - .42)) tone = light > .46 ? 4 : 3;
        const color = colors[tone];
        const i = ((y - origin) * w + x) * 4;
        image.data[i] = color >> 16;
        image.data[i + 1] = (color >> 8) & 255;
        image.data[i + 2] = color & 255;
        image.data[i + 3] = 255;
      }
      skyline[x] = min(skyline[x], start);
    }
  }
  c.putImageData(image, 0, 0);
  for (const k of [2, 3]) {
    for (let x = 0; x < w; x++) {
      const y = Y(profile(ranges[k], x / w));
      if (y > bottom || (k === 2 && y > Y(profile(ranges[3], x / w))) || rand() > .62) continue;
      const h = round((1 + rand() * (k === 3 ? 6 : 3)) * scale);
      rect(c, stone[k][1], x, y - h, 1, h + 1);
      if (h > 3) rect(c, stone[k][1], x - 1, y - 2, 3, 3);
    }
  }
  const haze = c.createLinearGradient(0, Y(390), 0, Y(485));
  haze.addColorStop(0, '#b3efe200');
  haze.addColorStop(1, '#a2e1d478');
  c.fillStyle = haze;
  c.fillRect(0, Y(390), w, Y(486) - Y(390));
}

// A small wooden fire lookout. Its deck is the local origin. Everything on
// this sprite is integral, including the gaps between the trestles.
function lookout() {
  const c = layer(70, 116);
  c.translate(35, 64);
  const ink = '#060e24', beam = '#201b29', wood = '#644133', sun = '#b6713c';
  const box = (...args) => rect(c, ...args);
  const stroke = (...args) => line(c, ...args);
  for (const side of [-1, 1]) {
    for (const x of [10, 17]) {
      stroke(ink, side * x - 1, 0, side * (x + 4) - 1, 47, 3);
      stroke(wood, side * x + 1, 3, side * (x + 4) + 1, 46);
    }
    stroke(ink, 0, 14, side * 15, 1, 2);
    for (let i = 0; i < 3; i++) {
      const y = i * 15 + 2;
      stroke(ink, side * (10 + i), y, side * (18 + i), y + 15, 2);
      stroke(beam, side * (17 + i), y, side * (11 + i), y + 15, 2);
      stroke(ink, side * (18 + i), y + 14, side * -(11 + i), y, 2);
    }
  }
  for (let i = 0; i < 3; i++) {
    box(ink, -19 - i, 14 + i * 15, 40 + 2 * i, 3);
    box(wood, 2, 14 + i * 15, 16 + i, 1);
  }
  for (let i = 0; i < 16; i++) box(wood, -9, 3 + i * 3, 5);
  box(ink, -10, 2, 1, 48);
  box(ink, -4, 2, 1, 48);
  box(ink, -9, -61, 2, 34);
  for (let i = 0; i < 7; i++) box(i % 2 ? '#fff4dc' : '#c8443a', -8, -60 + i * 4, 1, 4);
  box(ink, 12, -35, 4, 7);
  box(ink, 11, -35, 6, 2);
  box(ink, -22, -21, 44, 21);
  for (let i = -20; i < -2; i += 3) {
    box(beam, -21, i, 42, 2);
    box(wood, 1, i, 20, 2);
    box('#915131', 17, i, 4);
  }
  for (let y = 0; y < 14; y++) {
    const half = round(1.23 * y);
    box(ink, -11 - half, -32 + y, 22 + 2 * half);
    box('#11182b', -10 - half, -32 + y, 18);
    if (y % 3 === 0) box('#263043', -10 - half, -32 + y, 17);
    if (y > 2) box(y % 2 ? wood : beam, 10 - half + 3, -32 + y, 2 * half - 5);
  }
  box(ink, -27, -20, 24, 2);
  stroke(ink, -6, -19, 10, -32, 3);
  stroke(ink, 10, -32, 26, -19, 3);
  stroke(sun, 11, -30, 24, -19);
  box(ink, 8, -25, 5, 4);
  box(wood, 9, -24, 3, 2);
  for (const x of [-19, -12, -5, 3, 10, 17]) {
    box(ink, x - 1, -17, 6, 9);
    box(x === -12 ? '#ffc468' : x === 3 ? '#f69843' : '#8f4d2c', x, -16, 3, 6);
    box(x === -12 ? '#fff1a2' : '#e49a4c', x, -15, 1, 4);
    box(beam, x + 1, -16, 1, 6);
  }
  box(ink, 0, -19, 2, 19);
  box(sun, 20, -18, 1, 17);
  box(ink, -27, -2, 56, 4);
  box(wood, 0, -2, 27);
  box(ink, -27, -9, 56, 2);
  box(wood, 0, -9, 28);
  for (let x = -27; x <= 28; x += 6) box(ink, x, -9, 2, 8);
  return c.canvas;
}

function pine(h, rand, lit) {
  const half = Math.ceil(h * .32);
  const c = layer(half * 2 + 1, h + 1);
  const palette = lit ? ['#07152d','#0a2438','#123946','#195052','#32675a'] :
    ['#030d23','#06132b','#0a2036','#0d2c40','#21494a'];
  const trunk = max(1, round(h / 38));
  rect(c, palette[0], half - floor(trunk / 2), 0, trunk, h);
  for (let y = 2; y < h * .95; y += 1 + rand() * h * .021) {
    for (const side of [-1, 1]) {
      const len = (1 + y * .31) * (.4 + rand() * .65);
      const tip = rand() * .35;
      const base = y + rand() * 2;
      for (let j = 0; j < len; j++) {
        const x = half + j * side;
        const ty = base + j * tip - max(0, j - len * .8) * .55;
        const depth = 1 + (1 - j / len) * len * (.2 + rand() * .45);
        rect(c, palette[j < len * .57 ? 0 : 1], x, ty, 1, depth);
        if (rand() < .84) rect(c, palette[j > len * .6 && side > 0 ? 3 : 2], x, ty - rand() * 2, 1, 1 + rand() * 2);
        if (rand() < .17 && side > 0) rect(c, palette[4], x, ty - 1);
      }
    }
  }
  return c.canvas;
}

// Layer irregular sprays of leaves over a solid silhouette. A few loose
// clusters at the tips catch considerably more light than the interior.
function shrub(c, x, y, radius, rand, bright) {
  const colors = bright ? ['#041329','#082536','#0c393b','#205339','#47702a','#77912a','#b2bc3e'] :
    ['#030d24','#05162d','#092637','#103a40','#205048','#386342','#688136'];
  for (let i = 0; i < radius * 2.7; i++) {
    const a = rand() * tau;
    const r = Math.sqrt(rand()) * radius;
    const dx = cos(a) * r, dy = sin(a) * r * .8;
    const size = radius * (.12 + rand() * .23);
    const tone = clamp(floor((dx * .32 - dy) / radius * 3 + rand() * 2), 0, 4);
    for (let j = 0; j < size * 5; j++) {
      const lx = (rand() * 2 - 1) * size, ly = (rand() * 2 - 1) * size;
      if (lx * lx + ly * ly > size * size) continue;
      const color = clamp(tone + floor(rand() * 2.5 - ly / size), 0, 6);
      rect(c, colors[color], x + dx + lx, y + dy + ly, 1 + rand() * 2, 1 + rand() * 2);
    }
  }
}

// The two spits of land break up the reflection and frame the open water.
function banks(c, w, Y, scale) {
  const rand = random(830);
  const reflection = layer(w, Y(540) - Y(481));
  const shores = [
    [0,442, .18,452, .28,457, .38,468, .41,476, .46,486, .538,493],
    [.572,515, .63,506, .677,492, .738,470, .78,464, .85,433, .896,440, 1,392],
    [.704,538, .765,521, .81,496, .862,482, .94,457, 1,437]
  ];
  for (const [k, p] of shores.entries()) {
    const color = ['#2e7275','#215566','#12374a'][k];
    const end = Y(p[k ? 1 : p.length - 1]);
    for (let x = floor(w * p[0]); x < w * p[p.length - 2]; x++) {
      const y = min(end, Y(profile(p, x / w)) + round(5 * noise(x / 12, k) - 3));
      const edge = end - y;
      const bottom = end + round(min(edge * .18, 24 * scale) * noise(x / 80, k));
      rect(c, color, x, y, 1, bottom - y);
      const h = round(min(1 + edge * .5, (4 + 6 * k) * scale * rand()));
      rect(c, color, x, y - h, 1, h);
      if (h > 5) rect(c, color, x - 1, y - h / 2, 3, h * .7);
      if (rand() < .16) rect(c, color, x, bottom, rand() * 15 + 1);
      rect(reflection, color, x, bottom - Y(481), 1, (bottom - y + h) * .65);
    }
  }
  return reflection.canvas;
}

function foreground(c, w, Y, scale, towerX) {
  const rand = random(91);
  const deckX = round(w * towerX), deckY = Y(427);
  const s = min(scale, w / 720);
  const tower = lookout();
  const dx = deckX - round(35 * s), dy = deckY - round(64 * s);
  const trees = [];
  const hill = [0,445, .07,462, .12,480, .179,469, .232,464, .28,458, .315,467, .353,497, .381,512, .45,540, .70,552, .803,530, .88,522, .949,475, 1,453];
  const ground = x => Y(profile(hill, x / w)) + round((noise(x / 15, 11) - .5) * 9);
  for (let x = 0; x < w; x++) {
    const y = ground(x);
    rect(c, '#051229', x, y, 1, max(0, Y(540) - y));
  }
  for (let i = 0; i < 3; i++) {
    const length = deckX - round(17 * s);
    for (let x = 0; x <= length; x++) {
      const u = x / length;
      const y = deckY + s * (5 + i * 2 + (1 - u) * (53 * u - 5));
      if (i !== 2 || x % 5 < 4) rect(c, '#121729', x, y);
    }
  }
  c.imageSmoothingEnabled = false;
  c.drawImage(tower, dx, dy, round(70 * s), round(116 * s));
  for (let x = 0; x < w; x += 2 + rand() * 4) {
    const y = ground(x);
    if (y > Y(540)) continue;
    const height = round((8 + rand() * 24) * scale);
    if (x / w < .16 || x / w > .32) {
      const sprite = pine(height, rand, true);
      c.drawImage(sprite, round(x - sprite.width / 2), y - height + 6);
    }
  }
  for (let row = 0; row < 5; row++) {
    for (let x = 0; x < w; x += (7 + rand() * 11) * scale) {
      const y = ground(x) + round((row * 18 + 7 + rand() * 11) * scale);
      if (y > Y(540) + 23 * scale) continue;
      const bright = (x / w > .212 && x / w < .347 && row < 3) || rand() < .17;
      shrub(c, x, y, (11 + rand() * 15) * scale, rand, bright);
    }
  }
  // Isolated silhouettes in front of the hill can bend independently.
  for (const [u, base, height] of [[.003,523,92],[.022,515,124],[.043,550,98],[.071,519,128],
    [.099,548,69],[.124,536,60],[.155,494,73],[.19,551,44],[.364,549,56],[.395,554,49],
    [.432,560,67],[.477,563,46],[.754,562,42],[.806,558,51],[.845,552,56],[.881,550,84],
    [.909,548,75],[.935,541,117],[.963,548,144],[.984,513,93],[1,534,152]]) {
    if (Math.abs(u - towerX) < .052) continue;
    const h = round(height * min(scale, w / 670));
    const sprite = pine(h, rand, rand() < .42);
    trees.push({ sprite, x: round(w * u) - (sprite.width >> 1), y: Y(base) - h, phase: rand() * tau });
  }
  return { trees, beacon: [dx + round(27 * s), dy + round(3 * s)] };
}

export { random, clamp, noise, layer, rect, line, mountains, banks, foreground };

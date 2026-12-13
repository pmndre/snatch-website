import { random, clamp, noise, layer, rect, line, mountains, banks, foreground } from './landscape-art.js';

const { sin, round, floor, min, max, PI } = Math;
const canvas = document.querySelector('.landscape');
const playback = document.querySelector('.scene-playback');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wrap = (x, length) => x - floor(x / length) * length;

// Build a cloud bank from overlapping lobes. The thin, wind-sheared bottom
// edges travel a little faster than the high billows.
function cloud(width, height, seed) {
  const rand = random(seed);
  const c = layer(width, height);
  const lobes = [];
  for (let i = 0; i < 34; i++) {
    const x = rand();
    const taper = Math.pow(sin(PI * x), 2.8);
    lobes.push([x, .058 + rand() * .101, (.45 + rand() * .5) * taper]);
  }
  for (let x = 0; x < width; x++) {
    const u = x / width;
    let top = 0;
    for (const [center, radius, size] of lobes) {
      const a = (u - center) / radius;
      if (Math.abs(a) < 1) top = max(top, size * Math.sqrt(1 - a * a));
    }
    const base = height * (.89 + .07 * noise(x / 40, seed));
    const depth = top * height * (.71 + noise(x / 43, seed + 2) * .32) + top * 7 * noise(x / 9, seed + 4);
    for (let y = floor(base - depth - 5); y <= base + 3; y++) {
      const n = noise(x / 7, y / 4) * 3 + noise(x / 2, y / 2) * 2.6 + rand() * 2;
      const d = base - y;
      if (d > depth + n - 3.6 || d < n - 4) continue;
      const shade = noise(x / 32, y / 6 + seed) * .45 + rand() * .16 + d / height;
      if (shade > .44 || d > depth - 4) rect(c, '#fffef0', x, y);
      else if (shade > .32) rect(c, '#f5fbe9', x, y);
      else if (shade > .24) rect(c, '#e9f7ee', x, y);
    }
  }
  for (let i = 0; i < width * .36; i++) {
    rect(c, '#fffef0', rand() * width, height * (.84 + .16 * rand()), 1 + rand() * width * .072);
  }
  return c.canvas;
}

function clouds(w, Y, scale) {
  return [[-.32, 283, .64, 84, 3.4], [.70, 230, .66, 95, 2.6], [-.21, 311, .46, 40, 4.3],
    [.79, 331, .45, 34, 4], [.05, 334, .4, 11, 5.2], [.52, 329, .34, 9, 5.7]].map(([x, y, width, height, speed], i) => {
    const sprite = cloud(round(w * width), round(height * scale), 213 + i);
    return { sprite, x: w * x, y: Y(y) - sprite.height, speed: speed * scale };
  });
}

function lake(w, h, horizon, ridge, ridgeY, reflection) {
  const depth = h - horizon;
  const water = layer(w, depth);
  // Reflect the actual mountain pixels, compressed toward the distant shore.
  rect(water, '#a1e8df', 0, 0, w, depth);
  water.save();
  water.scale(1, -1);
  water.globalAlpha = .76;
  water.drawImage(ridge, 0, 0, w, horizon - ridgeY, 0, -depth, w, depth);
  water.restore();
  water.globalAlpha = .65;
  water.drawImage(reflection, 0, 0);
  const rand = random(967);
  const ripples = Array.from({ length: round(w * depth / 190) }, () => {
    const z = rand();
    return { x: rand() * w, y: floor(z * depth), size: 2 + rand() * (6 + 22 * z),
      phase: rand() * 30, rate: .7 + rand() * 1.6, bright: rand() > .32 };
  });
  return (c, time) => {
    for (let i = 0; i < depth; i++) {
      const z = i / depth;
      const wave = sin(i * 1.8 + time * 1.6) + sin(i * .49 - time * 2.1) + 2 * (noise(i, time * .69) - .5);
      const row = clamp(round(i + (1 + z * 4) * wave), 0, depth - 1);
      const shift = round((3 + z * 6) * wave);
      c.drawImage(water.canvas, 0, row, w, 1, shift, horizon + i, w, 1);
    }
    // Small rings expand and break apart where trout rise near the surface.
    for (let i = 0; i < 2; i++) {
      const age = wrap(time + i * 5, 11) / 2.1;
      if (age >= 1) continue;
      const x = w * (i ? .57 : .51), y = horizon + depth * (i ? .86 : .63);
      c.globalAlpha = .82 * (1 - age);
      for (let j = 0; j < 28; j++) {
        const a = j * PI / 14;
        rect(c, '#ffffe9', x + Math.cos(a) * 16 * age, y + sin(a) * 4 * age, 2);
      }
      c.globalAlpha = 1;
    }
    for (const r of ripples) {
      const phase = r.phase + time * r.rate;
      const pulse = (1 + sin(phase)) / 2;
      const x = r.x + 7 * sin(phase * .68) - pulse * r.size * .5;
      const y = horizon + r.y;
      rect(c, r.bright ? '#d6fff4aa' : '#4ba3a98c', x, y, pulse * r.size);
      if (pulse > .92 && r.bright) {
        rect(c, '#fffef0', x + 1, y, r.size * .4);
        if (pulse > .992 && r.size > 13) rect(c, '#fffef0', x + 3, y - 1, 1, 3);
      }
    }
  };
}

// A bird alternates short runs of wingbeats with longer glides. The joints
// bend on the upstroke, so the silhouette changes even at nine pixels wide.
function bird(c, x, y, size, phase, direction) {
  const beat = sin(phase * 15) * clamp(1.3 + sin(phase * 2.3) * 2, 0, 1);
  const ink = '#101e32';
  const span = max(3, round(5 * size));
  for (const side of [-1, 1]) {
    const elbow = x + side * round(span * .48);
    const joint = y - round(size * (1.5 + 1.5 * beat));
    const tip = y - round(size * (1 + 3 * beat + side * .6 * sin(phase * 1.3)));
    line(c, ink, x, y, elbow, joint);
    line(c, ink, elbow, joint, x + side * span, tip);
    if (size >= 1) line(c, ink, x, y + 1, elbow, joint + 1);
  }
  rect(c, ink, x - 1, y, 3, 2);
  rect(c, '#fff9d8', x + direction, y + 1);
}

function flock(c, w, scale, Y, time) {
  // Several depths and separate wrap points keep the valley populated
  // without an entire flock vanishing and restarting together.
  const flights = [[.32,408,1,26], [.366,425,.78,25], [.284,397,.66,26],
    [.85,447,1.1,-34], [.882,433,.82,-33], [.484,370,.7,-18], [.51,362,.57,-18]];
  for (const [i, [u, y, size, speed]] of flights.entries()) {
    const phase = time + i * 17;
    const x = wrap(w * u + time * speed * scale + 12, w + 24) - 12;
    const rise = 10 * sin(.53 * time + i * .63) + 3 * sin(phase * 1.8);
    bird(c, round(x), Y(y + rise), size * scale, phase, Math.sign(speed));
  }
}

function wind(c, trees, time) {
  for (const { sprite, x, y, phase } of trees) {
    const gust = .67 * sin(time * 1.57 - x * .024) + .33 * sin(time * 2.63 + phase);
    const sway = sprite.height * .03 * gust;
    // Group contiguous rows by displacement: the roots stay fixed, the
    // crown leans, and the wind passes from one side of the forest to the other.
    let start = 0, offset = round(sway);
    for (let j = 1; j <= sprite.height; j++) {
      const next = round(sway * (1 - j / sprite.height) ** 2);
      if (offset === next && j < sprite.height) continue;
      c.drawImage(sprite, 0, start, sprite.width, j - start, x + offset, y + start, sprite.width, j - start);
      offset = next;
      start = j;
    }
  }
}

function compose(c, width, height) {
  const stacked = width <= 960;
  const w = stacked ? round(width * .7) : clamp(round(540 * width / height), 630, 1440);
  const h = stacked ? round(height * .7) : 540;
  const scale = stacked ? clamp(w / 660, .46, .95) : 1;
  const Y = units => h + round((units - 540) * scale);
  const ridgeY = Y(335), horizon = Y(481);
  const terrain = layer(w, h - ridgeY);
  const shore = layer(w, h - ridgeY);
  const hill = layer(w, h - ridgeY);
  for (const ctx of [terrain, shore, hill]) ctx.translate(0, -ridgeY);
  mountains(terrain, w, Y, scale);
  const reflection = banks(shore, w, Y, scale);
  const water = lake(w, h, horizon, terrain.canvas, ridgeY, reflection);
  // On tablets, set the lookout just left of the centered app panel.
  const towerX = stacked && width >= 640 ? min(.232, .5 - 194 / width - .069) : .232;
  const { trees, beacon } = foreground(hill, w, Y, scale, towerX);
  const sky = clouds(w, Y, scale);
  canvas.width = w;
  canvas.height = h;
  c.imageSmoothingEnabled = false;
  const blue = c.createLinearGradient(0, 0, 0, horizon);
  blue.addColorStop(0, '#daf1f9');
  blue.addColorStop(.67, '#def5f8');
  blue.addColorStop(1, '#e4f8ef');
  return time => {
    rect(c, blue, 0, 0, w, h);
    for (const { sprite, x, y, speed } of sky) {
      const left = wrap(x + speed * time + sprite.width, w + sprite.width) - sprite.width;
      c.drawImage(sprite, round(left), y);
    }
    c.drawImage(terrain.canvas, 0, 0, w, horizon - ridgeY, 0, ridgeY, w, horizon - ridgeY);
    water(c, time);
    c.drawImage(shore.canvas, 0, ridgeY);
    flock(c, w, scale, Y, time);
    c.drawImage(hill.canvas, 0, ridgeY);
    if (time % 4.8 > 4.53) {
      rect(c, '#ff683b', beacon[0] - 1, beacon[1] - 1, 3, 2);
      rect(c, '#fffbc6', ...beacon);
    }
    wind(c, trees, time);
  };
}

function start(c) {
  let draw, frame, last, elapsed = 0, visible = false, paused = reduced.matches;
  function tick(now) {
    if (last === undefined) last = now;
    // 24 fps suits the pixel grid. Keep time independent of refresh rate.
    if (now - last >= 1000 / 24 - .5) {
      elapsed += min(now - last, 120) / 1000;
      last = now;
      draw(elapsed);
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = undefined;
    playback.setAttribute('aria-label', paused ? 'Play landscape animation' : 'Pause landscape animation');
    playback.querySelector('path').setAttribute('d', paused ? 'M3 2v12l11-6Z' : 'M4 2h3v12H4zm5 0h3v12H9z');
    if (draw && visible && !paused && !document.hidden) frame = requestAnimationFrame(tick);
  }
  let resizeTimer, previousWidth, previousHeight;
  new ResizeObserver(([{ contentRect: { width, height } }]) => {
    clearTimeout(resizeTimer);
    if (width < 2 || height < 2 || (width === previousWidth && height === previousHeight)) return;
    function rebuild() {
      draw = compose(c, width, height);
      previousWidth = width;
      previousHeight = height;
      draw(elapsed);
      playback.hidden = false;
      sync();
    }
    // Keep the last frame edge to edge while a window is being dragged.
    if (draw) resizeTimer = setTimeout(rebuild, 110);
    else rebuild();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => { paused = reduced.matches; sync(); });
  playback.addEventListener('click', () => { paused = !paused; sync(); });
}

const context = canvas.getContext('2d', { alpha: false });
if (context) start(context);
else canvas.style.background = "url('images/lookout.webp') center bottom / cover";

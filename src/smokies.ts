// Landscape coordinates are independent of the ASCII grid and screen size.
const width = 900;
const height = 540;
const { sin, cos, PI } = Math;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

// Facing south, both bodies travel east to west. Start each path below
// the ridgeline so the terrain, rather than a timer, hides the disc.
function celestialPosition(hour: number, span: number) {
  const moon = hour < 5.5 || hour >= 18.5;
  const phase = moon ? ((hour + 5.5) % 24) / 11 : (hour - 5.5) / 13;
  const arc = sin(PI * phase);
  return {
    moon,
    x: width - span + span * (moon ? .06 + .88 * phase : .01 + .98 * phase),
    y: 272 - (moon ? 177 : 214) * arc * (1.55 - .55 * arc),
    radius: moon ? 23 : 32,
  };
}

// A bank of cloud crosses the valley in the late morning. Its center is
// measured in screen widths so the rain stays beneath it on any display.
function shower(hour: number) {
  const center = (hour - 10.5) * .52 + .5;
  const cover = clamp((1.1 - Math.abs(center - .5)) * 2);
  return { center, cover };
}

function random(i: number) {
  const n = sin(i * 42.39 + 1.24) * 43758.5453;
  return n - Math.floor(n);
}

// One soft pulse at a different point in each interval, with stillness between.
function pulse(time: number, interval: number, duration: number, seed: number) {
  const cycle = Math.floor(time / interval);
  const start = random(cycle + seed) * (interval - duration);
  const phase = (time - cycle * interval - start) / duration;
  return phase > 0 && phase < 1 ? sin(PI * phase) ** 2 : 0;
}

function mix(a: string, b: string, t: number) {
  const channels = [0, 2, 4].map(i => {
    const x = parseInt(a.slice(i, i + 2), 16);
    const y = parseInt(b.slice(i, i + 2), 16);
    return Math.round(x + (y - x) * t);
  });
  return `rgb(${channels.join(',')})`;
}

// Each ridge crosses the valley at a different angle. Small high-frequency
// variations keep the distant tree line stable while the mist moves.
const ridges = [
  [219, 194, 238, 215, 241, 199, 215, 181, 212, 196],
  [244, 221, 254, 274, 242, 260, 234, 213, 246, 232],
  [255, 263, 285, 303, 315, 288, 274, 240, 250, 225],
  [340, 317, 336, 351, 324, 302, 307, 279, 263, 260],
  [279, 302, 337, 366, 390, 379, 374, 339, 326, 311],
  [493, 482, 457, 433, 425, 401, 364, 345, 360, 348],
  [350, 392, 423, 463, 496, 484, 451, 421, 405, 381],
];

function elevation(layer: number, x: number) {
  const points = ridges[layer];
  const i = Math.floor(x / 100);
  const t = (1 - cos(PI * (x / 100 - i))) / 2;
  const u = x + layer * 137;
  const ridge = (index: number) => points[index] ?? points[0]
    + 38 * sin(index * .82 + layer) + 46 * (random(index - layer * 71) - .5)
    + (layer >= 4 ? 88 * sin(index * .28) ** 2 : 0);
  return ridge(i) * (1 - t) + ridge(i + 1) * t
    + 6 * sin(u / 23) + 3 * sin(u / 10) + 2 * cos(u / 4) + random(u) * 4;
}

function surface(w: number, h: number, read = false) {
  const canvas = new OffscreenCanvas(w, h);
  return canvas.getContext('2d', { willReadFrequently: read })!;
}

const cellWidth = 12;
const cellHeight = 15;
const palettes = {
  paper: { sky: 'xo*+=-:,.', land: '@%#MW*+=:-.', forest: '#MWAXx+^:' },
  ink: { sky: '.,:-=+*ox', land: ':+*WM#%@', forest: '^+xAXWM#' },
};

// Rasterize each character once, retaining the antialiased ink coverage.
function glyphMasks() {
  const ctx = surface(cellWidth, cellHeight, true);
  ctx.font = 'bold 17px monospace';
  ctx.textBaseline = 'middle';
  ctx.scale(cellWidth / ctx.measureText('M').width, 1);
  const chars = new Set(Object.values(palettes).flatMap(p => Object.values(p)).join('') + '\\/~');
  const masks: Record<string, Uint8ClampedArray> = {};
  for (const char of chars) {
    ctx.clearRect(0, 0, cellWidth, cellHeight);
    ctx.fillText(char, 0, cellHeight / 2);
    masks[char] = ctx.getImageData(0, 0, cellWidth, cellHeight).data.filter((_, i) => i % 4 === 3);
  }
  return masks;
}

// The intermediate color map only needs to resolve individual characters.
function landscapeSurface(span: number) {
  const ctx = surface(width / 2, height / 2);
  ctx.scale(ctx.canvas.width / span, ctx.canvas.height / height);
  ctx.translate(span - width, 0);
  return ctx;
}

export function paintSmokies(canvas: OffscreenCanvas) {
  const out = canvas.getContext('2d')!;
  let span = width;
  let scene = landscapeSurface(span);
  const terrain: OffscreenCanvas[][] = [];
  let foreground: ReturnType<typeof pine>[] = [];
  const samples = surface(1, 1, true);
  let dark = false;
  let grain: Float32Array;
  let skyline: Float32Array;
  let treeline: Float32Array;
  const masks = glyphMasks();
  let accents = new Map<number, string>();
  let previousAccents = new Map<number, string>();
  let frame: ImageData;
  let previous: Uint32Array | undefined;

  function resize(w: number, h: number) {
    if (!w || !h) return false;
    const rows = Math.max(50, Math.round(h / 8), Math.round(76 * h / w));
    const columns = Math.round(1.2 * rows * w / h);
    // Keep the lookout anchored to the right, and reveal more world to the left.
    const nextSpan = width * columns / (2 * rows);
    if (span !== nextSpan) {
      span = nextSpan;
      scene = landscapeSurface(span);
      terrain.length = 0;
      previous = undefined;
    }
    if (samples.canvas.width === columns && samples.canvas.height === rows) return true;
    foreground = foregroundPines();
    samples.canvas.width = columns;
    samples.canvas.height = rows;
    canvas.width = columns * cellWidth;
    canvas.height = rows * cellHeight;
    frame = out.createImageData(canvas.width, canvas.height);
    previous = undefined;
    grain = Float32Array.from({ length: columns * rows }, (_, i) => (random(i) - .5) * .28);
    const worldX = (col: number) => width - (columns - col - .5) * span / columns;
    skyline = Float32Array.from({ length: columns }, (_, i) => elevation(0, worldX(i)));
    treeline = Float32Array.from({ length: columns }, (_, i) => elevation(4, worldX(i)) - 18);
    return true;
  }

  function line(ctx: OffscreenCanvasRenderingContext2D, x: number, y: number, x2: number, y2: number, thickness: number) {
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function oval(x: number, y: number, w: number, h: number) {
    scene.beginPath();
    scene.ellipse(x, y, w, h, 0, 0, PI * 2);
    scene.fill();
  }

  function windows(ctx: OffscreenCanvasRenderingContext2D, color: string) {
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) ctx.fillRect(-28 + i * 12, -167, 9, 21);
  }

  function lookout(scene: OffscreenCanvasRenderingContext2D, day: number) {
    scene.save();
    scene.translate(lookoutX(), 365);
    scene.strokeStyle = scene.fillStyle = '#17212b';
    for (const side of [-1, 1]) {
      line(scene, side * 33, 10, side * 21, -126, 6);
      for (let i = 0; i < 3; i++) {
        const x = 21 + i * 4;
        const y = -125 + i * 42;
        line(scene, side * x, y, -side * (x + 4), y + 42, 3);
        line(scene, -x, y, x, y, 4);
      }
    }
    scene.fillRect(-45, -130, 90, 8);
    scene.fillRect(-32, -171, 64, 42);
    windows(scene, day ? '#bcceb6' : '#ffc166');
    scene.fillStyle = '#121c26';
    scene.beginPath();
    scene.moveTo(-44, -169);
    scene.lineTo(0, -192);
    scene.lineTo(44, -169);
    scene.fill();
    line(scene, 0, -190, 0, -212, 3);
    line(scene, -44, -146, 44, -146, 3);
    for (let x = -44; x <= 44; x += 11) line(scene, x, -146, x, -129, 2);
    scene.restore();
  }

  function pine(x: number, y: number, size: number) {
    const path = new Path2D();
    path.rect(x - size * .022, y - size, size * .044, size);
    for (let i = 1; i < 16; i++) {
      const spread = size * (.02 + i / 75);
      const top = y - size + i * size / 21;
      path.moveTo(x, top - size * .1);
      path.lineTo(x + spread * (.48 + random(x+i) * .8), top + size * .08);
      path.lineTo(x, top + size * .04);
      path.lineTo(x - spread * (.48 + random(x-i) * .8), top + size * .07);
    }
    return { path, x, y };
  }

  function foregroundPines() {
    const trees = [[48,260],[112,210],[148,130],[190,185],[213,110],[285,126],[490,72],[710,140],[768,217],[819,175],[872,280]];
    for (let x = -24; x > width - span - 64; x -= 42) {
      trees.push([x, 94 + random(x)*152]);
    }
    return trees.filter(([x]) => x > width - span - 64)
      .map(([x,h]) => pine(x, elevation(6,x)+44, h));
  }

  function sway(time: number, twilight: number, rain: number) {
    scene.fillStyle = mix('050e19','0c2829',twilight);
    for (const { path, x, y } of foreground) {
      // A slow gust travels across the hillside. Shear around the roots,
      // so the tallest tips move furthest without shifting the ground.
      const wind = time - x / 260;
      const gust = pulse(wind, 14, 6, 73);
      const lean = (.014 + rain*.01) * gust * sin(wind*1.15);
      scene.save();
      scene.transform(1, 0, -lean, 1, lean*y, 0);
      scene.fill(path);
      scene.restore();
    }
  }

  function sky(hour: number, time: number, day: number, twilight: number) {
    const weather = shower(hour);
    const gradient = scene.createLinearGradient(0, 0, 0, 275);
    const night = ['091026','232c57','5c5579'];
    const noon = ['4684b2','91c9df','fff3ce'];
    const sunset = ['745a9b','ed8681','ffdc83'];
    const sunrise = ['6b80b1','f79681','ffe5a7'];
    const colors = hour < 12 ? sunrise : sunset;
    const stops = colors.map((color, i) => day > 0 ? mix(color, noon[i], day) : mix(night[i], color, twilight));
    stops.forEach((color, i) => gradient.addColorStop(i / 2, color));
    scene.fillStyle = gradient;
    scene.fillRect(width - span, 0, span, height);
    const body = celestialPosition(hour, span);
    const { moon, x, y, radius } = body;
    scene.globalAlpha = clamp((272 - y) / 65);
    const halo = moon ? 80 : 130;
    const glow = scene.createRadialGradient(x, y, radius, x, y, halo);
    glow.addColorStop(0, moon ? '#abcfff66' : '#fff1a7df');
    glow.addColorStop(1, moon ? '#abcfff00' : '#ffe7ad00');
    scene.fillStyle = glow;
    scene.fillRect(x-halo, y-halo, halo*2, halo*2);
    scene.fillStyle = moon ? '#fffde9' : mix('ff7528', 'ffbf45', day);
    oval(x, y, radius, radius);
    scene.globalAlpha = 1;

    scene.fillStyle = mix('676791','fff6dc', twilight);
    for (let i = 0; i < Math.ceil(7 * span / width); i++) {
      const travel = span + 260;
      const cx = width - span - 200 + (random(i)*travel + time*(3+i%3)) % travel;
      const cy = 58 + random(i+99)*110;
      for (let j = 0; j < 14; j++) {
        scene.globalAlpha = (.04 + random(j)*.07) * (.8 + .35*sin(time*.11+i) + weather.cover);
        oval(cx + j*10, cy - sin(j/4)*random(j+i)*22, 12 + random(j)*30, 2+random(j+4)*7);
      }
    }
    scene.globalAlpha = 1;
    if (weather.cover) {
      const center = width - span + span * weather.center;
      const bank = scene.createLinearGradient(center - span*.6, 0, center + span*.6, 0);
      bank.addColorStop(0, '#42546a00');
      bank.addColorStop(.5, '#42546ae0');
      bank.addColorStop(1, '#42546a00');
      scene.fillStyle = bank;
      scene.fillRect(width - span, 0, span, height);
    }
    return { body, weather };
  }

  // Details smaller than a sample cell are drawn as actual punctuation
  // rather than thin lines that flicker in and out during downsampling.
  function details(pixels: Uint8ClampedArray, { body, weather }: ReturnType<typeof sky>,
    hour: number, time: number, twilight: number) {
    const { width: columns, height: rows } = samples.canvas;
    previousAccents = accents;
    accents = new Map();
    const star = dark ? [255, 244, 205] : [230, 199, 144];
    const wing = dark ? [255, 244, 220] : [48, 47, 63];
    function mark(x: number, y: number, text: string, color: number[], opacity: number) {
      if (opacity < .08) return;
      const col = Math.floor(columns * (1 + (x - width) / span));
      const row = Math.floor(y / height * rows);
      if (col < 0 || col + text.length > columns || row < 0 || row >= rows) return;
      for (let j = 0; j < text.length; j++) {
        const index = row * columns + col + j;
        accents.set(index, text[j]);
        for (let k = 0; k < 3; k++) {
          const p = index * 4 + k;
          pixels[p] += (color[k] - pixels[p]) * opacity;
        }
      }
    }
    if (twilight < 1) {
      for (let i = 0; i < 42 * span / width; i++) {
        const x = width - span * random(i+135);
        const y = 8 + random(i+278)*144;
        if (Math.hypot(x-body.x, y-body.y) < body.radius + 9) continue;
        const phase = i + time * (.75 + random(i));
        const shimmer = .67 + .22*sin(phase) + .1*sin(phase*2.7 + i);
        mark(x, y, i%7 === 0 ? '*' : i%3 === 0 ? '+' : '.', star, shimmer * (1-twilight));
      }
      // One short streak each evening, well clear of the lookout.
      const flight = (hour - 22.6) / .22;
      if (flight > 0 && flight < 1) {
        for (let j = 0; j < 6; j++) {
          const t = flight - j * .045;
          mark(width - span * (.68 + t*.15), 18 + t*85, j ? '.' : '*', star, sin(PI*flight) * (1-j/6));
        }
      }
    }
    if (!body.moon) {
      const lead = width - span - 150 + ((time / 38 + .19) % 1) * (span + 180);
      for (let i = 0; i < 5; i++) {
        const y = 82 - Math.abs(i-2)*13 + sin(i+time*.7)*4 + 19*sin(time*.21);
        const gliding = sin(time*.85 + i*.45) > .1;
        const flap = gliding ? 0 : sin(time*4+i);
        mark(lead+i*29, y, flap > .3 ? '\\/' : flap < -.3 ? '/\\' : '~~', wing, twilight * (1-weather.cover));
      }
    }
    if (weather.cover) {
      const rain = dark ? [210, 232, 255] : [21, 51, 77];
      for (let i = 0; i < columns; i++) {
        const fall = (random(i+66) + time * (.54 + random(i+34)*.35)) % 1;
        const u = random(i+15) * 1.12 - .12 + fall*.12;
        const strength = clamp(1 - Math.abs(u - weather.center) * 2.4);
        if (!strength) continue;
        mark(width - span + u*span, 54 + fall*365, '\\', rain, strength * sin(PI*fall));
      }
    }
    // Each firefly has its own rhythm and a varying pause between flashes.
    const dusk = clamp((hour - 18.3) * 2) * clamp(22.5 - hour);
    if (dusk) {
      const gold = [255, 216, 85];
      for (let i = 0; i < columns / 6; i++) {
        const home = width - random(i+33)*span;
        const x = home + 9*sin(time*.38+i);
        const y = 309 + random(i+169)*110 + 7*cos(time*.45+i);
        const flash = pulse(time + random(i)*7, 5 + random(i+82)*4, 1.15, i*97);
        mark(x, y, i%3 === 0 ? '*' : '+', gold, flash * dusk);
      }
    }
  }

  function lookoutX() {
    return Math.max(360, Math.min(618, width - span * .23));
  }

  function buildTerrain(day: number, twilight: number) {
    const tower = lookoutX();
    // Let the ridge rise to meet the tower as its position shifts on wide views.
    const hill = (n: number, x: number) => {
      const y = elevation(n, x);
      if (n !== 5) return y;
      return Math.min(y, 365 + .002 * (x - tower) ** 2);
    };
    const terrain = Array.from({ length: 3 }, () => landscapeSurface(span));
    const night = ['686e99','505980','414c76','304165','203254','14273d','091425'];
    const light = ['c6a2a3','a08ba0','757d99','596c88','354f68','223f49','112e31'];
    const noon = ['adc7cf','8bb2c4','6697b6','4e849e','316886','225962','143f41'];
    for (let n = 0; n < ridges.length; n++) {
      const scene = terrain[n < 3 ? 0 : n < 5 ? 1 : 2];
      if (n === 5) lookout(scene, day);
      scene.fillStyle = day ? mix(light[n], noon[n], day) : mix(night[n], light[n], twilight);
      scene.beginPath();
      const left = Math.floor((width - span) / 4) * 4;
      scene.moveTo(left, height);
      for (let x = left; x <= width; x += 2) scene.lineTo(x, hill(n,x));
      scene.lineTo(width, height);
      scene.fill();
      if (n >= 3) {
        for (let x = left; x < width; x += 4) {
          scene.fill(pine(x, hill(n,x)+6, (6 + random(x+n)*17)*(n-2)*.55).path);
        }
      }
    }
    return terrain.map(layer => layer.canvas);
  }

  // Crossfade fixed lighting states instead of rebuilding thousands of
  // branches every time the sun moves. Only create each state when needed.
  function hills(level: number) {
    return terrain[level] ??= buildTerrain(level === 2 ? 1 : 0, level === 0 ? 0 : 1);
  }

  return (hour: number, time: number, w: number, h: number, darkMode: boolean) => {
    if (!resize(w, h)) return;
    if (dark !== darkMode) previous = undefined;
    dark = darkMode;
    const daylight = 6 - Math.abs(hour-12);
    const twilight = clamp((daylight+1.6)/2);
    const day = clamp((daylight-.4)/2.6);
    const atmosphere = sky(hour, time, day, twilight);
    const { body, weather } = atmosphere;
    const light = twilight + day;
    const base = Math.floor(light);
    const blend = light - base;
    // Two moving banks of mist sit between three cached groups of ridges.
    scene.fillStyle = mix('919ac7','ffeacf',twilight);
    for (let n = 0; n < 3; n++) {
      scene.drawImage(hills(base)[n], width - span, 0, span, height);
      if (blend) {
        scene.globalAlpha = blend;
        scene.drawImage(hills(base + 1)[n], width - span, 0, span, height);
        scene.globalAlpha = 1;
      }
      if (n === 2) break;
      scene.globalAlpha = .07 + .03 * weather.cover + .012 * sin(time*.17 + n*PI);
      const margin = 130 * span / width;
      const travel = span + 2 * margin;
      for (let i = 0; i < 90; i++) {
        const x = width - span - margin + (random(i+n)*travel + time*(4+n*2)) % travel;
        const y = (n===0 ? 293 : 397) - Math.max(0,x)*.055 + 17*sin(x/82-time*.06) + random(i)*38;
        oval(x, y, (45+random(i+24)*80) * span/width, 2+random(i+17)*9);
      }
      scene.globalAlpha = 1;
    }

    // Vary the panes and their halo together without blinking off.
    if (twilight < 1) {
      const flicker = .55 + .22*sin(time*2.4) + .13*sin(time*4.3) + .08*sin(time*7.1);
      scene.save();
      scene.translate(lookoutX(), 365);
      scene.globalAlpha = (1 - twilight) * (1 - flicker);
      windows(scene, '#b55c20');
      scene.restore();
      const x = lookoutX();
      const y = 208;
      const glow = scene.createRadialGradient(x, y, 7, x, y, 47);
      glow.addColorStop(0, '#ffb45270');
      glow.addColorStop(1, '#ffb45200');
      scene.globalAlpha = (1 - twilight) * flicker;
      scene.fillStyle = glow;
      scene.fillRect(x-47, y-47, 94, 94);
      scene.globalAlpha = 1;
    }
    sway(time, twilight, weather.cover);

    const { width: columns, height: rows } = samples.canvas;
    samples.drawImage(scene.canvas, 0, 0, columns, rows);
    // Sample one color per character. Only the ink of the glyphs is visible.
    const pixels = samples.getImageData(0, 0, columns, rows).data;
    details(pixels, atmosphere, hour, time, twilight);
    const colors = new Uint32Array(pixels.buffer);
    const palette = dark ? palettes.ink : palettes.paper;
    const data = frame.data;
    const stride = canvas.width * 4;
    let first = rows, last = -1;
    for (let i = 0; i < colors.length; i++) {
      if (previous && previous[i] === colors[i] && accents.get(i) === previousAccents.get(i)) continue;
      const y = Math.floor(i / columns);
      first = Math.min(first, y);
      last = y;
      const r = pixels[i*4], g = pixels[i*4+1], b = pixels[i*4+2];
      const brightness = (r + 2*g + b) / 1020;
      const col = i % columns;
      const worldY = (y + .5) * height / rows;
      const x = width - (columns - col - .5) * span / columns;
      const inDisc = (x-body.x)**2 + (worldY-body.y)**2 < body.radius**2 && r > 210 && g > 110;
      const ramp = worldY < skyline[col] ? palette.sky
        : worldY > treeline[col] && brightness < .32 ? palette.forest : palette.land;
      const level = Math.round(clamp(brightness + grain[i]) * (ramp.length - 1));
      const char = accents.get(i) ?? (inDisc ? (body.moon ? '@' : '#') : ramp[level]);
      const mask = masks[char];
      let offset = y * cellHeight * stride + col * cellWidth * 4;
      let k = 0;
      for (let row = 0; row < cellHeight; row++, offset += stride) {
        let p = offset;
        for (let x = 0; x < cellWidth; x++) {
          data[p++] = r;
          data[p++] = g;
          data[p++] = b;
          data[p++] = mask[k++];
        }
      }
    }
    previous = colors;
    if (last >= first) {
      out.putImageData(frame, 0, 0, 0, first * cellHeight, canvas.width, (last - first + 1) * cellHeight);
    }
  };
}

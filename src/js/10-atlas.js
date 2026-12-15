// ---------------------------------------------------------------------------
// Procedural texture atlas + particle sprites
// ---------------------------------------------------------------------------
const TILE = {
  GRASS: 0, DIRT: 1, COBBLE: 2, STONE: 3, ROCK: 4, DARKROCK: 5, WOOD: 6, THATCH: 7,
  PLASTER: 8, SLATE: 9, BARK: 10, LEAVES: 11, MOSS: 12, MARBLE: 13, GOLD: 14, CRYPT: 15
};

function col3(r, g, b) { return [r, g, b]; }
function tint(c, s) { return [c[0] * s, c[1] * s, c[2] * s]; }
function mixCol(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function frac(x) { return x - Math.floor(x); }

// anisotropic periodic value noise: u,v in 0..1, fx/fy lattice cells
function pfab(u, v, fx, fy, seed, oct) {
  let s = 0, a = 0.5, tot = 0, px = fx, py = fy;
  for (let i = 0; i < oct; i++) {
    const ix = Math.floor(u * px), iy = Math.floor(v * py);
    const rx = u * px - ix, ry = v * py - iy;
    const ux = rx * rx * (3 - 2 * rx), uy = ry * ry * (3 - 2 * ry);
    const w = (val, per) => ((val % per) + per) % per;
    const h = (ax, ay) => hashN(w(ax, px), w(ay, py), 0, seed + i * 29);
    const val = lerp(lerp(h(ix, iy), h(ix + 1, iy), ux), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), ux), uy);
    s += a * val; tot += a; a *= 0.5; px <<= 1; py <<= 1;
  }
  return s / tot;
}
function pn1(u, v, fx, fy, seed) {
  const ix = Math.floor(u * fx), iy = Math.floor(v * fy);
  const rx = u * fx - ix, ry = v * fy - iy;
  const ux = rx * rx * (3 - 2 * rx), uy = ry * ry * (3 - 2 * ry);
  const w = (val, per) => ((val % per) + per) % per;
  const h = (ax, ay) => hashN(w(ax, fx), w(ay, fy), 0, seed);
  return lerp(lerp(h(ix, iy), h(ix + 1, iy), ux), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), ux), uy);
}

const TILE_PAINTERS = [
  // 0 grass
  (u, v) => {
    const n = pfab(u, v, 4, 4, 11, 4), n2 = pfab(u, v, 16, 16, 12, 2);
    const bl = pfab(u, v, 64, 64, 13, 1), sp = pn1(u, v, 96, 96, 14);
    const blade = Math.pow(bl, 2.2) * 46;
    return [72 + n * 34 + n2 * 22 + blade * 0.8 + (sp - 0.5) * 22, 118 + n * 46 + n2 * 14 + blade + (sp - 0.5) * 30, 48 + n * 22 + n2 * 12 + blade * 0.35];
  },
  // 1 dirt
  (u, v) => {
    const n = pfab(u, v, 6, 6, 21, 4), s = pn1(u, v, 64, 64, 22), s2 = pn1(u, v, 24, 24, 23);
    return [110 + n * 44 + (s - 0.5) * 30 + (s2 > 0.8 ? 16 : 0), 82 + n * 34 + (s - 0.5) * 22, 54 + n * 22 + (s - 0.5) * 14];
  },
  // 2 cobble
  (u, v) => {
    const P = 5; const px = u * P, py = v * P;
    let d1 = 99, d2 = 99, cid = 0;
    const cx0 = Math.floor(px), cy0 = Math.floor(py);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const cx = cx0 + ox, cy = cy0 + oy;
      const wx = ((cx % P) + P) % P, wy = ((cy % P) + P) % P;
      const jx = 0.18 + 0.64 * hashN(wx, wy, 0, 31), jy = 0.18 + 0.64 * hashN(wx, wy, 1, 31);
      const dd = Math.hypot(px - (cx + jx), py - (cy + jy));
      if (dd < d1) { d2 = d1; d1 = dd; cid = wx * 13 + wy * 7; } else if (dd < d2) d2 = dd;
    }
    const edge = smoothstep(0.0, 0.11, d2 - d1);
    const rnd = hashN(cid, 3, 0, 38), n = pfab(u, v, 8, 8, 39, 3), sp = pn1(u, v, 80, 80, 40);
    const base = 132 + rnd * 34 + n * 26 + (sp - 0.5) * 20;
    const m = 58 + n * 22;
    return [lerp(m, base * 1.02, edge), lerp(m, base * 0.98, edge), lerp(m * 0.94, base * 0.9, edge)];
  },
  // 3 stone brick
  (u, v, x, y, S) => {
    const rows = 6, cols = 3; const ry = v * rows; const row = Math.floor(ry); const fy = ry - row;
    const rx = u * cols + (row % 2 ? 0.5 : 0); const col = Math.floor(rx) % cols; const fx = rx - Math.floor(rx);
    const dpx = Math.min(fx, 1 - fx) * (S / cols), dpy = Math.min(fy, 1 - fy) * (S / rows);
    const mort = smoothstep(2.6, 1.0, Math.min(dpx, dpy));
    const rnd = hashN(col, row, 0, 51), n = pfab(u, v, 8, 8, 52, 3), sp = pn1(u, v, 72, 72, 53);
    const base = 140 + rnd * 28 + n * 32 + (sp - 0.5) * 18;
    const m = 84 + n * 20;
    const c = lerp(m * 1.02, base * 1.03, mort);
    return [c, lerp(m * 0.97, base * 0.99, mort), lerp(m * 0.9, base * 0.9, mort)];
  },
  // 4 rock
  (u, v) => {
    const n = pfab(u, v, 4, 4, 61, 4), n2 = pfab(u, v, 12, 12, 62, 3);
    const band = 0.5 + 0.5 * Math.sin(v * TAU * 5 + n * 4.2 + Math.sin(u * TAU * 2) * 1.1);
    const crack = Math.pow(Math.abs(pn1(u, v, 5, 5, 63) * 2 - 1), 7);
    const g = 112 + n * 50 + n2 * 30 + (band - 0.5) * 26 - crack * 62;
    return [g * 1.03 + 4, g * 0.99, g * 0.92];
  },
  // 5 dark rock
  (u, v) => {
    const n = pfab(u, v, 4, 4, 71, 4), n2 = pfab(u, v, 10, 10, 72, 3);
    const band = 0.5 + 0.5 * Math.sin(v * TAU * 4 + n * 4.5);
    const crack = Math.pow(Math.abs(pn1(u, v, 6, 6, 73) * 2 - 1), 6);
    const g = 74 + n * 36 + n2 * 20 + (band - 0.5) * 16 - crack * 34;
    return [g * 0.92, g * 0.96, g * 1.06];
  },
  // 6 wood planks
  (u, v) => {
    const rows = 4; const ry = v * rows; const row = Math.floor(ry); const fy = ry - row;
    const seam = smoothstep(0.06, 0.015, Math.min(fy, 1 - fy));
    const rnd = hashN(row, 0, 0, 81);
    const grain = pfab(u, v, 3, 28, 82, 3), fine = pfab(u, v, 6, 64, 83, 2);
    const knot = Math.pow(pfab(u, v, 4, 8, 84, 2), 3) * 16;
    const base = (0.78 + 0.34 * rnd) * (126 + grain * 50 + fine * 22 - knot);
    const dk = seam * 0.7;
    return [lerp(base * 1.06, base * 0.4, dk), lerp(base * 0.78, base * 0.3, dk), lerp(base * 0.46, base * 0.18, dk)];
  },
  // 7 thatch
  (u, v) => {
    const s = pfab(u, v, 36, 4, 91, 3), s2 = pfab(u, v, 80, 8, 92, 2);
    const layer = frac(v * 3 + 0.12 * Math.sin(u * TAU * 2 + s * 2));
    const dk = smoothstep(0.14, 0.03, layer) * 0.55 + smoothstep(0.93, 1.0, layer) * 0.25;
    const b = 0.68 + 0.55 * s + 0.14 * s2;
    const tip = smoothstep(0.55, 0.7, layer) * 0.12;
    return [lerp((176 + tip * 130) * b, 76, dk), lerp((140 + tip * 110) * b, 58, dk), lerp((70 + tip * 60) * b, 30, dk)];
  },
  // 8 plaster
  (u, v) => {
    const n = pfab(u, v, 4, 4, 101, 4), n2 = pfab(u, v, 8, 8, 102, 2), n3 = pfab(u, v, 7, 7, 103, 3);
    const stain = smoothstep(0.42, 0.28, n3) * 0.1;
    const b = 0.9 + 0.12 * n + (n2 - 0.5) * 0.035;
    return [224 * b * (1 - stain * 0.5), 214 * b * (1 - stain * 0.25), 194 * b * (1 - stain * 0.6)];
  },
  // 9 slate roof
  (u, v, x, y, S) => {
    const rows = 8; const ry = v * rows; const row = Math.floor(ry); const fy = ry - row;
    const rx = u * 4 + (row % 2 ? 0.5 : 0); const col = Math.floor(rx) % 4; const fx = rx - Math.floor(rx);
    const dpx = Math.min(fx, 1 - fx) * (S / 4), dpy = Math.min(fy, 1 - fy) * (S / rows);
    const seam = Math.max(smoothstep(1.8, 0.4, dpx), smoothstep(2.6, 0.6, dpy));
    const rnd = hashN(col, row, 0, 111), n = pfab(u, v, 8, 8, 112, 3);
    const g = 78 + rnd * 26 + (fy < 0.25 ? -12 : 0) + n * 16;
    return [lerp(g * 0.94, 28, seam * 0.8), lerp(g * 1.0, 30, seam * 0.8), lerp(g * 1.16, 38, seam * 0.8)];
  },
  // 10 bark
  (u, v) => {
    const ridge = 0.5 + 0.5 * Math.sin(u * TAU * 6 + pfab(u, v, 6, 2, 121, 3) * 5.5);
    const n = pfab(u, v, 12, 4, 122, 3), fine = pfab(u, v, 32, 8, 123, 2);
    const b = (0.5 + 0.55 * ridge) * (0.8 + 0.4 * n) + (fine - 0.5) * 0.16;
    const dk = smoothstep(0.3, 0.05, ridge);
    return [lerp(102 * b, 34, dk), lerp(80 * b, 27, dk), lerp(56 * b, 20, dk)];
  },
  // 11 leaves
  (u, v) => {
    const a = pfab(u, v, 10, 10, 131, 3), b = pn1(u, v, 24, 24, 132), c = pfab(u, v, 5, 5, 133, 2);
    const t = smoothstep(0.32, 0.72, a * 0.62 + b * 0.42);
    const gap = smoothstep(0.2, 0.34, b);
    let r = lerp(28, 104, t), g = lerp(68, 158, t), bl = lerp(30, 62, t);
    const spec = smoothstep(0.68, 0.8, c) * 26;
    r = (r + spec) * lerp(0.45, 1, gap); g = (g + spec * 1.2) * lerp(0.45, 1, gap); bl = (bl + spec * 0.5) * lerp(0.45, 1, gap);
    return [r, g, bl];
  },
  // 12 moss
  (u, v) => {
    const n = pfab(u, v, 8, 8, 141, 4), sp = pn1(u, v, 64, 64, 142), n2 = pfab(u, v, 4, 4, 143, 2);
    return [38 + n * 34 + (sp - 0.5) * 22 + n2 * 12, 78 + n * 60 + (sp - 0.5) * 30 + n2 * 18, 30 + n * 22 + (sp - 0.5) * 12];
  },
  // 13 marble
  (u, v) => {
    const n = pfab(u, v, 4, 4, 151, 4), n2 = pfab(u, v, 12, 12, 152, 2);
    const vt = Math.abs(Math.sin((u * 2 + v * 1.5) * TAU + pfab(u, v, 4, 4, 153, 3) * 4.5));
    const vein = smoothstep(0.05, 0.0, vt) * 0.32 + smoothstep(0.022, 0.0, Math.abs(Math.sin((u * 3 - v * 2) * TAU + n * 5))) * 0.22;
    const b = 0.93 + 0.1 * n + (n2 - 0.5) * 0.04;
    const base = 232 * b;
    return [base * (1 - vein * 0.9), base * 0.965 * (1 - vein), base * 0.905 * (1 - vein * 0.95)];
  },
  // 14 gold
  (u, v) => {
    const n = pfab(u, v, 8, 8, 161, 3), br = pfab(u, v, 2, 32, 162, 2);
    const sp = Math.pow(pn1(u, v, 20, 20, 163), 7) * 90;
    const b = 0.82 + n * 0.36 + (br - 0.5) * 0.14;
    return [202 * b + sp, 154 * b + sp * 0.85, 46 * b + sp * 0.5];
  },
  // 15 crypt stone
  (u, v, x, y, S) => {
    const rows = 6, cols = 3; const ry = v * rows; const row = Math.floor(ry); const fy = ry - row;
    const rx = u * cols + (row % 2 ? 0.5 : 0); const col = Math.floor(rx) % cols; const fx = rx - Math.floor(rx);
    const dpx = Math.min(fx, 1 - fx) * (S / cols), dpy = Math.min(fy, 1 - fy) * (S / rows);
    const mort = smoothstep(3.0, 1.1, Math.min(dpx, dpy));
    const rnd = hashN(col, row, 0, 171), n = pfab(u, v, 8, 8, 172, 3), n3 = pfab(u, v, 3, 3, 173, 3);
    const crack = Math.pow(Math.abs(pn1(u, v, 5, 5, 174) * 2 - 1), 11);
    const moss = smoothstep(0.44, 0.28, n3);
    const g = (100 + rnd * 26 + n * 30 - crack * 44);
    let r = lerp(40, g * 0.96, mort), gg = lerp(38, g * 0.93, mort), b = lerp(52, g * 1.12, mort);
    r = lerp(r, r * 0.62, moss * 0.55); gg = lerp(gg, gg * 1.05 + 10, moss * 0.5); b = lerp(b, b * 0.64, moss * 0.55);
    return [r, gg, b];
  }
];

function buildAtlasCanvas() {
  const S = 256, N = 4, size = S * N;
  const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size), d = img.data;
  for (let tile = 0; tile < 16; tile++) {
    const tx = (tile % N) * S, ty = Math.floor(tile / N) * S;
    const fn = TILE_PAINTERS[tile];
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const c = fn((x + 0.5) / S, (y + 0.5) / S, x, y, S);
        const idx = ((ty + y) * size + (tx + x)) * 4;
        d[idx] = c[0]; d[idx + 1] = c[1]; d[idx + 2] = c[2]; d[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

function buildSpriteCanvas() {
  const S = 128, size = S * 2;
  const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size), d = img.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const cell = Math.floor(y / S) * 2 + Math.floor(x / S);
    const u = (x % S) / S * 2 - 1, v = (y % S) / S * 2 - 1;
    const r = Math.hypot(u, v);
    let a = 0;
    if (cell === 0) { // soft glow
      a = Math.pow(clamp(1 - r, 0, 1), 2.2);
    } else if (cell === 1) { // cloud puff / mist
      const n = pfab((x % S) / S, (y % S) / S, 6, 6, 201, 4);
      const rr = r + (n - 0.5) * 0.55;
      a = Math.pow(clamp(1 - rr * 1.02, 0, 1), 1.4) * 0.95;
    } else if (cell === 2) { // sparkle star
      const ang = Math.atan2(v, u);
      const star = Math.pow(Math.abs(Math.cos(ang * 2)), 14);
      a = Math.min(1, Math.pow(clamp(1 - r, 0, 1), 3) * (1.2 + star * 2.0) + star * Math.pow(clamp(1 - r, 0, 1), 0.7) * 0.9);
    } else { // wispy smoke
      const n = pfab((x % S) / S, (y % S) / S, 4, 4, 202, 3);
      a = Math.pow(clamp(1 - r, 0, 1), 1.2) * (0.55 + 0.45 * Math.pow(clamp(1 - Math.abs(r - 0.5) * 3, 0, 1), 2));
      a = clamp(a * (0.6 + 0.6 * n), 0, 1);
    }
    const idx = (y * size + x) * 4;
    d[idx] = 255; d[idx + 1] = 255; d[idx + 2] = 255; d[idx + 3] = Math.round(clamp(a, 0, 1) * 255);
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

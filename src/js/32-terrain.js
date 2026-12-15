// ---------------------------------------------------------------------------
// Island terrain meshes + generic nature helpers
// ---------------------------------------------------------------------------
function addKeepOut(isl, x, z, r) { isl.keepOut.push({ x, z, r }); }
function keepOutFree(isl, x, z, margin) {
  for (const k of isl.keepOut) {
    const d = Math.hypot(x - k.x, z - k.z);
    if (d < k.r + (margin || 0)) return false;
  }
  return true;
}

function topColorDefault(isl, base) {
  return function (x, z) {
    const n = fbm2(x * 0.07 + isl.seed * 0.3, z * 0.07, isl.seed + 9, 3);
    const n2 = fbm2(x * 0.21, z * 0.21 + isl.seed, isl.seed + 19, 2);
    const k = 0.82 + n * 0.34 + (n2 - 0.5) * 0.12;
    const dry = smoothstep(0.56, 0.8, fbm2(x * 0.045 + 11, z * 0.045, isl.seed + 31, 2));
    let r = base[0] * k, g = base[1] * k, b = base[2] * k;
    r = lerp(r, r * 1.18, dry); g = lerp(g, g * 0.98, dry); b = lerp(b, b * 0.7, dry);
    return [r, g, b];
  };
}

function buildIslandTerrain(mb, isl, o) {
  o = o || {};
  const segs = o.segs || 56, rings = o.rings || 10;
  const topTile = o.topTile !== undefined ? o.topTile : TILE.GRASS;
  const rockTile = o.rockTile !== undefined ? o.rockTile : TILE.ROCK;
  const rimDrop = o.rimDrop === undefined ? 1.6 : o.rimDrop;
  const depth = (o.depth === undefined ? 1.25 : o.depth) * isl.r;
  const uvS = o.uvScale || 3.2;
  const topColFn = o.topColFn || topColorDefault(isl, o.topColor || [0.96, 1.0, 0.88]);
  const rockCol = o.underCol || [0.88, 0.84, 0.8];
  const underRings = o.underRings || 9;
  const edge = (a) => 1.032 + (fbm2(Math.cos(a) * 2.1 + isl.seed, Math.sin(a) * 2.1, isl.seed + 3, 3) - 0.5) * 0.07;

  // ---------- top surface ----------
  const grid = [];
  for (let ir = 0; ir <= rings; ir++) {
    const row = [];
    for (let ia = 0; ia < segs; ia++) {
      const a = ia / segs * TAU;
      const rad = (ir / rings) * isl.r * edge(a);
      const x = isl.x + Math.cos(a) * rad, z = isl.z + Math.sin(a) * rad;
      const y = isl.topFn(x, z);
      const e = 0.4;
      const nx = -(isl.topFn(x + e, z) - isl.topFn(x - e, z)) / (2 * e);
      const nz = -(isl.topFn(x, z + e) - isl.topFn(x, z - e)) / (2 * e);
      const nl = Math.hypot(nx, 1, nz);
      row.push({ x, y, z, n: [nx / nl, 1 / nl, nz / nl], u: x / uvS, v: z / uvS, c: topColFn(x, z, y) });
    }
    grid.push(row);
  }
  for (let ir = 0; ir < rings; ir++) {
    for (let ia = 0; ia < segs; ia++) {
      const ia1 = (ia + 1) % segs;
      const A = grid[ir][ia], B = grid[ir][ia1], C = grid[ir + 1][ia1], D = grid[ir + 1][ia];
      const i0 = mb.vert([A.x, A.y, A.z], A.n, A.u, A.v, A.c, topTile, 0);
      const i1 = mb.vert([B.x, B.y, B.z], B.n, B.u, B.v, B.c, topTile, 0);
      const i2 = mb.vert([C.x, C.y, C.z], C.n, C.u, C.v, C.c, topTile, 0);
      const i3 = mb.vert([D.x, D.y, D.z], D.n, D.u, D.v, D.c, topTile, 0);
      if (ir > 0) mb.I.push(i0, i1, i2);
      mb.I.push(i0, i2, i3);
    }
  }

  // ---------- rim ----------
  const rimTop = [], rimBot = [];
  for (let ia = 0; ia < segs; ia++) {
    const a = ia / segs * TAU;
    const rad = isl.r * edge(a);
    const x = isl.x + Math.cos(a) * rad, z = isl.z + Math.sin(a) * rad;
    const y = isl.topFn(x, z);
    rimTop.push({ x, y, z, a });
    const rad2 = rad * (0.965 + 0.02 * Math.sin(a * 5 + isl.seed));
    const y2 = y - rimDrop * (1 + (fbm2(Math.cos(a) * 3 + 5, Math.sin(a) * 3, isl.seed + 5, 2) - 0.5) * 0.5);
    rimBot.push({ x: isl.x + Math.cos(a) * rad2, y: y2, z: isl.z + Math.sin(a) * rad2, a });
  }
  for (let ia = 0; ia < segs; ia++) {
    const ia1 = (ia + 1) % segs;
    const A = rimTop[ia], B = rimTop[ia1], C = rimBot[ia1], D = rimBot[ia];
    const nA = [Math.cos(A.a) * 0.92, 0.25, Math.sin(A.a) * 0.92];
    const nB = [Math.cos(B.a) * 0.92, 0.25, Math.sin(B.a) * 0.92];
    const nC = [Math.cos(C.a) * 0.9, -0.35, Math.sin(C.a) * 0.9];
    const nD = [Math.cos(D.a) * 0.9, -0.35, Math.sin(D.a) * 0.9];
    const vary = 0.82 + 0.25 * fbm2(ia * 0.4, isl.seed, isl.seed + 7, 2);
    const cTop = [rockCol[0] * vary * 0.95, rockCol[1] * vary * 1.0, rockCol[2] * vary * 0.9];
    const cBot = [rockCol[0] * vary * 0.72, rockCol[1] * vary * 0.7, rockCol[2] * vary * 0.72];
    const uvAt = (a) => (a / TAU) * (TAU * isl.r / uvS);
    const i0 = mb.vert([A.x, A.y, A.z], nA, uvAt(A.a), 0, cTop, rockTile, 0);
    const i1 = mb.vert([B.x, B.y, B.z], nB, uvAt(B.a), 0, cTop, rockTile, 0);
    const i2 = mb.vert([C.x, C.y, C.z], nC, uvAt(B.a), rimDrop / uvS, cBot, rockTile, 0);
    const i3 = mb.vert([D.x, D.y, D.z], nD, uvAt(A.a), rimDrop / uvS, cBot, rockTile, 0);
    mb.I.push(i0, i1, i2, i0, i2, i3);
  }

  // ---------- underside ----------
  const rowsU = [];
  for (let k = 0; k <= underRings; k++) {
    const t = k / underRings;
    const row = [];
    for (let ia = 0; ia < segs; ia++) {
      const a = ia / segs * TAU;
      const e = edge(a);
      const lump = 1 + (fbm2(Math.cos(a) * 1.8 + t * 1.3, Math.sin(a) * 1.8 - t * 0.9, isl.seed + 13, 3) - 0.5) * 0.5 * (0.25 + t);
      const rad = k === 0 ? isl.r * 0.965 * e : Math.max(0.02, isl.r * 0.95 * e * (1 - Math.pow(t, 1.22)) * lump);
      const yTop = isl.y + (isl.topFn(isl.x + Math.cos(a) * isl.r * 0.9, isl.z + Math.sin(a) * isl.r * 0.9) - isl.y) - rimDrop;
      const dy = depth * Math.pow(t, 0.85) * (1 + (fbm2(Math.cos(a) * 1.1, Math.sin(a) * 1.1 + k, isl.seed + 23, 2) - 0.5) * 0.25);
      row.push({ r: rad, y: yTop - dy, a, t });
    }
    rowsU.push(row);
  }
  for (let k = 0; k < underRings; k++) {
    for (let ia = 0; ia < segs; ia++) {
      const ia1 = (ia + 1) % segs;
      const A = rowsU[k][ia], B = rowsU[k][ia1], C = rowsU[k + 1][ia1], D = rowsU[k + 1][ia];
      const mk = (p, tNext) => {
        const rad = [Math.cos(p.a), Math.sin(p.a)];
        const dr = (tNext.r - p.r), dy = (tNext.y - p.y);
        const drr = dr / Math.hypot(dr, dy || 1e-4), dyy = dy / Math.hypot(dr, dy || 1e-4);
        let nx = rad[0] * (-dyy), ny = drr, nz = rad[1] * (-dyy);
        const l = Math.hypot(nx, ny, nz) || 1;
        return { x: isl.x + rad[0] * p.r, y: p.y, z: isl.z + rad[1] * p.r, n: [nx / l, ny / l, nz / l] };
      };
      // outward normals: use neighboring ring points for finite diff
      const nrm = (kk, jj) => {
        const kp = Math.min(underRings, kk + 1), km = Math.max(0, kk - 1);
        const rp = rowsU[kp][jj].r, rm = rowsU[km][jj].r;
        const tp = rowsU[kp][jj].t, tm = rowsU[km][jj].t;
        const drdt = (rp - rm) / Math.max(1e-4, tp - tm);
        const dydt = (rowsU[kp][jj].y - rowsU[km][jj].y) / Math.max(1e-4, tp - tm);
        const a = rowsU[kk][jj].a;
        let nx = Math.cos(a) * (-dydt), ny = drdt, nz = Math.sin(a) * (-dydt);
        const l = Math.hypot(nx, ny, nz) || 1;
        return [nx / l, ny / l, nz / l];
      };
      const pA = [isl.x + Math.cos(A.a) * A.r, A.y, isl.z + Math.sin(A.a) * A.r];
      const pB = [isl.x + Math.cos(B.a) * B.r, B.y, isl.z + Math.sin(B.a) * B.r];
      const pC = [isl.x + Math.cos(C.a) * C.r, C.y, isl.z + Math.sin(C.a) * C.r];
      const pD = [isl.x + Math.cos(D.a) * D.r, D.y, isl.z + Math.sin(D.a) * D.r];
      const vv = (kk) => k === kk ? k / underRings : 0;
      const shadeAt = (p, kk) => {
        const n = fbm2(Math.cos(p.a) * 2.4 + isl.seed, Math.sin(p.a) * 2.4 + kk * 0.5, isl.seed + 41, 3);
        const t = p.t;
        const k2 = (0.95 - t * 0.26) * (0.76 + n * 0.5);
        const col = [rockCol[0] * k2, rockCol[1] * k2 * 0.97, rockCol[2] * k2 * 0.93];
        // faint mossy patches right under the rim
        if (kk === 0) {
          const m = smoothstep(0.66, 0.86, fbm2(Math.cos(p.a) * 2 + 9, Math.sin(p.a) * 2, isl.seed + 51, 2)) * 0.34;
          return [lerp(col[0], 0.3, m), lerp(col[1], 0.42, m), lerp(col[2], 0.24, m)];
        }
        return col;
      };
      // cumulative v by ring
      const vOf = (kk) => { let s = 0; for (let i = 0; i < kk; i++) s += Math.hypot(rowsU[i + 1][ia].r - rowsU[i][ia].r, rowsU[i + 1][ia].y - rowsU[i][ia].y); return s / uvS; };
      const uC = (segs) => (ia / segs) * (TAU * isl.r * 0.72 / uvS);
      const vA = 0; // computed below relative
      const uvA = (a, kk) => [(a / TAU) * (TAU * isl.r * 0.72 / uvS), vOf(kk)];
      const _v = (p, kk) => vOf(kk);
      const nA = nrm(k, ia), nB = nrm(k, ia1), nC = nrm(k + 1, ia1), nD = nrm(k + 1, ia);
      const uv = (a, kk) => [(a / TAU) * (TAU * isl.r * 0.72 / uvS), vOf(kk)];
      const uA = uv(A.a, k), uB = uv(B.a, k), uCc = uv(B.a, k + 1), uD = uv(A.a, k + 1);
      const i0 = mb.vert(pA, nA, uA[0], uA[1], shadeAt(A, k), rockTile, 0);
      const i1 = mb.vert(pB, nB, uB[0], uB[1], shadeAt(B, k), rockTile, 0);
      const i2 = mb.vert(pC, nC, uC[0], uC[1], shadeAt(C, k + 1), rockTile, 0);
      const i3 = mb.vert(pD, nD, uD[0], uD[1], shadeAt(D, k + 1), rockTile, 0);
      mb.I.push(i0, i1, i2, i0, i2, i3);
    }
  }
  // hanging rock spikes under island
  const rng = makeRng(isl.seed + 777);
  const nSpikes = o.spikes === undefined ? Math.round(isl.r * 0.28) : o.spikes;
  for (let i = 0; i < nSpikes; i++) {
    const a = rng() * TAU, rr = Math.sqrt(rng()) * isl.r * 0.62;
    const tAt = Math.min(0.85, rr / (isl.r * 0.9));
    const approxTop = isl.y - rimDrop - depth * Math.pow(tAt, 0.85);
    const under = approxTop - depth * 0.15 * rng();
    const rad = Math.max(1.0, isl.r * 0.16 * (0.5 + rng() * 0.9) * (1 - tAt * 0.4));
    mb.rock(isl.x + Math.cos(a) * rr, under - rad * 1.2, isl.z + Math.sin(a) * rr, rad * 0.8, rad * 2.2, rad * 0.8, isl.seed + i * 3.1, rockTile, tint(rockCol, 0.72 + rng() * 0.12), { jitter: 0.45 });
  }
}

// -------------------------- nature decor helpers ---------------------------
function addMossPatch(mb, x, y, z, r, seed, col) {
  mb.rock(x, y + 0.02, z, r, 0.05 + r * 0.025, r * (0.78 + hashN(seed, 2, 0, 3) * 0.4), seed, TILE.MOSS, col || [0.82, 0.95, 0.78], { jitter: 0.3, flatCol: true });
}
function addGrassTuft(mb, x, y, z, rng, height, col, tile, wide) {
  const n = 4 + Math.floor(rng() * 4);
  const w0 = wide || 0.075;
  for (let i = 0; i < n; i++) {
    const a = rng() * TAU, r = rng() * 0.16;
    const bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r;
    const h = (height || 0.55) * (0.6 + rng() * 0.7);
    const lean = (rng() - 0.5) * 0.45;
    const wx = Math.cos(a + 1.3) * w0, wz = Math.sin(a + 1.3) * w0;
    const tip = [bx + Math.cos(a) * lean * h, y + h, bz + Math.sin(a) * lean * h];
    const c = tint(col || [1.28, 1.28, 0.84], 0.8 + rng() * 0.35);
    const b0 = [bx - wx, y - 0.03, bz - wz], b1 = [bx + wx, y - 0.03, bz + wz];
    mb.tri(b0, b1, tip, c, tile === undefined ? TILE.LEAVES : tile, { uvScale: 0.8, doubleSided: true });
  }
}
function addFlower(mb, x, y, z, rng, col) {
  const pc = tint(col || [1.0, 0.9, 0.5], 0.9 + rng() * 0.2);
  const n = 2 + Math.floor(rng() * 2);
  for (let k = 0; k < n; k++) {
    const a = rng() * TAU, d = rng() * 0.14;
    const fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d;
    const h = 0.12 + rng() * 0.15;
    mb.box(fx, y + h / 2, fz, 0.03, h, 0.03, TILE.MOSS, [0.74, 0.92, 0.54], { uvScale: 0.7, shade: false });
    mb.sphere(fx, y + h + 0.035, fz, 0.1, 0.052, 0.1, 6, 4, TILE.PLASTER, tint(pc, 0.9 + rng() * 0.25), { emit: 0.1, uvScale: 0.8 });
    mb.sphere(fx, y + h + 0.065, fz, 0.04, 0.03, 0.04, 5, 3, TILE.GOLD, [1, 0.85, 0.4], { emit: 0.45 });
  }
}
function addBush(mb, x, y, z, r, seed, rng, col) {
  const r2 = makeRng(Math.floor(seed * 1000) + 5);
  const n = 3 + Math.floor(r2() * 3);
  const base = col || [0.8, 1.0, 0.72];
  for (let i = 0; i < n; i++) {
    const a = r2() * TAU, d = r2() * r * 0.7;
    const rr = r * (0.55 + r2() * 0.45);
    mb.rock(x + Math.cos(a) * d, y + rr * 0.55, z + Math.sin(a) * d, rr, rr * 0.8, rr, seed + i * 2.3, TILE.LEAVES, tint(base, 0.72 + r2() * 0.4), { jitter: 0.35, uvScale: 1.6 });
  }
}

function addVine(mb, x, y, z, len, rng, opts) {
  opts = opts || {};
  const segs = Math.max(3, Math.floor(len / 0.55));
  let px = x, py = y, pz = z;
  const sway = (rng() - 0.5) * 0.3;
  const col = opts.col || [0.78, 0.95, 0.66];
  for (let i = 0; i < segs; i++) {
    const t = (i + 1) / segs;
    const nx = x + sway * t * t + Math.sin(i * 1.7 + x) * 0.09, nz = z + sway * t * 0.7 + Math.cos(i * 1.3 + z) * 0.09, ny = y - len * t;
    // stem as crossed thin quads
    const wx = 0.045, wz = 0.045;
    mb.quad([px - wx, py, pz], [px + wx, py, pz], [nx + wx, ny, nz], [nx - wx, ny, nz], tint([0.5, 0.62, 0.36], 0.9), TILE.MOSS, { uvScale: 0.7, doubleSided: true });
    mb.quad([px, py, pz - wz], [px, py, pz + wz], [nx, ny, nz + wz], [nx, ny, nz - wz], tint([0.45, 0.58, 0.34], 0.9), TILE.MOSS, { uvScale: 0.7, doubleSided: true });
    if (i % 1 === 0) {
      const r = 0.1 + rng() * 0.09;
      mb.sphere((px + nx) / 2 + (rng() - 0.5) * 0.18, (py + ny) / 2 + (rng() - 0.5) * 0.12, (pz + nz) / 2 + (rng() - 0.5) * 0.18, r * 1.15, r * 0.85, r * 1.15, 5, 3, TILE.LEAVES, tint(col, 0.75 + rng() * 0.4), { uvScale: 1.2 });
    }
    px = nx; py = ny; pz = nz;
  }
}

// Tree generators ------------------------------------------------------------
function addTree(mb, x, y, z, rng, style, opts) {
  opts = opts || {};
  const s = opts.scale || (0.85 + rng() * 0.45);
  const solid = opts.solid !== false;
  const colBrown = [0.92, 0.85, 0.78];
  fline: {
    if (style === 'pine') {
      const h = (5.2 + rng() * 2.2) * s;
      const tr = 0.26 * s;
      mb.cyl(x, y - 0.25, z, tr * 1.15, tr * 0.7, h * 0.42, 7, TILE.BARK, colBrown, { uvScale: 1.3 });
      const layers = 4;
      for (let i = 0; i < layers; i++) {
        const t = i / layers;
        const r = (1.9 - t * 1.35) * s * (0.9 + rng() * 0.2);
        const ch = (2.5 - t * 0.7) * s;
        const cy = y + h * 0.26 + t * h * 0.62;
        mb.cone(x + (rng() - 0.5) * 0.15, cy, z + (rng() - 0.5) * 0.15, r, ch, 9, TILE.LEAVES, tint(opts.leafCol || [0.72, 0.98, 0.74], 0.85 + rng() * 0.22), { uvScale: 1.8, jitter: 0 });
      }
      if (solid) addSolidCircle(x, z, tr * 1.1, y, y + h * 0.6, 'tree');
      break fline;
    }
    if (style === 'cypress') {
      const h = (6 + rng() * 2.5) * s;
      mb.cyl(x, y - 0.2, z, 0.22 * s, 0.16 * s, h * 0.3, 6, TILE.BARK, colBrown, { uvScale: 1.2 });
      mb.lathe(x, y + h * 0.2, z, [[0.75 * s, 0], [1.0 * s, h * 0.18], [0.85 * s, h * 0.48], [0.45 * s, h * 0.75], [0.001, h * 0.86]], 8, TILE.LEAVES, opts.leafCol || [0.62, 0.9, 0.62], { uvScale: 1.7 });
      if (solid) addSolidCircle(x, z, 0.34 * s, y, y + h * 0.5, 'tree');
      break fline;
    }
    if (style === 'dead') {
      const h = (4.4 + rng() * 2.4) * s;
      const tr = 0.3 * s;
      mb.cyl(x, y - 0.3, z, tr * 1.3, tr * 0.6, h * 0.72, 7, TILE.BARK, tint(opts.barkCol || colBrown, 0.62), { uvScale: 1.3 });
      const nb = 5 + Math.floor(rng() * 3);
      for (let i = 0; i < nb; i++) {
        const t = 0.32 + rng() * 0.55;
        const a = rng() * TAU, len = (1.3 + rng() * 1.8) * s;
        const by = y + h * 0.72 * t;
        const ex = x + Math.cos(a) * len, ey = by + len * (0.35 + rng() * 0.5), ez = z + Math.sin(a) * len;
        const mx = x + Math.cos(a) * len * 0.45, my = by + len * 0.16, mz = z + Math.sin(a) * len * 0.45;
        branchBetween(mb, [x, by, z], [mx, my, mz], tr * 0.5 * (1.1 - t), 5, TILE.BARK, tint(opts.barkCol || colBrown, 0.58));
        branchBetween(mb, [mx, my, mz], [ex, ey, ez], tr * 0.3 * (1.1 - t), 4, TILE.BARK, tint(opts.barkCol || colBrown, 0.55));
        if (rng() < 0.6) {
          const ex2 = ex + (rng() - 0.5) * len, ey2 = ey + len * 0.3, ez2 = ez + (rng() - 0.5) * len;
          branchBetween(mb, [mx, my, mz], [ex2, ey2, ez2], tr * 0.22, 4, TILE.BARK, tint(opts.barkCol || colBrown, 0.52));
        }
      }
      if (solid) addSolidCircle(x, z, tr * 1.1, y, y + h * 0.7, 'tree');
      break fline;
    }
    // oak / blossom
    const h = (3.6 + rng() * 1.8) * s;
    const tr = 0.36 * s;
    const trunkCol = tint(colBrown, 0.9);
    mb.lathe(x, y - 0.3, z, [[tr * 1.35, 0], [tr * 0.95, h * 0.35], [tr * 0.8, h * 0.8], [tr * 0.55, h]], 8, TILE.BARK, trunkCol, { uvScale: 1.4 });
    // roots flare
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 + rng() * 0.8;
      mb.rock(x + Math.cos(a) * tr * 1.1, y + 0.08, z + Math.sin(a) * tr * 1.1, tr * 0.9, 0.22 * s, tr * 0.9, x + i, TILE.BARK, tint(trunkCol, 0.85), { jitter: 0.3, uvScale: 1.2 });
    }
    // branches
    const branches = 3 + Math.floor(rng() * 2);
    for (let i = 0; i < branches; i++) {
      const a = rng() * TAU, len = (1.2 + rng() * 0.8) * s;
      const by = y + h * (0.72 + rng() * 0.2);
      branchBetween(mb, [x, by, z], [x + Math.cos(a) * len, by + len * 0.75, z + Math.sin(a) * len], tr * 0.42, 5, TILE.BARK, tint(trunkCol, 0.8));
    }
    // canopy
    const baseCol = opts.leafCol || [0.82, 1.05, 0.74];
    const blobs = 6 + Math.floor(rng() * 3);
    const ccx = x, ccy = y + h + 0.9 * s, ccz = z;
    for (let i = 0; i < blobs; i++) {
      const a = rng() * TAU, rad = rng() * 1.5 * s;
      const rr = (1.15 + rng() * 0.7) * s;
      mb.rock(ccx + Math.cos(a) * rad, ccy + (rng() - 0.35) * 1.5 * s, ccz + Math.sin(a) * rad, rr, rr * (0.72 + rng() * 0.22), rr, x + i * 2.7 + z, TILE.LEAVES, tint(baseCol, 0.72 + rng() * 0.42), { jitter: 0.36, uvScale: 1.7 });
    }
    if (solid) addSolidCircle(x, z, tr * 1.15, y, y + h * 0.9, 'tree');
  }
}
function branchBetween(mb, a, b, r0, segs, tile, col) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return;
  const dir = [dx / len, dy / len, dz / len];
  const up = Math.abs(dir[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  const side = V3.norm(V3.cross(up, dir));
  const side2 = V3.cross(dir, side);
  const r1 = r0 * 0.68;
  for (let j = 0; j < segs; j++) {
    const a0 = j / segs * TAU, a1 = (j + 1) / segs * TAU;
    const o0 = V3.add(V3.scale(side, Math.cos(a0)), V3.scale(side2, Math.sin(a0)));
    const o1 = V3.add(V3.scale(side, Math.cos(a1)), V3.scale(side2, Math.sin(a1)));
    const p0 = V3.add(a, V3.scale(o0, r0)), p1 = V3.add(a, V3.scale(o1, r0));
    const p2 = V3.add(b, V3.scale(o1, r1)), p3 = V3.add(b, V3.scale(o0, r1));
    const u0 = j / segs * 1.2, u1 = (j + 1) / segs * 1.2;
    const i0 = mb.vert(p0, o0, u0, 0, col, tile, 0);
    const i1 = mb.vert(p1, o1, u1, 0, col, tile, 0);
    const i2 = mb.vert(p2, o1, u1, len / 1.2, col, tile, 0);
    const i3 = mb.vert(p3, o0, u0, len / 1.2, col, tile, 0);
    mb.I.push(i0, i1, i2, i0, i2, i3);
  }
}

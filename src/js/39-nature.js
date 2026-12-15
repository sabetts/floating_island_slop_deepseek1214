// ---------------------------------------------------------------------------
// Nature scattering, clouds, golden relic mesh
// ---------------------------------------------------------------------------
function scatterPoints(isl, rng, count, minR, maxR, margin, spacing, allowSoft) {
  const pts = [];
  let tries = 0;
  const minD = minR === undefined ? isl.r * 0.1 : minR;
  const maxD = maxR === undefined ? isl.r * 0.9 : maxR;
  while (pts.length < count && tries < count * 40 + 40) {
    tries++;
    const a = rng() * TAU, d = minD + Math.sqrt(rng()) * (maxD - minD);
    const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d;
    if (Math.hypot(x - isl.x, z - isl.z) > maxD) continue;
    if (!keepOutFree(isl, x, z, margin || 0, allowSoft)) continue;
    let ok = true;
    for (const p of pts) if (Math.hypot(p[0] - x, p[1] - z) < (spacing || 0)) { ok = false; break; }
    if (!ok) continue;
    pts.push([x, z]);
  }
  return pts;
}

function scatterTrees(mb, isl, rng, count, styles, opts) {
  opts = opts || {};
  const pts = scatterPoints(isl, rng, count, opts.minR, opts.maxR, opts.margin === undefined ? 2.4 : opts.margin, opts.spacing === undefined ? 3.4 : opts.spacing);
  for (const p of pts) {
    const st = styles[Math.floor(rng() * styles.length)];
    addTree(mb, p[0], isl.topFn(p[0], p[1]), p[1], rng, st, { scale: (opts.scale || 1) * (0.8 + rng() * 0.45), leafCol: opts.leafCol, solid: opts.solid !== false });
    addKeepOut(isl, p[0], p[1], 1.5);
  }
  return pts;
}

function scatterRocks(mb, isl, rng, count, opts) {
  opts = opts || {};
  const minS = opts.min === undefined ? 0.45 : opts.min, maxS = opts.max === undefined ? 1.3 : opts.max;
  const pts = scatterPoints(isl, rng, count, opts.minR, opts.maxR, opts.margin === undefined ? 1.0 : opts.margin, opts.spacing === undefined ? 1.8 : opts.spacing);
  for (const p of pts) {
    const s = lerp(minS, maxS, Math.pow(rng(), 1.6));
    const y = isl.topFn(p[0], p[1]);
    const mossy = opts.moss && rng() < opts.moss;
    const tile = mossy ? TILE.MOSS : (opts.tile !== undefined ? opts.tile : TILE.ROCK);
    const col = mossy ? [0.9, 1.0, 0.82] : tint(opts.col || [0.88, 0.86, 0.82], 0.82 + rng() * 0.3);
    mb.rock(p[0], y + s * 0.22, p[1], s * (0.9 + rng() * 0.35), s * (0.62 + rng() * 0.25), s * (0.85 + rng() * 0.35), rng() * 99, tile, col, { jitter: 0.36 });
    if (s > 0.85 && opts.solid !== false) addSolidCircle(p[0], p[1], s * 0.78, y - 0.2, y + s * 0.9, 'rock');
  }
}

function scatterMoss(mb, isl, rng, count, margin) {
  const pts = scatterPoints(isl, rng, count, isl.r * 0.15, isl.r * 0.93, margin === undefined ? 0.6 : margin, 1.6, true);
  for (const p of pts) addMossPatch(mb, p[0], isl.topFn(p[0], p[1]), p[1], 0.45 + rng() * 0.65, rng() * 99, [0.78 + rng() * 0.12, 0.93, 0.76]);
}

function scatterGrass(mb, isl, rng, count, opts) {
  opts = opts || {};
  for (let i = 0; i < count; i++) {
    const a = rng() * TAU, d = Math.sqrt(rng()) * isl.r * 0.93;
    const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d;
    if (!keepOutFree(isl, x, z, 0.1, true)) continue;
    addGrassTuft(mb, x, isl.topFn(x, z), z, rng, opts.height || 0.52, opts.col);
  }
}

const FLOWER_COLS = [[1.15, 1.05, 0.78], [1.15, 0.82, 0.86], [0.88, 0.82, 1.22], [1.15, 0.82, 0.52], [0.95, 0.95, 1.22]];
function scatterFlowers(mb, isl, rng, count, cols, margin) {
  const pts = scatterPoints(isl, rng, count, isl.r * 0.12, isl.r * 0.92, margin === undefined ? 0.5 : margin, 0.6, true);
  for (const p of pts) addFlower(mb, p[0], isl.topFn(p[0], p[1]), p[1], rng, (cols || FLOWER_COLS)[Math.floor(rng() * (cols || FLOWER_COLS).length)]);
}

function scatterBushes(mb, isl, rng, count, col) {
  const pts = scatterPoints(isl, rng, count, isl.r * 0.15, isl.r * 0.9, 1.4, 2.4);
  for (const p of pts) {
    addBush(mb, p[0], isl.topFn(p[0], p[1]), p[1], 0.6 + rng() * 0.6, rng() * 99, rng, col);
  }
}

function scatterVines(mb, isl, rng, count, skipAngles, opts) {
  opts = opts || {};
  for (let i = 0; i < count; i++) {
    const a = rng() * TAU;
    let skip = false;
    if (skipAngles) for (const s of skipAngles) if (Math.abs(wrapAngle(a - s)) < (opts.skipWidth || 0.3)) skip = true;
    if (skip) continue;
    const rad = isl.r * (0.95 + rng() * 0.03);
    const x = isl.x + Math.cos(a) * rad, z = isl.z + Math.sin(a) * rad;
    const y = isl.topFn(isl.x + Math.cos(a) * isl.r * 0.9, isl.z + Math.sin(a) * isl.r * 0.9) - 0.4;
    addVine(mb, x, y, z, 1.8 + rng() * (opts.maxLen || 5.5), rng, { col: opts.col });
  }
}

// -------------------------------- clouds -----------------------------------
function addCloudCluster(mb, cx, cy, cz, scale, rng, col) {
  const n = 9 + Math.floor(rng() * 4);
  const baseCol = col || [0.96, 0.97, 1.0];
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1;
    const r = scale * (0.27 + rng() * 0.22) * (1 - 0.38 * Math.abs(t));
    const px = cx + t * scale * 1.15 + (rng() - 0.5) * scale * 0.35;
    const pz = cz + (rng() - 0.5) * scale * 0.8;
    const py = cy + (rng() - 0.35) * scale * 0.32 - Math.abs(t) * scale * 0.14;
    const cc = tint(baseCol, 0.92 + rng() * 0.12);
    mb.sphere(px, py, pz, r * 1.4, r * 0.82, r * 1.2, 8, 5, TILE.PLASTER, cc, { uvScale: 4 });
  }
}

function buildClouds(cryptInfo) {
  const lightMB = new MeshBuilder(), darkMB = new MeshBuilder();
  const rng = makeRng(9090);
  // under-island clouds
  const under = [
    [0, -15, -18, 10], [0, -19, 20, 12], [-28, -10, 4, 8], [27, -9, -4, 7.5], [22, -14, 30, 9],
    [52, -8, -40, 8], [64, -12, -16, 9], [-52, -7, -46, 8], [-64, -12, -22, 10], [42, -9, 46, 9], [56, -13, 26, 8],
    // waterfall mist cloud (near main fall base)
    [-25.6, -32.2, 25.4, 5.6], [-24.0, -34.0, 23.4, 4.8], [-27.6, -33.6, 27.8, 5.0],
    // high clouds
    [-34, 34, 24, 9], [30, 38, -6, 8.5], [-8, 42, -52, 10], [46, 35, 62, 9], [-62, 30, 16, 8], [16, 46, 20, 7],
    [-20, 36, 70, 8.5], [64, 40, -50, 9.5]
  ];
  for (const u of under) addCloudCluster(lightMB, u[0], u[1], u[2], u[3], rng, [0.95, 0.96, 1.0]);
  // crypt shroud: dark clouds ring around crypt isle (0, 4, 86) r 19
  const darkCol = [0.6, 0.56, 0.72];
  const darkSpots = [
    [-24, -9, 76, 9], [24, -10, 78, 10], [-26, -8, 92, 10], [26, -8, 94, 11],
    [-17, -12, 64, 8], [18, -12, 66, 8.5], [-17, -10, 108, 10], [17, -10, 108, 11],
    [-8, -8, 118, 10], [32, -11, 88, 10], [-33, -11, 86, 10], [0, -13, 82, 11],
    [19, -5, 70, 4.5], [-20, -5, 72, 4.8]
  ];
  for (const u of darkSpots) addCloudCluster(darkMB, u[0], u[1], u[2], u[3], rng, darkCol);
  // a few dark clouds near bridge gap below
  addCloudCluster(darkMB, -10, -10, 46, 7, rng, darkCol);
  addCloudCluster(darkMB, 11, -11, 52, 7.5, rng, darkCol);
  return { light: uploadMesh(lightMB), dark: uploadMesh(darkMB), cloudMB: lightMB };
}

// -------------------------------- relic ------------------------------------
function buildRelicMesh() {
  const mb = new MeshBuilder();
  const goldA = [1.28, 1.04, 0.58], goldB = [1.2, 0.98, 0.55];
  mb.lathe(0, -0.46, 0, [[0.001, 0], [0.16, 0.14], [0.32, 0.46], [0.001, 0.92]], 6, TILE.GOLD, goldA, { emit: 1.0, uvScale: 0.8 });
  mb.lathe(0, -0.06, 0, [[0.44, 0], [0.52, 0.03], [0.44, 0.12]], 18, TILE.GOLD, goldB, { emit: 0.8, uvScale: 0.9 });
  mb.lathe(0, -0.06, 0, [[0.44, 0.12], [0.52, 0.09], [0.44, 0]], 18, TILE.GOLD, goldB, { emit: 0.8, uvScale: 0.9 });
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3;
    mb.sphere(Math.cos(a) * 0.78, 0.05, Math.sin(a) * 0.78, 0.085, 0.085, 0.085, 6, 4, TILE.GOLD, [1.35, 1.08, 0.62], { emit: 1.4 });
  }
  // base pedestal-less floating finial
  mb.lathe(0, 0.5, 0, [[0.001, 0], [0.1, 0.12], [0.001, 0.24]], 6, TILE.GOLD, goldA, { emit: 1.0, uvScale: 0.8 });
  return uploadMesh(mb);
}

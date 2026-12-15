// ---------------------------------------------------------------------------
// World assembly
// ---------------------------------------------------------------------------
function addSteppingRock(mb, x, topY, z, r, seed, opts) {
  opts = opts || {};
  const rng = makeRng(seed);
  const topTile = opts.topTile !== undefined ? opts.topTile : TILE.GRASS;
  const topCol = opts.topCol || [0.9, 0.95, 0.8];
  mb.rock(x, topY - r * 0.52, z, r * 1.02, r * 0.52, r * 1.02, seed, opts.rockTile !== undefined ? opts.rockTile : TILE.ROCK, opts.underCol || [0.86, 0.84, 0.8], { jitter: 0.3 });
  mb.lathe(x, topY - 0.22, z, [[r * 0.8, 0], [r * 0.82, 0.1], [r * 0.76, 0.22]], 18, topTile, topCol, { uvScale: 1.8, caps: true, capCol: topCol });
  addPlatformDisc(x, z, r * 0.8, topY, 'grass');
  // hanging little spikes
  for (let i = 0; i < 2; i++) {
    const a = rng() * TAU, d = rng() * r * 0.4;
    mb.rock(x + Math.cos(a) * d, topY - r * 1.55 - rng() * r * 0.5, z + Math.sin(a) * d, r * 0.3, r * 0.6, r * 0.3, seed + i * 3, TILE.ROCK, tint(opts.underCol || [0.86, 0.84, 0.8], 0.72), { jitter: 0.35 });
  }
  addMossPatch(mb, x + (rng() - 0.5) * r * 0.5, topY, z + (rng() - 0.5) * r * 0.5, r * 0.28, seed + 5, [0.88, 1.0, 0.82]);
  addGrassTuft(mb, x + (rng() - 0.5) * r * 0.7, topY, z + (rng() - 0.5) * r * 0.7, rng, 0.45, opts.grassCol);
  if (opts.tree) {
    const style = opts.tree;
    addTree(mb, x, topY, z, rng, style, { scale: opts.treeScale || 0.8, leafCol: opts.leafCol, solid: opts.solidTree !== false });
    if (opts.solidTree === false) { /* no solid */ }
  }
  if (opts.bush) addBush(mb, x + rng.range(-r * 0.4, r * 0.4), topY, z + rng.range(-r * 0.4, r * 0.4), 0.5, seed + 9, rng, opts.leafCol);
  return { x, z, topY, r };
}

function addProps(mb, isl, rng) {
  // barrels & crates helper
  const barrel = (x, z) => {
    const y = isl.topFn(x, z);
    mb.lathe(x, y, z, [[0.34, 0], [0.4, 0.22], [0.42, 0.5], [0.38, 0.86], [0.3, 0.9]], 10, TILE.WOOD, [0.95, 0.85, 0.72], { uvScale: 1.0, caps: true });
    mb.lathe(x, y + 0.2, z, [[0.405, 0], [0.425, 0.05]], 10, TILE.DARKROCK, [0.4, 0.38, 0.4], { uvScale: 0.8 });
    mb.lathe(x, y + 0.68, z, [[0.41, 0], [0.385, 0.05]], 10, TILE.DARKROCK, [0.4, 0.38, 0.4], { uvScale: 0.8 });
  };
  const crate = (x, z, s, rot) => {
    const y = isl.topFn(x, z);
    mb.box(x, y + s / 2, z, s, s, s, TILE.WOOD, [0.98, 0.88, 0.74], { rotY: rot || 0, uvScale: 1.1 });
    mb.box(x, y + s / 2, z, s * 1.04, s * 0.12, s * 1.04, TILE.WOOD, [0.62, 0.52, 0.44], { rotY: rot || 0, uvScale: 1.1 });
  };
  const barrelSpots = [[-9.3, -8.6], [-8.7, -9.1], [-15.3, 0.2], [1.9, -12.2], [7.4, -4.2], [14.2, 11.2]];
  for (const b of barrelSpots) barrel(b[0], b[1]);
  const crateSpots = [[-9.9, -9.5, 0.7, 0.3], [1.0, -12.6, 0.8, -0.2], [6.6, -3.6, 0.65, 0.5], [13.6, 10.4, 0.75, 0.1]];
  for (const c of crateSpots) crate(c[0], c[1], c[2], c[3]);
  // lantern posts along paths
  const lamps = [[1.9, 9.4], [-0.1, 4.2], [-4.9, -2.6], [7.3, -4.9], [3.2, 5.4], [12.6, 6.2]];
  for (const l of lamps) {
    const y = isl.topFn(l[0], l[1]);
    mb.box(l[0], y + 0.86, l[1], 0.13, 1.8, 0.13, TILE.WOOD, WOOD_DARK, { uvScale: 1.1 });
    mb.box(l[0], y + 1.76, l[1], 0.12, 0.12, 0.5, TILE.WOOD, WOOD_DARK, { uvScale: 1.1 });
    // hanging lantern
    const lx = l[0], ly = y + 1.5, lz = l[1] + 0.22;
    mb.box(lx, y + 1.66, lz, 0.04, 0.16, 0.04, TILE.DARKROCK, [0.32, 0.3, 0.32], { shade: false, uvScale: 0.8 });
    mb.box(lx, ly, lz, 0.2, 0.26, 0.2, TILE.GOLD, [1.02, 0.8, 0.42], { emit: 0.8, uvScale: 0.8 });
    mb.box(lx, ly + 0.16, lz, 0.28, 0.07, 0.28, TILE.DARKROCK, [0.32, 0.3, 0.32], { uvScale: 0.8 });
    mb.box(lx, ly - 0.16, lz, 0.24, 0.06, 0.24, TILE.DARKROCK, [0.32, 0.3, 0.32], { uvScale: 0.8 });
    for (const cx of [-0.11, 0.11]) for (const cz of [-0.11, 0.11]) mb.box(lx + cx, ly, lz + cz, 0.035, 0.28, 0.035, TILE.DARKROCK, [0.3, 0.28, 0.3], { shade: false, uvScale: 0.8 });
    World.flames.push({ x: lx, y: ly + 0.02, z: lz, s: 0.35, col: [1.0, 0.72, 0.32], soft: true });
  }
}

function buildBgIsland(mb, x, y, z, r, seed, trees, styles, tower) {
  const isl = {
    id: 'bg' + seed, x, y, z, r, seed, noiseAmp: r * 0.035, walkR: r,
    bumps: [{ x: x + r * 0.2, z: z - r * 0.25, r: r * 0.6, h: r * 0.22 }, { x: x - r * 0.3, z: z + r * 0.2, r: r * 0.5, h: r * 0.12 }]
  };
  isl.topFn = function (px, pz) {
    let h = 0;
    for (const b of isl.bumps) { const d = Math.hypot(px - b.x, pz - b.z); if (d < b.r) { const t = 1 - (d / b.r) * (d / b.r); h += b.h * t * t; } }
    h += (fbm2(px * 0.05 + seed, pz * 0.05, seed, 3) - 0.5) * isl.noiseAmp;
    return y + h;
  };
  buildIslandTerrain(mb, isl, { rings: 8, segs: 36, depth: 1.15, spikes: 4, topColor: [0.9, 0.98, 0.84], underCol: [0.86, 0.84, 0.82] });
  const rng = makeRng(seed * 7 + 1);
  for (let i = 0; i < trees; i++) {
    const a = rng() * TAU, d = rng() * r * 0.55;
    const tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d;
    addTree(mb, tx, isl.topFn(tx, tz), tz, rng, styles[Math.floor(rng() * styles.length)], { scale: r * 0.085, solid: false });
  }
  if (tower) {
    const ty = isl.y + (isl.topFn(x + r * 0.15, z - r * 0.2) - y);
    mb.cyl(x + r * 0.15, ty - 2, z - r * 0.2, 2.2, 1.7, r * 0.85, 10, TILE.STONE, [0.9, 0.88, 0.84], { uvScale: 3 });
    mb.cone(x + r * 0.15, ty - 2 + r * 0.85, z - r * 0.2, 2.4, r * 0.35, 10, TILE.SLATE, [0.85, 0.9, 1.0], { uvScale: 3 });
  }
}

function buildWorld() {
  const MB = new MeshBuilder();

  // ======================= MAIN ISLAND =======================
  const P0 = [-16, 13], dirS = [-0.6, 0.8];
  const streamBumps = [];
  for (let d = 2.6; d <= 12.1; d += 0.75) streamBumps.push({ x: P0[0] + dirS[0] * d, z: P0[1] + dirS[1] * d, r: 1.65, h: -0.42 });
  const mainIsl = makeIsland({
    id: 'main', name: 'Village Isle', x: 0, y: 0, z: 0, r: 30, seed: 101, noiseAmp: 0.2, keepOut: [],
    bumps: [{ x: 17, z: -13, r: 10.5, h: 3.5 }, { x: -16, z: 13, r: 5.9, h: -0.62 }, { x: -4, z: -23, r: 7, h: 0.9 }].concat(streamBumps)
  });
  buildIslandTerrain(MB, mainIsl, { rings: 16, segs: 72, depth: 1.25, spikes: 9, topColor: [0.9, 0.94, 0.8], underCol: [0.9, 0.86, 0.8] });

  // paths
  const rngP = makeRng(555);
  const pathMain = [[3, 14], [1.5, 9], [-0.5, 4], [-3, 0], [-5.5, -3.5], [-7, -6.5]];
  const pathWind = [[-3, 0], [2, -2], [7, -5], [11, -8], [13.5, -10.5]];
  const pathFarm = [[-0.5, 4], [4, 5], [9, 6.5], [12, 10], [14, 13.5]];
  addCobblePath(MB, mainIsl, pathMain, rngP, 1.6);
  addCobblePath(MB, mainIsl, pathWind, rngP, 1.3);
  addCobblePath(MB, mainIsl, pathFarm, rngP, 1.3);
  for (const pp of pathMain.concat(pathWind, pathFarm)) addKeepOut(mainIsl, pp[0], pp[1], 1.5);

  // houses
  buildHouse(MB, mainIsl, -12.5, -10.5, 5.2, 4.2, 0.714, { roofTile: TILE.THATCH, wallCol: [0.98, 0.94, 0.86] });
  buildHouse(MB, mainIsl, -1.5, -14.5, 5.8, 4.4, -0.388, { roofTile: TILE.SLATE, roofCol: [0.92, 0.96, 1.04], wallCol: [0.95, 0.92, 0.86] });
  buildHouse(MB, mainIsl, -16.5, -2.5, 4.8, 4.0, 1.619, { roofTile: TILE.THATCH, wallCol: [1.0, 0.9, 0.8] });
  buildHouse(MB, mainIsl, 4.6, -6.2, 5.0, 4.2, -1.277, { roofTile: TILE.THATCH, wallCol: [0.93, 0.91, 0.88] });
  buildHouse(MB, mainIsl, 11.0, 13.0, 6.4, 4.8, -2.356, { roofTile: TILE.SLATE, roofCol: [0.86, 0.8, 0.78], wallCol: [0.9, 0.84, 0.75], wallH: 3.0, rise: 2.3 });
  buildWell(MB, mainIsl, -6.6, -4.6);

  // windmill
  const wmHub = buildWindmill(MB, mainIsl, 17, -13, -1.198);
  World.windmill = { hub: wmHub.hub, rotY: wmHub.rotY, mesh: buildBladesMesh(), angle: 0, speed: 0.55 };

  // farm
  const rngF = makeRng(321);
  buildCropField(MB, mainIsl, 20, 5.5, 7, 5.5, -0.3, rngF, { type: 'wheat', gateSide: 3 });
  buildCropField(MB, mainIsl, 19.5, 14.5, 6, 4.6, 0.12, rngF, { type: 'veg', gateSide: 3 });
  buildHaystack(MB, 9.2, mainIsl.topFn(9.2, 9.4), 9.4, 1.25, rngF);
  buildHaystack(MB, 7.5, mainIsl.topFn(7.5, 11.4), 11.4, 1.0, rngF);
  buildHaystack(MB, 24.4, mainIsl.topFn(24.4, 0.6), 0.6, 1.3, rngF);
  addKeepOut(mainIsl, 9.2, 9.4, 1.8); addKeepOut(mainIsl, 7.5, 11.4, 1.6);
  buildScarecrow(MB, 16.6, mainIsl.topFn(16.6, 7.6), 7.6, 2.4, rngF);
  buildCart(MB, 3.0, mainIsl.topFn(3.0, 10.8), 10.8, 0.55);
  addKeepOut(mainIsl, 3.0, 10.8, 2.0);
  addProps(MB, mainIsl, rngF);
  const mainPond = buildMainPond(MB, mainIsl, rngF);

  // main nature
  addKeepOut(mainIsl, 0, 28.0, 4.2);
  addKeepOut(mainIsl, 5.5, 21.3, 5.8);
  addKeepOut(mainIsl, 2.2, 15.2, 2.0);
  const rngM = makeRng(1011);
  {
    const t1 = [-4, -23]; addTree(MB, t1[0], mainIsl.topFn(t1[0], t1[1]), t1[1], rngM, 'oak', { scale: 1.65, leafCol: [0.86, 1.08, 0.74] }); addKeepOut(mainIsl, t1[0], t1[1], 3.2);
    const t2 = [8.6, -21.5]; addTree(MB, t2[0], mainIsl.topFn(t2[0], t2[1]), t2[1], rngM, 'pine', { scale: 1.05 }); addKeepOut(mainIsl, t2[0], t2[1], 1.6);
    const t3 = [23.8, -20.2]; addTree(MB, t3[0], mainIsl.topFn(t3[0], t3[1]), t3[1], rngM, 'pine', { scale: 1.15 }); addKeepOut(mainIsl, t3[0], t3[1], 1.6);
    const t4 = [-22.5, 8.2]; addTree(MB, t4[0], mainIsl.topFn(t4[0], t4[1]), t4[1], rngM, 'blossom', { scale: 1.1, leafCol: [1.14, 0.8, 0.9] }); addKeepOut(mainIsl, t4[0], t4[1], 2.0);
  }
  scatterTrees(MB, mainIsl, rngM, 11, ['oak', 'oak', 'pine', 'oak'], { scale: 1.0, margin: 2.6, spacing: 3.6 });
  scatterRocks(MB, mainIsl, rngM, 16, { min: 0.4, max: 1.25, moss: 0.4 });
  scatterMoss(MB, mainIsl, rngM, 22, 0.8);
  scatterGrass(MB, mainIsl, rngM, 300, {});
  scatterFlowers(MB, mainIsl, rngM, 75);
  scatterBushes(MB, mainIsl, rngM, 14);
  scatterVines(MB, mainIsl, rngM, 32, [Math.atan2(20.32, -21.48)], { skipWidth: 0.42, maxLen: 6.5 });

  // ======================= TOWER ISLE =======================
  const towerIsl = makeIsland({ id: 'tower', name: 'Tower Isle', x: 52, y: 2, z: -28, r: 14, seed: 202, noiseAmp: 0.14, keepOut: [], bumps: [] });
  buildIslandTerrain(MB, towerIsl, { rings: 11, segs: 52, depth: 1.4, spikes: 7, topColor: [0.88, 0.93, 0.79], underCol: [0.88, 0.85, 0.82] });
  const towerInfo = buildTower(MB, towerIsl, mainIsl);
  buildRuinArch(MB, towerIsl, 43.4, -22.2, 0.5, 0.85, false);
  buildRuinArch(MB, towerIsl, 58.4, -19.0, -0.7, 0.8, true);
  const rngT = makeRng(2021);
  scatterTrees(MB, towerIsl, rngT, 3, ['pine', 'pine', 'oak'], { scale: 0.95, margin: 1.6, spacing: 3.0, maxR: 13 });
  scatterRocks(MB, towerIsl, rngT, 8, { min: 0.4, max: 1.1, moss: 0.45 });
  scatterMoss(MB, towerIsl, rngT, 12, 0.8);
  scatterGrass(MB, towerIsl, rngT, 90, {});
  scatterFlowers(MB, towerIsl, rngT, 28);
  scatterBushes(MB, towerIsl, rngT, 6);
  scatterVines(MB, towerIsl, rngT, 22, null, { maxLen: 6 });
  for (let i = 0; i < 6; i++) {
    const a = rngT() * TAU, yh = 5 + rngT() * 11;
    const rr = 4.62 - 0.6 * (yh / 21.6) + 0.04;
    addVine(MB, 52 + Math.cos(a) * rr, towerInfo.baseY + yh, -28 + Math.sin(a) * rr, 2.0 + rngT() * 3.4, rngT);
  }

  // ======================= TEMPLE ISLE =======================
  const templeIsl = makeIsland({ id: 'temple', name: 'Temple Isle', x: -48, y: 3, z: -34, r: 16, seed: 303, noiseAmp: 0.14, keepOut: [], bumps: [] });
  buildIslandTerrain(MB, templeIsl, { rings: 11, segs: 56, depth: 1.45, spikes: 8, topColor: [0.9, 0.95, 0.82], underCol: [0.88, 0.86, 0.84] });
  const templeInfo = buildTemple(MB, templeIsl, mainIsl);
  const rngTe = makeRng(3031);
  for (const t of [[-58.8, -26.5, 'blossom', [1.14, 0.82, 0.92]], [-37.6, -24.8, 'blossom', [1.16, 0.86, 0.94]], [-57.2, -44.4, 'cypress', undefined], [-38.6, -44.2, 'cypress', undefined], [-62.2, -35.5, 'cypress', undefined]]) {
    if (Math.hypot(t[0] - templeIsl.x, t[1] - templeIsl.z) > templeIsl.r * 0.94) continue;
    addTree(MB, t[0], templeIsl.topFn(t[0], t[1]), t[1], rngTe, t[2], { scale: 1.0, leafCol: t[3] });
  }
  // vines on columns
  for (let i = 0; i < 5; i++) {
    const cp = templeInfo.colPos[(i * 5 + 1) % templeInfo.colPos.length];
    const w = templeInfo.lx2(cp[0] + 0.34, cp[1] + 0.22);
    addVine(MB, w[0], templeInfo.floorY + 5.1, w[1], 1.9 + rngTe() * 2.8, rngTe);
  }
  // fallen column drums
  for (const d of [[-56.6, -30.2, 0.6], [-55.2, -32.0, 1.3], [-50.2, -21.6, 0.4]]) {
    const gy = templeIsl.topFn(d[0], d[1]);
    MB.push(m4mul(m4mul(m4translate(d[0], gy + 0.42, d[1]), m4rotY(d[2])), m4rotZ(PI / 2)));
    MB.cyl(0, -0.75, 0, 0.43, 0.43, 1.5, 12, TILE.MARBLE, [0.9, 0.88, 0.84], { uvScale: 1.6, caps: true });
    MB.pop();
  }
  buildRuinArch(MB, templeIsl, -61.0, -24.6, 1.0, 0.85, true);
  scatterTrees(MB, templeIsl, rngTe, 3, ['blossom', 'cypress'], { scale: 0.9, margin: 1.6, spacing: 3.2, maxR: 14.6 });
  scatterRocks(MB, templeIsl, rngTe, 7, { min: 0.4, max: 1.0, moss: 0.5 });
  scatterMoss(MB, templeIsl, rngTe, 10, 0.6);
  scatterGrass(MB, templeIsl, rngTe, 90, {});
  scatterFlowers(MB, templeIsl, rngTe, 100, [[1.15, 0.86, 0.94], [1.18, 1.06, 0.82], [0.9, 0.86, 1.24], [1.16, 0.9, 0.96]], 0.3);
  scatterBushes(MB, templeIsl, rngTe, 9, [0.86, 1.02, 0.8]);
  scatterVines(MB, templeIsl, rngTe, 24, null, { maxLen: 6 });

  // ======================= CAVE ISLE =======================
  const caveIsl = makeIsland({ id: 'cave', name: 'Cave Isle', x: 46, y: 1, z: 36, r: 16, seed: 404, noiseAmp: 0.06, keepOut: [], bumps: [] });
  buildIslandTerrain(MB, caveIsl, { rings: 11, segs: 56, topTile: TILE.GRASS, topColor: [0.72, 0.86, 0.64], underCol: [0.78, 0.76, 0.8], depth: 1.4, spikes: 8 });
  const caveInfo = buildCave(MB, caveIsl);
  const rngC = makeRng(4041);
  for (const t of [[59.6, 31.4, 'pine'], [34.3, 44.6, 'pine'], [32.4, 34.8, 'pine'], [54.2, 47.2, 'pine'], [58.6, 43.2, 'oak', [0.74, 0.96, 0.78]]]) {
    if (Math.hypot(t[0] - caveIsl.x, t[1] - caveIsl.z) > caveIsl.r * 0.94) continue;
    addTree(MB, t[0], caveIsl.topFn(t[0], t[1]), t[1], rngC, t[2], { scale: 0.95, leafCol: t[3] });
  }
  scatterTrees(MB, caveIsl, rngC, 2, ['pine', 'oak'], { scale: 0.9, margin: 0.9, spacing: 2.6, maxR: 15, leafCol: [0.74, 0.96, 0.78] });
  scatterRocks(MB, caveIsl, rngC, 9, { min: 0.4, max: 1.1, moss: 0.55, margin: 0.5 });
  scatterMoss(MB, caveIsl, rngC, 14, 0.4);
  scatterGrass(MB, caveIsl, rngC, 85, { col: [0.82, 1.02, 0.68] });
  scatterFlowers(MB, caveIsl, rngC, 34, [[0.82, 0.88, 1.26], [0.9, 0.82, 1.26], [1.1, 0.95, 1.2]], 0.4);
  scatterBushes(MB, caveIsl, rngC, 6, [0.74, 0.95, 0.74]);
  scatterVines(MB, caveIsl, rngC, 24, null, { maxLen: 7, col: [0.66, 0.88, 0.66] });

  // ======================= CRYPT ISLE =======================
  const cryptIsl = makeIsland({ id: 'crypt', name: 'Haunted Crypt', x: 0, y: 4, z: 86, r: 19, seed: 505, noiseAmp: 0.1, keepOut: [], bumps: [] });
  buildIslandTerrain(MB, cryptIsl, {
    rings: 12, segs: 60, depth: 1.35, spikes: 9, rockTile: TILE.DARKROCK, topColor: [0.46, 0.49, 0.52], underCol: [0.62, 0.6, 0.74],
    topColFn: (function () {
      const base = topColorDefault(cryptIsl, [0.5, 0.52, 0.54]);
      return (x, z, y) => {
        const c = base(x, z, y);
        const n = fbm2(x * 0.13 + 7, z * 0.13, cryptIsl.seed + 4, 2);
        const dead = smoothstep(0.35, 0.65, n);
        return [lerp(c[0], c[0] * 0.78, dead), lerp(c[1], c[1] * 0.86, dead), lerp(c[2], c[2] * 1.02, dead)];
      };
    })()
  });
  const cryptInfo = buildCrypt(MB, cryptIsl);
  const rngCr = makeRng(5051);
  for (const p of [[0, 70], [0, 74], [0, 79]]) addKeepOut(cryptIsl, p[0], p[1], 3.0);
  scatterTrees(MB, cryptIsl, rngCr, 2, ['dead'], { scale: 0.95, margin: 0.8, spacing: 4.5, maxR: 17 });
  scatterRocks(MB, cryptIsl, rngCr, 10, { min: 0.45, max: 1.2, tile: TILE.DARKROCK, col: [0.72, 0.7, 0.86], moss: 0.25, margin: 0.4 });
  scatterMoss(MB, cryptIsl, rngCr, 12, 0.3);
  scatterGrass(MB, cryptIsl, rngCr, 55, { col: [0.6, 0.62, 0.52], height: 0.42 });
  scatterFlowers(MB, cryptIsl, rngCr, 12, [[0.86, 0.9, 1.1], [0.8, 1.1, 0.95]], 0.6);
  scatterBushes(MB, cryptIsl, rngCr, 3, [0.64, 0.74, 0.76]);
  scatterVines(MB, cryptIsl, rngCr, 26, [Math.PI / 2], { skipWidth: 0.35, maxLen: 6.5, col: [0.6, 0.68, 0.62] });

  // ======================= STEPPING STONES + ISLETS =======================
  addSteppingRock(MB, 30.9, 0.7, -16.6, 2.1, 611, { bush: false });
  addSteppingRock(MB, 35.5, 1.5, -18.9, 1.9, 612, { tree: 'pine', treeScale: 0.55 });
  addSteppingRock(MB, -30.5, 1.2, -21.5, 1.9, 613, {});
  addSteppingRock(MB, 28.6, 0.6, 22.4, 1.9, 614, { bush: true });
  // decorative islets
  addSteppingRock(MB, -28, 7, 22, 3.2, 621, { tree: 'blossom', treeScale: 0.95, leafCol: [1.12, 0.84, 0.92], bush: true });
  addSteppingRock(MB, 26, -5, 24, 2.8, 622, { tree: 'pine', treeScale: 0.85 });
  addSteppingRock(MB, -2, 12, -38, 3.4, 623, { tree: 'oak', treeScale: 1.0 });
  addSteppingRock(MB, 72, 9, 12, 3.0, 624, { tree: 'oak', treeScale: 0.9, bush: true });
  addSteppingRock(MB, -58, 10, 20, 3.4, 625, { tree: 'pine', treeScale: 1.0 });
  addSteppingRock(MB, 20, -8, 58, 3.0, 626, { tree: 'blossom', treeScale: 0.9, leafCol: [1.1, 0.86, 0.94] });
  addSteppingRock(MB, -14, -4, 44, 2.6, 627, { tree: 'pine', treeScale: 0.8 });
  addSteppingRock(MB, 8, 6, -46, 2.5, 628, { bush: true });

  // ======================= BRIDGE =======================
  World.bridge = buildBridge(mainIsl, cryptIsl);

  // ======================= DISTANT BACKGROUND ISLANDS =======================
  buildBgIsland(MB, -152, 16, -120, 30, 701, 8, ['pine', 'oak'], true);
  buildBgIsland(MB, 138, 24, -96, 26, 702, 6, ['pine', 'cypress'], false);
  buildBgIsland(MB, 118, -4, 168, 28, 703, 7, ['oak', 'pine'], true);
  buildBgIsland(MB, -168, 6, 96, 24, 704, 5, ['cypress', 'oak'], false);
  buildBgIsland(MB, 12, 38, -196, 32, 705, 7, ['pine', 'blossom'], true);
  buildBgIsland(MB, -108, -12, 184, 22, 706, 5, ['pine'], false);
  buildBgIsland(MB, 190, 10, 30, 25, 707, 6, ['oak', 'pine'], false);
  buildBgIsland(MB, -208, 20, -30, 27, 708, 6, ['pine', 'cypress'], true);

  // ======================= UPLOAD STATIC WORLD =======================
  World.staticMesh = uploadMesh(MB);
  World.vertexCount = MB.n;
  buildWaterMeshes();

  // ======================= CLOUDS =======================
  World.clouds = buildClouds(cryptInfo);

  // ======================= TREASURES =======================
  World.relicMesh = buildRelicMesh();
  World.treasures = [
    { id: 'tower', pos: towerInfo.treasure.slice(), collected: false, phase: 0.4 },
    { id: 'temple', pos: templeInfo.treasure.slice(), collected: false, phase: 2.1 },
    { id: 'cave', pos: caveInfo.treasure.slice(), collected: false, phase: 4.0 }
  ];

  // ======================= CREATURES =======================
  World.creatureMeshes = {};
  initCreatureMeshes();
  initBirds();
  initButterflies(mainIsl, templeIsl, caveIsl);
  initSheep(mainIsl, templeIsl);
  initGhosts(cryptInfo, cryptIsl);

  // ======================= LIGHTS & INFO =======================
  World.info = {
    mainIsl, towerIsl, templeIsl, caveIsl, cryptIsl,
    tower: towerInfo, temple: templeInfo, cave: caveInfo, crypt: cryptInfo, pond: mainPond,
    spawn: { x: 2.2, y: mainIsl.topFn(2.2, 15.2), z: 15.2, yaw: -0.47 },
    lights: { cave: caveInfo.light, temple: templeInfo.light, crypt: cryptInfo.light }
  };
  World.ambientEmitters = { smoke: World.smokeEmitters, flames: World.flames };
  // water zones for splash audio/fx
  World.waterZones = [
    { x: mainIsl.x - 16, z: mainIsl.z + 13, r: 4.2, y: mainIsl.y - 0.2 },
    { x: 0, z: 0, r: 0, y: 0 }
  ];
  for (let d = 3.8; d <= 12.2; d += 1.0) {
    World.waterZones.push({ x: (mainIsl.x - 16) - 0.6 * d, z: (mainIsl.z + 13) + 0.8 * d, r: 1.45, y: mainIsl.y - 0.22 });
  }
  World.waterZones.push({ x: caveInfo.pool.x, z: caveInfo.pool.z, r: 3.25, y: caveInfo.poolY, pool: true });
  return World.info;
}

// ---------------------------------------------------------------------------
// Haunted crypt isle + golden bridge
// ---------------------------------------------------------------------------
function addGravestone(mb, x, y, z, rot, rng, colOverride) {
  const col = colOverride || [0.74, 0.74, 0.86];
  const w = 0.6 + rng() * 0.24, h = 0.72 + rng() * 0.5, t = 0.18;
  mb.push(m4mul(m4translate(x, y - 0.05, z), m4mul(m4rotY(rot), m4rotZ((rng() - 0.5) * 0.2))));
  if (rng() < 0.28) {
    mb.box(0, h * 0.46, 0, 0.2, h * 0.95, t, TILE.CRYPT, col, { uvScale: 1.2 });
    mb.box(0, h * 0.7, 0, w, 0.19, t * 1.06, TILE.CRYPT, col, { uvScale: 1.2 });
  } else {
    mb.box(0, h * 0.42, 0, w, h * 0.84, t, TILE.CRYPT, col, { uvScale: 1.2 });
    mb.push(m4mul(m4translate(t / 2, h * 0.84, 0), m4rotZ(PI / 2)));
    mb.cyl(0, 0, 0, w / 2, w / 2, t, 10, TILE.CRYPT, col, { uvScale: 1.2, caps: true });
    mb.pop();
  }
  mb.box(0, 0.06, 0, w * 1.28, 0.16, t * 2.1, TILE.CRYPT, tint(col, 0.78), { uvScale: 1.4 });
  mb.pop();
  addSolidCircle(x, z, 0.34, y - 0.2, y + h, 'grave');
}

function addIronFence(mb, isl, x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  const n = Math.max(1, Math.round(len / 1.9));
  const iron = [0.4, 0.42, 0.52];
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + dx * t, z = z0 + dz * t, y = isl.topFn(x, z);
    mb.box(x, y + 0.72, z, 0.1, 1.44, 0.1, TILE.DARKROCK, iron, { uvScale: 1.0 });
    mb.cone(x, y + 1.44, z, 0.11, 0.3, 5, TILE.GOLD, [0.75, 0.7, 0.5], { uvScale: 0.8 });
    if (prev) {
      beam3(mb, [prev[0], prev[1] + 1.1, prev[2]], [x, y + 1.1, z], 0.06, 0.07, TILE.DARKROCK, iron, { uvScale: 1.0, caps: false });
      beam3(mb, [prev[0], prev[1] + 0.45, prev[2]], [x, y + 0.45, z], 0.06, 0.07, TILE.DARKROCK, tint(iron, 0.9), { uvScale: 1.0, caps: false });
    }
    prev = [x, y, z];
  }
  addFenceSolidLine(isl, x0, z0, x1, z1, 1.6);
}

function addCandle(mb, x, y, z, h, col) {
  mb.cyl(x, y, z, 0.09, 0.075, h, 7, TILE.PLASTER, [0.94, 0.9, 0.78], { uvScale: 0.7, caps: true });
  mb.sphere(x, y + h + 0.02, z, 0.04, 0.07, 0.04, 5, 3, TILE.GOLD, col || [1.2, 0.7, 0.25], { emit: 1.6, uvScale: 0.6 });
  World.flames.push({ x, y: y + h + 0.05, z, s: 0.42, col: col || [1.0, 0.56, 0.2] });
}

function buildCrypt(mb, isl) {
  const cx = isl.x, cz = isl.z, baseY = isl.topFn(cx, cz);
  const rot = PI;
  const lx2 = (lx, lz) => l2w(lx, lz, cx, cz, rot);
  const floorRel = 0.9, floorY = baseY + floorRel;
  mb.push(m4mul(m4translate(cx, baseY, cz), m4rotY(rot)));
  const cryptCol = [0.92, 0.9, 1.0];
  const darkCol = [0.72, 0.72, 0.85];
  // foundation / floor
  mb.box(0, 0.1, 0, 10.8, 1.6, 12.8, TILE.CRYPT, [0.86, 0.85, 0.95], { uvScale: 2.4, topCol: [0.78, 0.78, 0.9] });
  // steps (front +z)
  mb.box(0, 0.3 - 0.68, 6.92, 5.2, 1.36, 1.06, TILE.CRYPT, darkCol, { uvScale: 2.0, topCol: tint(darkCol, 1.06) });
  mb.box(0, 0.6 - 0.45, 6.66, 4.4, 0.9, 0.56, TILE.CRYPT, darkCol, { uvScale: 2.0, topCol: tint(darkCol, 1.1) });
  addPlatformBox(cx, cz, 5.42, 6.42, rot, floorY, 'stone');
  {
    const w1 = lx2(0, 6.9); addPlatformBox(w1[0], w1[1], 2.6, 0.5, rot, baseY + 0.3, 'stone');
    const w2 = lx2(0, 6.66); addPlatformBox(w2[0], w2[1], 2.2, 0.27, rot, baseY + 0.6, 'stone');
  }
  // main walls
  const wallH = 5.6, wy = floorRel + wallH / 2;
  // back
  mb.box(0, wy, -5.875, 10.0, wallH, 0.65, TILE.CRYPT, cryptCol, { uvScale: 2.3 });
  // sides
  for (const sx of [-1, 1]) mb.box(sx * 4.675, wy, 0, 0.65, wallH, 12.4, TILE.CRYPT, tint(cryptCol, 0.92), { uvScale: 2.3 });
  // front wings + lintel
  for (const sx of [-1, 1]) mb.box(sx * 3.2, wy, 5.875, 3.6, wallH, 0.65, TILE.CRYPT, cryptCol, { uvScale: 2.3 });
  mb.box(0, floorRel + 4.8 + 0.85, 5.875, 2.8, 1.7, 0.65, TILE.CRYPT, tint(cryptCol, 0.96), { uvScale: 2.3 });
  // interior floor tint overlay and flat ceiling closing the attic
  mb.box(0, floorRel + 0.02, 0, 8.7, 0.06, 11.1, TILE.CRYPT, [0.7, 0.7, 0.84], { uvScale: 2.2, shade: false });
  mb.box(0, floorRel + wallH - 0.2, 0, 9.4, 0.4, 11.6, TILE.CRYPT, [0.62, 0.6, 0.76], { uvScale: 2.2, shade: false });
  // interior gold trim & tattered banners
  mb.box(0, floorRel + wallH - 0.55, -5.5, 8.7, 0.14, 0.1, TILE.GOLD, [0.88, 0.76, 0.42], { emit: 0.28, uvScale: 1.2 });
  for (const sx of [-1, 1]) {
    mb.box(sx * 4.3, floorRel + wallH - 0.55, 0, 0.1, 0.14, 11.0, TILE.GOLD, [0.88, 0.76, 0.42], { emit: 0.28, uvScale: 1.2 });
    mb.push(m4mul(m4translate(sx * 4.28, floorRel + 3.7, 0.6), m4rotY(-sx * PI / 2)));
    mb.box(0, 0, 0, 1.5, 2.3, 0.06, TILE.PLASTER, [0.62, 0.2, 0.26], { uvScale: 1.4 });
    mb.box(0, 1.12, 0.04, 1.62, 0.11, 0.09, TILE.GOLD, [0.95, 0.8, 0.45], { emit: 0.3, uvScale: 1.0 });
    mb.box(0, -1.12, 0.04, 1.62, 0.11, 0.09, TILE.GOLD, [0.95, 0.8, 0.45], { emit: 0.3, uvScale: 1.0 });
    mb.sphere(0, 0.25, 0.07, 0.36, 0.36, 0.08, 10, 6, TILE.GOLD, [0.92, 0.8, 0.45], { emit: 0.35, uvScale: 1.0 });
    mb.sphere(0, 0.25, 0.1, 0.2, 0.2, 0.06, 8, 5, TILE.PLASTER, [0.5, 1.05, 0.62], { emit: 0.9, uvScale: 0.8 });
    mb.pop();
  }
  // door frame + pointed arch voussoirs
  for (const sx of [-1, 1]) {
    // columns flanking door
    mb.box(sx * 1.95, floorRel + 1.9, 6.48, 0.8, 0.3, 0.8, TILE.CRYPT, tint(cryptCol, 0.88), { uvScale: 1.6 });
    mb.lathe(sx * 1.95, floorRel + 2.05, 6.48, [[0.34, 0], [0.31, 1.6], [0.34, 3.2], [0.42, 3.36]], 10, TILE.CRYPT, tint(cryptCol, 0.95), { uvScale: 1.5 });
    mb.box(sx * 1.95, floorRel + 5.55, 6.48, 0.95, 0.32, 0.95, TILE.CRYPT, tint(cryptCol, 0.86), { uvScale: 1.6 });
    addSolidCircle(...lx2(sx * 1.95, 6.48), 0.48, baseY - 0.3, baseY + 6.2, 'cryptPillar');
  }
  for (let i = 0; i < 7; i++) {
    const a = PI * (i + 0.5) / 7;
    const px = Math.cos(a) * 1.55, py = floorRel + 4.95 + Math.sin(a) * 1.35;
    mb.push(m4mul(m4translate(px, py, 6.26), m4rotZ(a - PI / 2)));
    mb.box(0, 0, 0, 0.62, 0.42, 0.35, TILE.CRYPT, tint(cryptCol, 0.9 + i * 0.012), { uvScale: 1.6 });
    mb.pop();
  }
  mb.box(0, floorRel + 6.42, 6.26, 0.7, 0.4, 0.42, TILE.CRYPT, tint(cryptCol, 1.02), { uvScale: 1.6 });
  // buttresses
  for (const sx of [-1, 1]) for (const bz of [-3.6, 0.2, 3.6]) {
    mb.box(sx * 5.35, 2.3, bz, 0.95, 4.9, 0.95, TILE.CRYPT, tint(cryptCol, 0.84), { uvScale: 2.0 });
    mb.box(sx * 5.35, 4.95, bz, 0.8, 0.6, 0.8, TILE.CRYPT, tint(cryptCol, 0.8), { uvScale: 2.0 });
    mb.cone(sx * 5.35, 5.25, bz, 0.55, 1.0, 4, TILE.SLATE, [0.64, 0.62, 0.8], { uvScale: 1.6 });
  }
  // side windows (glowing green)
  for (const sx of [-1, 1]) for (const wz of [-2.6, 0.6, 3.2]) {
    const r = Math.atan2(sx, 0) * 1; // face outward along x
    mb.push(m4mul(m4translate(sx * 5.06, floorRel + 2.95, wz), m4rotY(sx * PI / 2)));
    mb.box(0, 0, 0, 0.5, 1.85, 0.14, TILE.CRYPT, [0.6, 0.6, 0.72], { uvScale: 1.2 });
    mb.box(0, 0, 0.05, 0.32, 1.55, 0.1, TILE.PLASTER, [0.42, 1.08, 0.6], { emit: 1.0, uvScale: 0.8 });
    mb.box(0, 0.9, 0.06, 0.62, 0.2, 0.2, TILE.CRYPT, [0.66, 0.64, 0.78], { uvScale: 1.2 });
    mb.pop();
  }
  // roof
  mb.gable(0, floorRel + wallH, 0, 10.0, 12.4, 3.5, 0.55, TILE.SLATE, [0.68, 0.66, 0.84], { thick: 0.32, gableCol: tint(cryptCol, 0.86), gableTile: TILE.CRYPT, uvScale: 2.2 });
  // rose window on front gable
  mb.push(m4mul(m4translate(0, floorRel + wallH + 1.15, 6.24), m4rotX(PI / 2)));
  mb.cyl(0, 0, 0, 0.92, 0.92, 0.16, 16, TILE.CRYPT, [0.7, 0.68, 0.84], { caps: true, uvScale: 1.2 });
  mb.cyl(0, 0.16, 0, 0.62, 0.62, 0.08, 16, TILE.PLASTER, [0.42, 1.08, 0.6], { caps: true, emit: 1.05, uvScale: 0.8 });
  mb.pop();
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 4 + PI / 4;
    mb.push(m4mul(m4translate(0, floorRel + wallH + 1.15, 6.44), m4rotZ(a)));
    mb.box(0, 0, 0, 1.92, 0.11, 0.1, TILE.CRYPT, [0.64, 0.62, 0.78], { shade: false, uvScale: 1.2 });
    mb.pop();
  }
  // steeple above front
  mb.box(0, floorRel + wallH + 1.1, 4.5, 1.5, 3.6, 1.5, TILE.CRYPT, tint(cryptCol, 0.9), { uvScale: 1.8 });
  mb.push(m4mul(m4translate(0, floorRel + wallH + 2.9, 4.5), m4rotY(PI / 4)));
  mb.cone(0, 0, 0, 1.25, 3.0, 4, TILE.SLATE, [0.62, 0.6, 0.8], { uvScale: 1.8 });
  mb.pop();
  mb.sphere(0, floorRel + wallH + 5.95, 4.5, 0.16, 0.24, 0.16, 7, 4, TILE.GOLD, [0.9, 0.85, 0.5], { emit: 0.3 });
  mb.box(0, floorRel + wallH + 3.4, 4.5, 0.14, 1.0, 0.14, TILE.GOLD, [0.9, 0.82, 0.45], { emit: 0.15, uvScale: 1.0 });
  mb.box(0, floorRel + wallH + 3.65, 4.5, 0.62, 0.14, 0.14, TILE.GOLD, [0.9, 0.82, 0.45], { emit: 0.15, uvScale: 1.0 });
  // ---- interior ----
  // sarcophagus on left
  {
    const sx = -2.05, sz = -0.9, sr = 0.1;
    mb.box(sx, floorRel + 0.13, sz, 1.9, 0.26, 3.3, TILE.CRYPT, [0.78, 0.76, 0.9], { rotY: sr, uvScale: 1.6 });
    mb.box(sx, floorRel + 0.26 + 0.42, sz, 1.35, 0.85, 2.8, TILE.CRYPT, [0.86, 0.84, 0.98], { rotY: sr, uvScale: 1.4 });
    mb.box(sx, floorRel + 1.2, sz, 1.46, 0.2, 2.95, TILE.CRYPT, [0.94, 0.92, 1.04], { rotY: sr, uvScale: 1.4 });
    // effigy
    mb.box(sx, floorRel + 1.38, sz, 0.48, 0.2, 1.9, TILE.CRYPT, [0.82, 0.8, 0.94], { rotY: sr, uvScale: 1.2 });
    mb.sphere(sx, floorRel + 1.45, sz - 1.0, 0.24, 0.2, 0.27, 8, 5, TILE.CRYPT, [0.84, 0.82, 0.96], { uvScale: 1.0 });
    mb.box(sx, floorRel + 1.47, sz - 0.55, 0.72, 0.14, 0.16, TILE.CRYPT, [0.8, 0.78, 0.92], { rotY: sr, uvScale: 1.0 });
    const w = lx2(sx, sz);
    addSolidBox(w[0], w[1], 0.75, 1.5, rot + sr, baseY, floorRel + 1.3, 'sarcophagus');
  }
  // orb pedestal (back center)
  {
    const ox = 0.25, oz = -4.25;
    mb.box(ox, floorRel + 0.15, oz, 1.8, 0.3, 1.8, TILE.CRYPT, [0.8, 0.78, 0.94], { uvScale: 1.6 });
    mb.box(ox, floorRel + 0.3 + 0.42, oz, 1.1, 0.84, 1.1, TILE.CRYPT, [0.88, 0.86, 1.0], { uvScale: 1.4 });
    mb.box(ox, floorRel + 1.18, oz, 1.3, 0.14, 1.3, TILE.CRYPT, [0.78, 0.76, 0.92], { uvScale: 1.4 });
    mb.lathe(ox, floorRel + 1.25, oz, [[0.34, 0], [0.28, 0.14], [0.42, 0.3], [0.5, 0.42], [0.38, 0.36], [0.2, 0.28]], 10, TILE.CRYPT, [0.7, 0.68, 0.86], { uvScale: 1.0 });
    addSolidBox(...(function () { const w = lx2(ox, oz); return [w[0], w[1]]; })(), 0.66, 0.66, rot, baseY, floorRel + 1.6, 'orbPedestal');
    // glowing orb
    mb.sphere(ox, floorRel + 1.74, oz, 0.37, 0.39, 0.37, 12, 8, TILE.PLASTER, [0.42, 1.1, 0.62], { emit: 1.65, uvScale: 0.9 });
    mb.sphere(ox, floorRel + 1.74, oz, 0.22, 0.23, 0.22, 8, 6, TILE.PLASTER, [0.86, 1.2, 0.94], { emit: 2.0, uvScale: 0.7 });
  }
  // ---- wall colliders ----
  const addCS = (lx, lz, hx, hz) => { const w = lx2(lx, lz); addSolidBox(w[0], w[1], hx, hz, rot, baseY - 0.5, baseY + 7.5, 'crypt'); };
  addCS(0, -5.875, 5.0, 0.34);
  addCS(-4.675, 0, 0.34, 6.2); addCS(4.675, 0, 0.34, 6.2);
  addCS(-3.2, 5.875, 1.8, 0.34); addCS(3.2, 5.875, 1.8, 0.34);
  mb.pop();
  // candles inside (built in world space)
  const insideCandles = [[-3.7, 2.2, 0.5], [3.7, 2.2, 0.62], [-3.7, -3.6, 0.4], [3.7, -3.6, 0.55], [-1.0, -5.0, 0.5], [1.25, -5.0, 0.65], [-3.9, 4.9, 0.45], [3.9, 4.9, 0.6]];
  for (const c of insideCandles) {
    const w = lx2(c[0], c[1]);
    addCandle(mb, w[0], floorY, w[1], c[2], [0.6, 1.15, 0.7]);
  }
  // exterior candles by the door
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const w = lx2(sx * (1.88 + k * 0.34), 7.5 + k * 0.25);
      const gy = isl.topFn(w[0], w[1]);
      addCandle(mb, w[0], gy, w[1], 0.4 + k * 0.18);
    }
  }
  // interior pot / urn
  {
    const w = lx2(3.3, 4.2);
    mb.lathe(w[0], floorY, w[1], [[0.2, 0], [0.36, 0.25], [0.4, 0.55], [0.28, 0.78], [0.34, 0.86], [0.24, 0.86]], 10, TILE.CRYPT, [0.78, 0.76, 0.9], { uvScale: 1.0 });
  }
  // exterior braziers with green flame
  for (const sx of [-1, 1]) {
    const w = lx2(sx * 3.8, 8.2);
    buildBrazier(mb, w[0], isl.topFn(w[0], w[1]), w[1], [0.5, 1.15, 0.65]);
  }
  // fences along path from bridge to crypt
  for (const sx of [-1, 1]) {
    // gate posts
    for (const gz of [71.6]) {
      const gx = sx * 2.9, gy = isl.topFn(gx, gz);
      mb.box(gx, gy + 1.05, gz, 0.45, 2.1, 0.45, TILE.CRYPT, [0.74, 0.72, 0.9], { uvScale: 1.4 });
      mb.box(gx, gy + 2.2, gz, 0.62, 0.25, 0.62, TILE.CRYPT, [0.8, 0.78, 0.96], { uvScale: 1.4 });
      mb.sphere(gx, gy + 2.5, gz, 0.2, 0.24, 0.2, 8, 5, TILE.PLASTER, [0.32, 1.0, 0.52], { emit: 0.8, uvScale: 0.8 });
      World.flames.push({ x: gx, y: gy + 2.62, z: gz, s: 0.55, col: [0.38, 1.0, 0.55] });
      addSolidCircle(gx, gz, 0.42, gy - 0.2, gy + 2.4, 'gatepost');
    }
    addIronFence(mb, isl, sx * 2.9, 72.2, sx * 2.9, 78.4);
  }
  // gravestones
  const rng = makeRng(isl.seed + 808);
  const graveSpots = [[4.6, 72.6], [6.2, 74.4], [4.4, 76.4], [7.6, 77.2], [5.4, 79.6], [8.3, 80.4], [4.9, 82.8], [-4.5, 72.8], [-6.4, 74.2], [-4.7, 76.9], [-7.8, 77.8], [-5.6, 80.1], [-8.6, 81.2], [-5.1, 83.4], [10.2, 84.6], [-10.4, 85.2], [3.9, 86.6], [-4.1, 87.0]];
  for (const g of graveSpots) {
    const x = g[0], z = g[1];
    if (Math.hypot(x, z - isl.z) > isl.r - 1.5) continue;
    if (Math.abs(x) < 6.3 && z > 77.6 && z < 94.4) continue;
    addGravestone(mb, x, isl.topFn(x, z), z, (rng() - 0.5) * 0.5 + (x > 0 ? -0.25 : 0.25), rng);
  }
  // dead trees
  const treeSpots = [[11.2, 91.5], [-11.4, 90.2], [8.6, 99.2], [-8.2, 99.6], [13.2, 82.0]];
  for (const t of treeSpots) addTree(mb, t[0], isl.topFn(t[0], t[1]), t[1], rng, 'dead', { scale: 1.0 + rng() * 0.35, barkCol: [0.62, 0.56, 0.58] });
  // dark mausoleum-ish standing stones
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.4, rr = 15.2;
    const x = Math.cos(a) * rr, z = isl.z + Math.sin(a) * rr;
    if (Math.hypot(x, z - isl.z) > isl.r - 1.2) continue;
    const gy = isl.topFn(x, z);
    mb.rock(x, gy + 0.75, z, 0.62, 0.98, 0.52, i * 4.2, TILE.CRYPT, [0.78, 0.76, 0.94], { jitter: 0.18 });
  }
  addKeepOut(isl, cx, cz, 10.5);
  addKeepOut(isl, 0, 76, 4.2);
  const ow = lx2(0.25, -4.25);
  const orbY = floorY + 1.72;
  const orb = { x: ow[0], y: orbY, z: ow[1] };
  const light = { x: orb.x, y: floorY + 2.1, z: orb.z, r: 13.5, col: [0.34, 1.0, 0.58] };
  // ghost anchor points on island & inside
  const ghostAnchors = [
    { x: 6.5, y: isl.topFn(6.5, 79) + 1.8, z: 79, r: 4.0, s: 0.5 },
    { x: -7.5, y: isl.topFn(-7.5, 84) + 2.2, z: 84, r: 5.0, s: 0.38 },
    { x: 2.5, y: floorY + 2.0, z: 91, r: 2.8, s: 0.45 },
    { x: -3.0, y: isl.topFn(-3, 94) + 2.4, z: 94, r: 4.5, s: 0.42 },
    { x: 10.5, y: isl.topFn(10.5, 96) + 2.0, z: 96, r: 3.6, s: 0.34 }
  ];
  return { baseY, floorY, orb, light, ghostAnchors, cz: 90, rot, rng: null };
}

function buildBridge(mainIsl, cryptIsl) {
  const z0 = 28.4, z1 = 67.6;
  const y0 = mainIsl.topFn(0, z0) + 0.03, y1 = cryptIsl.topFn(0, z1) + 0.03;
  const arch = 0.6;
  const yAt = (t) => lerp(y0, y1, t) + arch * Math.sin(PI * t);
  const dyAt = (t) => (y1 - y0) + arch * PI * Math.cos(PI * t);
  const mb = new MeshBuilder();
  const N = 26, L = z1 - z0, segL = L / N;
  for (let i = 0; i < N; i++) {
    const t0 = i / N, t1 = (i + 1) / N, tc = (t0 + t1) / 2;
    const zc = z0 + L * tc, yc = yAt(tc);
    const ang = Math.atan(dyAt(tc) / L);
    mb.push(m4mul(m4translate(0, yc, zc), m4rotX(-ang)));
    mb.box(0, -0.2, 0, 4.5, 0.4, segL + 0.08, TILE.MARBLE, [0.95, 0.8, 0.52], { uvScale: 2.2, emit: 0.02, topCol: [0.98, 0.84, 0.55] });
    for (const sx of [-1.9, 1.9]) mb.box(sx, 0.01, 0, 0.36, 0.1, segL * 0.95, TILE.GOLD, [1.08, 0.9, 0.52], { emit: 0.38, uvScale: 1.4, shade: false });
    if (i % 2 === 0) mb.box(0, 0.006, 0, 0.55, 0.07, segL * 0.6, TILE.GOLD, [1.12, 0.93, 0.55], { emit: 0.6, uvScale: 1.0, shade: false });
    for (const sx of [-2.2, 2.2]) mb.box(sx, -0.02, 0, 0.22, 0.42, segL + 0.05, TILE.STONE, [0.96, 0.9, 0.8], { uvScale: 1.8 });
    mb.pop();
    const railY0 = Math.min(yAt(t0), yAt(t1)) - 0.25, railY1 = Math.max(yAt(t0), yAt(t1)) + 1.25;
    for (const sx of [-2.2, 2.2]) {
      const solid = addSolidBox(sx, zc, 0.07, segL * 0.58, 0, railY0, railY1, 'rail');
      solid.enabled = () => Game.bridgeReady;
    }
  }
  // railing posts + rails following curve
  for (let i = 0; i <= N; i += 2) {
    const t = i / N, z = z0 + L * t, y = yAt(t);
    if (i === 0 || i === N) continue;
    for (const sx of [-2.2, 2.2]) {
      mb.box(sx, y + 0.52, z, 0.24, 1.0, 0.24, TILE.STONE, [0.96, 0.92, 0.84], { uvScale: 1.4, rotY: 0 });
      mb.sphere(sx, y + 1.12, z, 0.17, 0.22, 0.17, 7, 5, TILE.GOLD, [1.08, 0.9, 0.52], { emit: 0.8, uvScale: 1.0 });
    }
  }
  for (const sx of [-2.2, 2.2]) {
    const M = 26;
    for (let i = 0; i < M; i++) {
      const ta = i / M, tb = (i + 1) / M;
      beam3(mb, [sx, yAt(ta) + 0.28, z0 + L * ta], [sx, yAt(tb) + 0.28, z0 + L * tb], 0.2, 0.24, TILE.STONE, [0.94, 0.9, 0.82], { uvScale: 1.6, caps: false });
      if (i % 2 === 0) beam3(mb, [sx, yAt(ta) + 0.98, z0 + L * ta], [sx, yAt(tb) + 0.98, z0 + L * tb], 0.11, 0.12, TILE.GOLD, [1.02, 0.86, 0.52], { emit: 0.32, uvScale: 1.4, caps: false });
    }
  }
  // decorative underside keel crystals hanging
  for (let i = 2; i < N; i += 4) {
    const t = i / N, z = z0 + L * t, y = yAt(t) - 0.42;
    mb.push(m4mul(m4translate(0, y, z), m4rotX(PI)));
    mb.cone(0, 0, 0, 0.42, 1.25, 5, TILE.GOLD, [1.05, 0.9, 0.6], { emit: 0.5, uvScale: 1.2 });
    mb.pop();
  }
  const mesh = uploadMesh(mb);
  const strip = addStrip(0, z0 - 0.1, y0, 0, z1 + 0.1, y1, 2.25, 'bridge', () => Game.bridgeReady, arch);
  return { mesh, z0, z1, y0, y1, arch, strip, yAt };
}

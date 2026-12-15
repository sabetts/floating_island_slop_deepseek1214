// ---------------------------------------------------------------------------
// Medieval village structures
// ---------------------------------------------------------------------------
World.smokeEmitters = [];
const WOOD_DARK = [0.62, 0.55, 0.5];
const WOOD_MID = [0.92, 0.84, 0.74];

function localTerrainY(isl, cx, cz, rot, lx, lz) {
  const w = l2w(lx, lz, cx, cz, rot || 0);
  return isl.topFn(w[0], w[1]);
}
function addDiagXY(mb, x0, y0, x1, y1, z, th, tile, col) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, len = Math.hypot(x1 - x0, y1 - y0);
  const ang = Math.atan2(y1 - y0, x1 - x0);
  mb.push(m4mul(m4translate(mx, my, z), m4rotZ(ang)));
  mb.box(0, 0, 0, len, th, th * 1.1, tile, col, { uvScale: 1.2, shade: false });
  mb.pop();
}
function addDiagZY(mb, x, y0, z0, y1, z1, th, tile, col) {
  const mz = (z0 + z1) / 2, my = (y0 + y1) / 2, len = Math.hypot(z1 - z0, y1 - y0);
  const ang = Math.atan2(y1 - y0, -(z1 - z0));
  mb.push(m4mul(m4mul(m4translate(x, my, mz), m4rotY(PI / 2)), m4rotZ(ang)));
  mb.box(0, 0, 0, len, th, th * 1.1, tile, col, { uvScale: 1.2, shade: false });
  mb.pop();
}

function buildHouse(mb, isl, cx, cz, w, d, rot, o) {
  o = o || {};
  const baseY = isl.topFn(cx, cz);
  const wallH = o.wallH || 2.55;
  const rise = o.rise || (1.7 + w * 0.06);
  const wallCol = o.wallCol || [0.97, 0.93, 0.85];
  const roofTile = o.roofTile !== undefined ? o.roofTile : TILE.THATCH;
  const roofCol = o.roofCol || [1.0, 0.96, 0.88];
  const trim = o.trim || WOOD_DARK;
  const beam = (x, y, z, sx, sy, sz, tile, col) => mb.box(x, y, z, sx, sy, sz, tile || TILE.WOOD, col || trim, { uvScale: 1.3, shade: true });
  mb.push(m4mul(m4translate(cx, baseY, cz), m4rotY(rot)));
  // foundation
  mb.box(0, -0.05, 0, w + 0.36, 1.4, d + 0.36, TILE.STONE, [0.9, 0.86, 0.8], { uvScale: 2.1 });
  // walls
  const wy0 = 0.62, wy1 = wy0 + wallH;
  mb.box(0, (wy0 + wy1) / 2, 0, w, wallH, d, TILE.PLASTER, wallCol, { uvScale: 2.2 });
  // timber frame: corner posts
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    beam(sx * w / 2, (wy0 + wy1) / 2, sz * d / 2, 0.24, wallH + 0.08, 0.24);
  }
  // top and sill beams
  for (const sz of [-1, 1]) {
    beam(0, wy1 - 0.08, sz * (d / 2 + 0.015), w + 0.22, 0.22, 0.18);
    beam(0, wy0 + 0.08, sz * (d / 2 + 0.015), w + 0.22, 0.2, 0.18);
    // diagonal braces
    addDiagXY(mb, -w / 2 + 0.2, wy0 + 0.25, -w / 2 + 1.05, wy1 - 0.25, sz * (d / 2 + 0.05), 0.15, TILE.WOOD, trim);
    addDiagXY(mb, w / 2 - 0.2, wy0 + 0.25, w / 2 - 1.05, wy1 - 0.25, sz * (d / 2 + 0.05), 0.15, TILE.WOOD, trim);
  }
  for (const sx of [-1, 1]) {
    beam(sx * (w / 2 + 0.015), wy1 - 0.08, 0, 0.18, 0.22, d + 0.22);
    beam(sx * (w / 2 + 0.015), wy0 + 0.08, 0, 0.18, 0.2, d + 0.22);
    beam(sx * (w / 2 + 0.015), (wy0 + wy1) / 2, 0, 0.16, 0.18, d - 0.2);
    addDiagZY(mb, sx * (w / 2 + 0.05), wy0 + 0.25, -d / 2 + 0.2, wy1 - 0.25, -d / 2 + 0.95, 0.15, TILE.WOOD, trim);
    addDiagZY(mb, sx * (w / 2 + 0.05), wy0 + 0.25, d / 2 - 0.2, wy1 - 0.25, d / 2 - 0.95, 0.15, TILE.WOOD, trim);
  }
  // vertical studs front
  for (const bx of [-w * 0.16, w * 0.16]) beam(bx, (wy0 + wy1) / 2, d / 2 + 0.02, 0.16, wallH, 0.14);
  // door (front +z)
  const dz = d / 2 + 0.07;
  const doorCol = o.doorCol || [0.7, 0.58, 0.5];
  mb.box(0, wy0 + 0.95, dz, 1.02, 1.9, 0.14, TILE.WOOD, doorCol, { uvScale: 1.1 });
  beam(-0.6, wy0 + 1.0, dz + 0.02, 0.18, 2.05, 0.2);
  beam(0.6, wy0 + 1.0, dz + 0.02, 0.18, 2.05, 0.2);
  beam(0, wy0 + 2.02, dz + 0.02, 1.4, 0.2, 0.22);
  mb.box(0.32, wy0 + 0.92, dz + 0.09, 0.1, 0.1, 0.06, TILE.GOLD, [0.9, 0.8, 0.55], { emit: 0.1 });
  // door step
  mb.box(0, 0.36, d / 2 + 0.55, 1.7, 0.4, 0.8, TILE.STONE, [0.86, 0.82, 0.76], { uvScale: 2.0 });
  // windows: glowing panes with cross bars
  const winAt = (lx, ly, lz, ry) => {
    mb.push(m4mul(m4translate(lx, ly, lz), m4rotY(ry || 0)));
    mb.box(0, 0, 0, 0.9, 0.9, 0.12, TILE.WOOD, trim, { uvScale: 1.1 });
    mb.box(0, 0, 0.05, 0.68, 0.68, 0.1, TILE.GOLD, o.winCol || [1.04, 0.8, 0.44], { emit: o.winEmit === undefined ? 0.55 : o.winEmit, uvScale: 1.0 });
    mb.box(0, -0.5, 0.09, 1.08, 0.1, 0.24, TILE.WOOD, trim, { uvScale: 1.1 });
    mb.box(0, 0.52, 0.07, 1.06, 0.12, 0.2, TILE.WOOD, trim, { uvScale: 1.1 });
    mb.box(0, 0, 0.11, 0.07, 0.7, 0.05, TILE.WOOD, trim, { shade: false, uvScale: 1 });
    mb.box(0, 0, 0.11, 0.7, 0.07, 0.05, TILE.WOOD, trim, { shade: false, uvScale: 1 });
    mb.box(0.5, 0, 0.09, 0.22, 0.86, 0.08, TILE.WOOD, tint(trim, 0.8), { uvScale: 1.2 });
    mb.box(-0.5, 0, 0.09, 0.22, 0.86, 0.08, TILE.WOOD, tint(trim, 0.8), { uvScale: 1.2 });
    mb.pop();
  };
  const wyWin = wy0 + 1.55;
  winAt(-w * 0.3, wyWin, d / 2 + 0.03, 0);
  winAt(w * 0.3, wyWin, d / 2 + 0.03, 0);
  winAt(w / 2 + 0.03, wyWin, 0, PI / 2);
  winAt(-w / 2 - 0.03, wyWin, 0, PI / 2);
  winAt(0, wyWin, -d / 2 - 0.03, PI);
  if (o.sideWindow !== false) { winAt(w / 2 + 0.03, wyWin, -d * 0.26, PI / 2); winAt(-w / 2 - 0.03, wyWin, d * 0.26, -PI / 2); }
  // roof
  mb.gable(0, wy1, 0, w, d, rise, 0.42, roofTile, roofCol, { thick: 0.24, gableCol: wallCol, gableTile: TILE.PLASTER, uvScale: 2.3 });
  // gable window
  mb.box(0, wy1 + rise * 0.38, d / 2 + 0.06, 0.5, 0.5, 0.1, TILE.GOLD, o.winCol || [1.02, 0.78, 0.42], { emit: 0.48, uvScale: 0.9 });
  mb.box(0, wy1 + rise * 0.38, d / 2 + 0.1, 0.62, 0.1, 0.08, TILE.WOOD, trim, { shade: false });
  // chimney
  const chX = w * 0.26, chZ = -d * 0.16;
  mb.box(chX, wy1 + rise * 0.55 + 0.55, chZ, 0.58, rise * 0.9 + 1.3, 0.58, TILE.STONE, [0.86, 0.82, 0.78], { uvScale: 1.6 });
  mb.box(chX, wy1 + rise + 0.55, chZ, 0.74, 0.22, 0.74, TILE.STONE, [0.78, 0.74, 0.7], { uvScale: 1.6 });
  mb.pop();
  // smoke emitter world pos
  const sw = l2w(chX, chZ, cx, cz, rot);
  World.smokeEmitters.push({ x: sw[0], y: baseY + wy1 + rise + 0.9, z: sw[1], t: Math.random() * 10 });
  // colliders
  addSolidBox(cx, cz, w / 2 + 0.35, d / 2 + 0.35, rot, baseY - 0.8, baseY + wy1 + rise, 'house');
  addKeepOut(isl, cx, cz, Math.hypot(w, d) / 2 + 1.9);
  return { x: cx, y: baseY, z: cz };
}

function buildWindmill(mb, isl, cx, cz, faceRot) {
  const baseY = isl.topFn(cx, cz);
  const W = WOOD_DARK;
  mb.push(m4mul(m4translate(cx, baseY, cz), m4rotY(faceRot)));
  // stone base + plaster tower
  mb.lathe(0, -0.5, 0, [[3.1, 0], [3.05, 0.7], [2.85, 1.2]], 14, TILE.STONE, [0.9, 0.86, 0.8], { uvScale: 2.3 });
  mb.lathe(0, 0.65, 0, [[2.82, 0], [2.55, 2.4], [2.15, 5.2], [1.9, 8.2]], 14, TILE.PLASTER, [0.96, 0.92, 0.82], { uvScale: 2.4 });
  // wooden bands
  for (const b of [[3.0, 0.95, 2.86], [5.6, 2.42, 2.28], [8.55, 1.94, 1.86]]) {
    mb.lathe(0, b[0] - 0.55, 0, [[b[2], 0], [b[1] + 0.02, 0], [b[1], 0.24], [b[2], 0.3]], 14, TILE.WOOD, tint(W, 0.95), { uvScale: 1.5, caps: false });
  }
  // door front +z
  const doorZ = 2.74;
  mb.box(0, 1.6, doorZ, 1.12, 2.1, 0.26, TILE.WOOD, [0.66, 0.56, 0.48], { uvScale: 1.1 });
  mb.box(-0.66, 1.65, doorZ + 0.05, 0.2, 2.3, 0.32, TILE.WOOD, W, { uvScale: 1.2 });
  mb.box(0.66, 1.65, doorZ + 0.05, 0.2, 2.3, 0.32, TILE.WOOD, W, { uvScale: 1.2 });
  mb.box(0, 2.78, doorZ + 0.05, 1.55, 0.24, 0.34, TILE.WOOD, W, { uvScale: 1.2 });
  mb.box(0, 0.5, doorZ + 0.35, 1.5, 0.36, 0.7, TILE.STONE, [0.84, 0.8, 0.74], { uvScale: 1.8 });
  // windows (angled around tower)
  const winAt = (ang, y, r) => {
    mb.push(m4mul(m4translate(Math.sin(ang) * r, y, Math.cos(ang) * r), m4rotY(ang)));
    mb.box(0, 0, 0, 0.62, 0.9, 0.12, TILE.WOOD, W, { uvScale: 1 });
    mb.box(0, 0, 0.05, 0.42, 0.68, 0.1, TILE.GOLD, [1.02, 0.8, 0.44], { emit: 0.55, uvScale: 0.9 });
    mb.box(0, 0, 0.11, 0.06, 0.7, 0.05, TILE.WOOD, W, { shade: false });
    mb.pop();
  };
  winAt(1.15, 4.5, 2.42); winAt(-1.15, 4.5, 2.42); winAt(1.2, 6.7, 2.12); winAt(-1.2, 6.7, 2.12); winAt(PI, 5.6, 2.35);
  // cap roof
  mb.lathe(0, 8.8, 0, [[2.45, 0], [2.38, 0.25], [1.95, 0.75], [1.1, 1.55], [0.04, 2.35]], 14, TILE.THATCH, [1.0, 0.94, 0.84], { uvScale: 2.0 });
  mb.sphere(0, 11.2, 0, 0.22, 0.22, 0.22, 8, 5, TILE.GOLD, [1.05, 0.9, 0.5], { emit: 0.25 });
  // hub axle protruding forward
  const hubY = 8.15, hubZ = 2.35;
  mb.push(m4mul(m4translate(0, hubY, hubZ), m4rotX(PI / 2)));
  mb.cyl(0, -0.3, 0, 0.26, 0.22, 1.15, 9, TILE.WOOD, tint(W, 0.9), { uvScale: 1.2, caps: true });
  mb.pop();
  mb.pop();
  // collider + keepout
  addSolidCircle(cx, cz, 3.15, baseY - 0.5, baseY + 9.5, 'windmill');
  addKeepOut(isl, cx, cz, 6.4);
  // blade hub in world
  const hw = l2w(0, hubZ + 0.65, cx, cz, faceRot);
  return { hub: [hw[0], baseY + hubY, hw[1]], rotY: faceRot };
}

function buildBladesMesh() {
  const mb = new MeshBuilder();
  const W = [0.72, 0.64, 0.55];
  const cloth = [0.98, 0.94, 0.84];
  for (let i = 0; i < 4; i++) {
    mb.push(m4rotZ(i * PI / 2));
    // main spar
    beam3(mb, [0.25, 0, 0], [5.6, 0, 0], 0.2, 0.2, TILE.WOOD, W);
    // lattice cross bars
    for (let k = 0; k < 5; k++) {
      const x = 1.7 + k * 0.82;
      beam3(mb, [x, -0.68, 0], [x, 0.68, 0], 0.1, 0.1, TILE.WOOD, tint(W, 0.9));
    }
    // sail cloth on outer portion
    mb.quad([1.9, -0.62, 0.1], [5.35, -0.62, 0.1], [5.35, 0.62, 0.1], [1.9, 0.62, 0.1], cloth, TILE.PLASTER, { uvScale: 1.8, doubleSided: true });
    // side rail
    beam3(mb, [1.6, 0.7, 0], [5.55, 0.7, 0], 0.1, 0.1, TILE.WOOD, tint(W, 0.88));
    beam3(mb, [1.6, -0.7, 0], [5.55, -0.7, 0], 0.1, 0.1, TILE.WOOD, tint(W, 0.88));
    // small tie strips
    for (const x of [2.1, 3.1, 4.1, 5.0]) beam3(mb, [x, -0.66, 0.12], [x, 0.66, 0.12], 0.06, 0.06, TILE.WOOD, tint(W, 0.8));
    mb.pop();
  }
  // hub plate
  mb.push(m4rotX(PI / 2));
  mb.cyl(0, -0.14, 0, 0.52, 0.52, 0.28, 10, TILE.WOOD, tint(W, 0.85), { uvScale: 1.4, caps: true });
  mb.pop();
  return uploadMesh(mb);
}

function buildWell(mb, isl, cx, cz) {
  const y = isl.topFn(cx, cz);
  mb.lathe(cx, y - 0.35, cz, [[1.18, 0], [1.14, 1.0], [0.86, 1.0], [0.84, 0.35]], 14, TILE.STONE, [0.9, 0.86, 0.8], { uvScale: 1.5 });
  mb.lathe(cx, y + 0.65, cz, [[0.85, 0], [0.85, 0.08], [0.2, 0.08]], 10, TILE.DARKROCK, [0.4, 0.5, 0.55], { uvScale: 1.2, caps: true });
  // posts + roof
  for (const sx of [-1, 1]) mb.box(cx + sx * 1.0, y + 1.75, cz, 0.16, 2.1, 0.16, TILE.WOOD, WOOD_DARK, { uvScale: 1.2 });
  mb.box(cx, y + 2.55, cz, 1.9, 0.14, 0.14, TILE.WOOD, WOOD_DARK, { uvScale: 1.2 });
  mb.cyl(cx, y + 2.15, cz, 0.09, 0.09, 0.28, 8, TILE.WOOD, WOOD_MID, { uvScale: 1.0 });
  mb.push(m4rotX(0)); // roof (ridge along x)
  mb.gable(cx, y + 2.68, cz, 2.2, 1.9, 0.75, 0.18, TILE.THATCH, [1.0, 0.94, 0.84], { rotY: PI / 2, thick: 0.16, gable: false, uvScale: 1.6 });
  mb.pop();
  addSolidCircle(cx, cz, 1.28, y - 0.3, y + 1.1, 'well');
  addKeepOut(isl, cx, cz, 2.2);
}

function buildFenceLine(mb, isl, x0, z0, x1, z1, yOff, opts) {
  opts = opts || {};
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  const n = Math.max(1, Math.round(len / 1.45));
  const col = opts.col || [0.72, 0.64, 0.56];
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + dx * t, z = z0 + dz * t;
    const y = isl.topFn(x, z) + (yOff || 0);
    mb.box(x, y + 0.5, z, 0.15, 1.05, 0.15, TILE.WOOD, tint(col, 0.9), { uvScale: 1.1 });
    mb.box(x, y + 1.06, z, 0.2, 0.08, 0.2, TILE.WOOD, tint(col, 0.8), { uvScale: 1.1 });
    if (prev) {
      beam3(mb, [prev[0], prev[1] + 0.78, prev[2]], [x, y + 0.78, z], 0.07, 0.11, TILE.WOOD, col, { uvScale: 1.1 });
      beam3(mb, [prev[0], prev[1] + 0.36, prev[2]], [x, y + 0.36, z], 0.07, 0.11, TILE.WOOD, tint(col, 0.92), { uvScale: 1.1 });
    }
    prev = [x, y, z];
  }
  addFenceSolidLine(isl, x0, z0, x1, z1, 1.15);
}
function buildFenceRect(mb, isl, cx, cz, hx, hz, rot, gateSide) {
  const pts = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
  for (let i = 0; i < 4; i++) {
    const a = pts[i], b = pts[(i + 1) % 4];
    const wa = l2w(a[0], a[1], cx, cz, rot), wb = l2w(b[0], b[1], cx, cz, rot);
    if (gateSide === i) {
      const mid = [wa[0] + (wb[0] - wa[0]) * 0.5, wa[1] + (wb[1] - wa[1]) * 0.5];
      const g0 = [wa[0] + (mid[0] - wa[0]) * 0.62, wa[1] + (mid[1] - wa[1]) * 0.62];
      const g1 = [wb[0] + (mid[0] - wb[0]) * 0.62, wb[1] + (mid[1] - wb[1]) * 0.62];
      buildFenceLine(mb, isl, wa[0], wa[1], g0[0], g0[1]);
      buildFenceLine(mb, isl, g1[0], g1[1], wb[0], wb[1]);
    } else buildFenceLine(mb, isl, wa[0], wa[1], wb[0], wb[1]);
  }
}

function buildCropField(mb, isl, cx, cz, w, d, rot, rng, o) {
  o = o || {};
  const type = o.type || 'wheat';
  const rowStep = type === 'wheat' ? 0.78 : 1.05;
  const nRows = Math.floor(d / rowStep);
  for (let r = 0; r < nRows; r++) {
    const lz = -d / 2 + (r + 0.5) * (d / nRows);
    const segsX = 5;
    for (let s = 0; s < segsX; s++) {
      const lx = -w / 2 + (s + 0.5) * (w / segsX);
      const wpos = l2w(lx, lz, cx, cz, rot);
      const gy = isl.topFn(wpos[0], wpos[1]);
      mb.box(wpos[0], gy + 0.05, wpos[1], w / segsX * 0.94, 0.16, 0.42, TILE.DIRT, [0.74, 0.62, 0.5], { rotY: rot, uvScale: 1.6, shade: true });
    }
    const nPlants = Math.floor(w / (type === 'wheat' ? 0.42 : 0.85));
    for (let i = 0; i < nPlants; i++) {
      const lx = -w / 2 + (i + 0.5) * (w / nPlants) + (rng() - 0.5) * 0.12;
      const wpos = l2w(lx, lz + (rng() - 0.5) * 0.14, cx, cz, rot);
      const gy = isl.topFn(wpos[0], wpos[1]) + 0.1;
      if (type === 'wheat') addGrassTuft(mb, wpos[0], gy, wpos[1], rng, 0.86, [1.08, 1.02, 0.62], TILE.THATCH, 0.11);
      else {
        const r = 0.2 + rng() * 0.1;
        mb.rock(wpos[0], gy + r * 0.5, wpos[1], r, r * 0.75, r, rng() * 50, TILE.LEAVES, [0.92, 1.12, 0.72], { jitter: 0.18, uvScale: 1.0 });
      }
    }
  }
  // fence around
  if (o.fence !== false) {
    const fhx = w / 2 + 0.7, fhz = d / 2 + 0.7;
    const gateSide = o.gateSide === undefined ? 3 : o.gateSide;
    buildFenceRect(mb, isl, cx, cz, fhx, fhz, rot, gateSide);
  }
  addKeepOut(isl, cx, cz, Math.hypot(w, d) / 2 + 1.6);
}

function buildHaystack(mb, x, y, z, r, rng) {
  const h = r * 1.5;
  mb.lathe(x, y - 0.15, z, [[r * 0.92, 0], [r, 0.25], [r * 0.86, h * 0.5], [r * 0.5, h * 0.82], [0.06, h]], 11, TILE.THATCH, [1.02, 0.95, 0.82], { uvScale: 1.3 });
  mb.lathe(x, y + h * 0.76, z, [[r * 0.34, 0], [r * 0.3, 0.12]], 9, TILE.GOLD, [0.95, 0.82, 0.5], { emit: 0.05 });
}
function buildScarecrow(mb, x, y, z, rot, rng) {
  mb.push(m4mul(m4translate(x, y, z), m4rotY(rot)));
  mb.box(0, 1.1, 0, 0.15, 2.3, 0.15, TILE.WOOD, WOOD_DARK, { uvScale: 1.2 });
  mb.box(0, 1.65, 0, 1.85, 0.13, 0.13, TILE.WOOD, WOOD_DARK, { uvScale: 1.2 });
  mb.box(0, 1.32, 0, 0.95, 0.72, 0.24, TILE.PLASTER, [0.95, 0.72, 0.58], { uvScale: 1.4 });
  mb.sphere(0, 2.08, 0, 0.3, 0.32, 0.3, 8, 5, TILE.THATCH, [1.08, 0.96, 0.72], { uvScale: 1.0 });
  mb.cone(0, 2.28, 0, 0.48, 0.5, 9, TILE.THATCH, [0.92, 0.8, 0.62], { uvScale: 1.0 });
  mb.lathe(0, 2.26, 0, [[0.5, 0], [0.52, 0.05], [0.3, 0.07]], 9, TILE.THATCH, [0.9, 0.78, 0.6], { uvScale: 1.0, caps: true });
  // straw hands
  mb.rock(0.95, 1.65, 0, 0.2, 0.16, 0.16, 3.1, TILE.THATCH, [1.05, 0.94, 0.72], { jitter: 0.3 });
  mb.rock(-0.95, 1.65, 0, 0.2, 0.16, 0.16, 4.1, TILE.THATCH, [1.05, 0.94, 0.72], { jitter: 0.3 });
  // dark eyes
  mb.box(0.1, 2.1, 0.27, 0.06, 0.09, 0.04, TILE.DARKROCK, [0.15, 0.15, 0.18], { shade: false });
  mb.box(-0.1, 2.1, 0.27, 0.06, 0.09, 0.04, TILE.DARKROCK, [0.15, 0.15, 0.18], { shade: false });
  mb.pop();
}

function buildCart(mb, x, y, z, rot) {
  mb.push(m4mul(m4translate(x, y, z), m4rotY(rot)));
  mb.box(0, 0.85, 0, 2.1, 0.16, 1.05, TILE.WOOD, WOOD_MID, { uvScale: 1.4 });
  mb.box(0, 1.08, 0.5, 2.1, 0.42, 0.1, TILE.WOOD, tint(WOOD_MID, 0.85), { uvScale: 1.4 });
  mb.box(0, 1.08, -0.5, 2.1, 0.42, 0.1, TILE.WOOD, tint(WOOD_MID, 0.85), { uvScale: 1.4 });
  mb.box(-1.02, 1.08, 0, 0.1, 0.42, 1.05, TILE.WOOD, tint(WOOD_MID, 0.85), { uvScale: 1.4 });
  mb.box(1.02, 1.08, 0, 0.1, 0.42, 1.05, TILE.WOOD, tint(WOOD_MID, 0.85), { uvScale: 1.4 });
  for (const sz of [-0.62, 0.62]) {
    mb.push(m4mul(m4translate(-0.3, 0.68, sz), m4rotZ(PI / 2)));
    mb.cyl(0, -0.06, 0, 0.66, 0.66, 0.12, 12, TILE.WOOD, tint(WOOD_DARK, 0.9), { uvScale: 1.2, caps: true });
    mb.pop();
  }
  beam3(mb, [1.0, 0.88, 0.32], [2.6, 0.35, 0.32], 0.1, 0.1, TILE.WOOD, WOOD_MID);
  beam3(mb, [1.0, 0.88, -0.32], [2.6, 0.35, -0.32], 0.1, 0.1, TILE.WOOD, WOOD_MID);
  // crates and sack in cart
  mb.box(-0.4, 1.18, 0, 0.6, 0.46, 0.6, TILE.WOOD, [0.95, 0.85, 0.7], { rotY: 0.2, uvScale: 1.2 });
  mb.rock(0.4, 1.25, 0.1, 0.34, 0.3, 0.3, 5.5, TILE.THATCH, [1.02, 0.94, 0.8], { jitter: 0.25 });
  mb.pop();
}

function addCobblePath(mb, isl, pts, rng, width) {
  width = width || 1.5;
  const col = [1.0, 0.97, 0.9];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const n = Math.max(1, Math.round(len / 0.72));
    const nx = -dz / len, nz = dx / len;
    for (let k = 0; k < n; k++) {
      const t = (k + rng() * 0.4) / n;
      const offs = [-width * 0.26, width * 0.24, (rng() - 0.5) * width * 0.3];
      for (const o of offs) {
        const x = a[0] + dx * t + nx * (o + (rng() - 0.5) * 0.25), z = a[1] + dz * t + nz * (o + (rng() - 0.5) * 0.25);
        if (Math.hypot(x - isl.x, z - isl.z) > isl.r * 0.96) continue;
        const y = isl.topFn(x, z);
        const r = 0.3 + rng() * 0.22;
        mb.lathe(x, y + 0.0, z, [[r * 0.96, 0.0], [r, 0.07]], 7, TILE.COBBLE, tint(col, 0.82 + rng() * 0.3), { uvScale: 1.3, caps: true, uOff: rng() * 3, vOff: rng() * 3 });
      }
    }
  }
}

function buildMainPond(mb, isl, rng) {
  // water surfaces
  const wy = isl.y - 0.2;
  addWaterDisc(isl.x - 16, wy, isl.z + 13, 4.35, { deep: [0.03, 0.19, 0.3], shallow: [0.1, 0.4, 0.45], glow: [0.04, 0.09, 0.07], alpha: 0.9, sparkle: 0.9 });
  const FX0 = isl.x - 16, FZ0 = isl.z + 13;
  const dirX = -0.6, dirZ = 0.8;
  const pts = [];
  const S = [FX0 + dirX * 3.6, FZ0 + dirZ * 3.6];
  const E = [FX0 + dirX * 12.5, FZ0 + dirZ * 12.5];
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = lerp(S[0], E[0], t), z = lerp(S[1], E[1], t);
    pts.push([x, isl.y - 0.22, z, 0.92 - 0.18 * Math.sin(t * PI)]);
  }
  addWaterStrip(pts, 2.7, { deep: [0.03, 0.19, 0.3], shallow: [0.12, 0.44, 0.48], glow: [0.04, 0.09, 0.07], alpha: 0.92, sparkle: 0.9 });
  // waterfall at the true visual rim
  const fx = FX0 + dirX * 12.15, fz = FZ0 + dirZ * 12.15;
  const topY = isl.y - 0.2, drop = 33;
  addWaterfall(fx, topY, fz, dirX, dirZ, 2.7, drop, { tint: [0.5, 0.74, 0.9], bulge: 2.6, rows: 24 });
  World.waterfalls = World.waterfalls || [];
  World.waterfalls.push({ topX: fx, topY, topZ: fz, landX: fx + dirX * 3.0, landY: topY - drop, landZ: fz + dirZ * 3.0, dirX, dirZ, r: 26,
    x: fx + dirX * 3.0, y: topY - 5, z: fz + dirZ * 3.0 });
  // pond rim rocks & reeds & lilies
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU + rng() * 0.3;
    if (Math.cos(a) > 0.25 && Math.sin(a) > 0.5) continue; // stream opening
    const rr = 4.5 + rng() * 0.7;
    const x = isl.x - 16 + Math.cos(a) * rr, z = isl.z + 13 + Math.sin(a) * rr;
    const r = 0.35 + rng() * 0.45;
    mb.rock(x, isl.topFn(x, z) + r * 0.25, z, r, r * 0.7, r * 1.1, rng() * 99, TILE.ROCK, [0.86, 0.88, 0.82], { jitter: 0.35 });
    if (rng() < 0.55) addGrassTuft(mb, x, isl.topFn(x, z), z, rng, 0.9, [0.78, 1.0, 0.6]);
  }
  for (let i = 0; i < 9; i++) {
    const a = rng() * TAU, rr = rng() * 3.6;
    const x = isl.x - 16 + Math.cos(a) * rr, z = isl.z + 13 + Math.sin(a) * rr;
    mb.lathe(x, wy + 0.03, z, [[0.34 + rng() * 0.2, 0], [0.36 + rng() * 0.2, 0.025]], 9, TILE.LEAVES, [0.86, 1.05, 0.7], { uvScale: 1.1, caps: true });
    if (rng() < 0.4) mb.sphere(x + 0.1, wy + 0.13, z, 0.12, 0.09, 0.12, 6, 4, TILE.PLASTER, [1.0, 0.82, 0.9], { emit: 0.1 });
  }
  // reeds near stream mouth & edges
  for (let i = 0; i < 26; i++) {
    const a = rng() * TAU, rr = 3.7 + rng() * 1.2;
    if (Math.abs(wrapAngle(a - Math.atan2(dirZ, dirX))) < 0.5) continue;
    const x = isl.x - 16 + Math.cos(a) * rr, z = isl.z + 13 + Math.sin(a) * rr;
    const gy = isl.topFn(x, z);
    addGrassTuft(mb, x, gy, z, rng, 1.15, [0.72, 0.95, 0.55]);
    if (rng() < 0.4) { mb.box(x + 0.1, gy + 0.75, z, 0.05, 1.0, 0.05, TILE.MOSS, [0.72, 0.8, 0.5], { uvScale: 0.8 }); mb.sphere(x + 0.1, gy + 1.28, z, 0.07, 0.17, 0.07, 6, 4, TILE.BARK, [0.62, 0.42, 0.28], { uvScale: 0.8 }); }
  }
  // stream bank rocks
  for (let i = 0; i < 7; i++) {
    const t = rng();
    const x = lerp(S[0], E[0], t) + (rng() - 0.5) * 3.0, z = lerp(S[1], E[1], t) + (rng() - 0.5) * 3.0;
    if (Math.hypot(x - isl.x, z - isl.z) > isl.r * 0.95) continue;
    const r = 0.25 + rng() * 0.35;
    mb.rock(x, isl.topFn(x, z) + r * 0.2, z, r, r * 0.65, r, rng() * 99, TILE.ROCK, [0.86, 0.88, 0.82], { jitter: 0.4 });
  }
  addKeepOut(isl, isl.x - 16, isl.z + 13, 6.2);
  addKeepOut(isl, isl.x - 19, isl.z + 17, 3.4);
  return { edge: E, dirX, dirZ, pond: [isl.x - 16, isl.z + 13] };
}

// ---------------------------------------------------------------------------
// Tower isle + Temple isle structures
// ---------------------------------------------------------------------------
World.flames = [];
function buildBrazier(mb, x, y, z, col) {
  mb.lathe(x, y - 0.15, z, [[0.55, 0], [0.5, 0.12], [0.3, 0.28], [0.25, 0.92], [0.42, 1.06], [0.62, 1.2], [0.6, 1.42], [0.44, 1.32], [0.26, 1.22]], 10, TILE.STONE, [0.8, 0.76, 0.7], { uvScale: 1.4 });
  mb.sphere(x, y + 1.3, z, 0.4, 0.12, 0.4, 8, 4, TILE.GOLD, col || [1.25, 0.62, 0.2], { emit: 1.25, uvScale: 1 });
  World.flames.push({ x, y: y + 1.42, z, s: 1.0, col: col || [1.0, 0.5, 0.14] });
  addSolidCircle(x, z, 0.55, y - 0.2, y + 1.3, 'brazier');
}

function buildRuinArch(mb, isl, x, z, rot, s, broken) {
  const y = isl.topFn(x, z);
  s = s || 1;
  mb.push(m4mul(m4translate(x, y - 0.2, z), m4rotY(rot)));
  const col = [0.86, 0.82, 0.76];
  for (const sx of [-1.6, 1.6]) {
    mb.box(sx * s, 1.4 * s, 0, 0.62 * s, 2.8 * s, 0.62 * s, TILE.STONE, col, { uvScale: 2 });
    mb.box(sx * s, 2.95 * s, 0, 0.86 * s, 0.3 * s, 0.86 * s, TILE.STONE, tint(col, 0.92), { uvScale: 2 });
  }
  if (!broken) {
    for (let i = 0; i < 5; i++) {
      const a = PI * (i + 0.5) / 5;
      const px = Math.cos(a) * 1.25 * s, py = 3.1 * s + Math.sin(a) * 1.05 * s;
      mb.box(px, py, 0, 0.62 * s, 0.44 * s, 0.7 * s, TILE.STONE, tint(col, 0.9 + i * 0.02), { uvScale: 2 });
    }
    mb.box(0, 4.42 * s, 0, 1.3 * s, 0.4 * s, 0.78 * s, TILE.STONE, tint(col, 0.96), { uvScale: 2 });
  } else {
    mb.box(-1.0 * s, 3.35 * s, 0, 1.1 * s, 0.42 * s, 0.7 * s, TILE.STONE, tint(col, 0.9), { uvScale: 2 });
    mb.rock(1.1 * s, 0.3, 1.1 * s, 0.55 * s, 0.4 * s, 0.55 * s, 7.7, TILE.STONE, col, { jitter: 0.3 });
  }
  mb.pop();
  addKeepOut(isl, x, z, 2.6 * s);
}

function buildTower(mb, isl, mainIsl) {
  const cx = isl.x, cz = isl.z;
  const baseY = isl.topFn(cx, cz);
  const H = 22, rBot = 4.62, rTop = 4.02;
  const yT = baseY + H;
  // base plinth + shaft
  mb.cyl(cx, baseY - 0.9, cz, rBot + 0.55, rBot + 0.5, 1.3, 18, TILE.STONE, [0.8, 0.77, 0.72], { uvScale: 2.4 });
  mb.lathe(cx, baseY + 0.4, cz, [[rBot, 0], [rBot - 0.18, H * 0.34], [rBot - 0.36, H * 0.68], [rTop, H - 0.4]], 18, TILE.STONE, [0.93, 0.89, 0.83], { uvScale: 2.6 });
  // decorative bands
  for (const f of [0.34, 0.68]) {
    const yy = baseY + 0.4 + (H - 0.4) * f, rr = rBot - (rBot - rTop) * f;
    mb.lathe(cx, yy - 0.16, cz, [[rr + 0.02, 0], [rr + 0.13, 0.16], [rr + 0.02, 0.32]], 18, TILE.STONE, [0.74, 0.7, 0.66], { uvScale: 2.0 });
  }
  // windows (spiral slits)
  const winAt = (a, yRel, w, h) => {
    const y = baseY + 0.4 + yRel, rr = rBot - (rBot - rTop) * clamp(yRel / (H - 0.4), 0, 1) + 0.045;
    const r = Math.atan2(Math.cos(a), Math.sin(a));
    mb.push(m4mul(m4translate(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr), m4rotY(r)));
    mb.box(0, 0, 0, w, h, 0.14, TILE.STONE, [0.66, 0.63, 0.6], { uvScale: 1.2 });
    mb.box(0, 0, 0.05, w * 0.6, h * 0.8, 0.1, TILE.GOLD, [1.05, 0.82, 0.45], { emit: 0.85, uvScale: 0.9 });
    mb.pop();
  };
  winAt(aStartOfTower() + 0.55, 4.6, 0.55, 1.0);
  winAt(aStartOfTower() + 2.0, 7.8, 0.55, 1.0);
  winAt(aStartOfTower() + 3.6, 11.2, 0.55, 1.0);
  winAt(aStartOfTower() + 5.1, 14.6, 0.55, 1.0);
  winAt(aStartOfTower() + 0.2, 18.0, 0.55, 1.0);
  winAt(aStartOfTower() + 3.0, 18.4, 0.55, 1.0);
  // door at base
  {
    const a = aStartOfTower() + 0.82;
    const r = Math.atan2(Math.cos(a), Math.sin(a));
    const rr = rBot + 0.05;
    mb.push(m4mul(m4translate(cx + Math.cos(a) * rr, baseY + 1.05, cz + Math.sin(a) * rr), m4rotY(r)));
    mb.box(0, 0, 0, 1.2, 2.1, 0.2, TILE.WOOD, [0.62, 0.52, 0.46], { uvScale: 1.1 });
    mb.box(0, 0, 0.08, 0.08, 2.0, 0.06, TILE.WOOD, WOOD_DARK, { shade: false });
    mb.box(-0.7, 0.05, 0.05, 0.2, 2.34, 0.26, TILE.WOOD, WOOD_DARK, { uvScale: 1.1 });
    mb.box(0.7, 0.05, 0.05, 0.2, 2.34, 0.26, TILE.WOOD, WOOD_DARK, { uvScale: 1.1 });
    mb.box(0, 1.26, 0.05, 1.62, 0.24, 0.28, TILE.WOOD, WOOD_DARK, { uvScale: 1.1 });
    mb.pop();
  }
  // terrace floor
  mb.lathe(cx, yT - 0.56, cz, [[4.5, 0], [4.96, 0.16], [4.96, 0.56]], 18, TILE.MARBLE, [0.9, 0.88, 0.84], { uvScale: 2.2, caps: true, capCol: [0.96, 0.94, 0.9] });
  addPlatformDisc(cx, cz, 4.98, yT, 'stone');
  // spiral ramp
  const aStart = aStartOfTower();
  const total = TAU * 1.55, aEnd = aStart + total;
  const rIn = 4.8, rOut = 6.4, rm = (rIn + rOut) / 2;
  const N = 64, yStart = baseY + 0.22, segLen = rm * total / N;
  const rampCol = [0.95, 0.9, 0.84];
  const railPts = [];
  for (let i = 0; i < N; i++) {
    const a0 = aStart + total * i / N, a1 = aStart + total * (i + 1) / N, am = (a0 + a1) / 2;
    const y0 = lerp(yStart, yT, i / N), y1 = lerp(yStart, yT, (i + 1) / N);
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const in0 = [cx + c0 * rIn, y0, cz + s0 * rIn], in1 = [cx + c1 * rIn, y1, cz + s1 * rIn];
    const out0 = [cx + c0 * rOut, y0, cz + s0 * rOut], out1 = [cx + c1 * rOut, y1, cz + s1 * rOut];
    const s = 1.5;
    mb.quad(in0, in1, out1, out0, tint(rampCol, 0.94 + 0.08 * hashN(i, 3, 0, 5)), TILE.STONE, {
      uvScale: s, doubleSided: true, uv: [[0, 0], [segLen / s, 0], [segLen / s, (rOut - rIn) / s], [0, (rOut - rIn) / s]]
    });
    // underside depth lip
    mb.quad([out0[0], y0 - 0.22, out0[2]], [out1[0], y1 - 0.22, out1[2]], out1, out0, tint(rampCol, 0.66), TILE.STONE, { uvScale: s, doubleSided: true });
    // collider
    addPlatformBox(cx + Math.cos(am) * rm, cz + Math.sin(am) * rm, (rOut - rIn) / 2 + 0.06, segLen * 0.58, -am, (y0 + y1) / 2, 'stone');
    addSolidBox(cx + Math.cos(am) * (rOut - 0.04), cz + Math.sin(am) * (rOut - 0.04), 0.07, segLen * 0.58, -am, Math.min(y0, y1) - 0.3, Math.max(y0, y1) + 1.3, 'rail');
    // supports
    if (i % 4 === 0) {
      const ym = (y0 + y1) / 2;
      // corbel under inner edge
      mb.push(m4mul(m4translate(cx + Math.cos(am) * 4.72, ym - 0.45, cz + Math.sin(am) * 4.72), m4rotY(-am)));
      mb.box(0, 0, 0, 0.55, 0.42, 0.5, TILE.STONE, [0.72, 0.68, 0.64], { uvScale: 1.4 });
      mb.pop();
      // outer wooden post + rail
      const px = cx + Math.cos(am) * (rOut - 0.1), pz = cz + Math.sin(am) * (rOut - 0.1);
      mb.box(px, ym + 0.55, pz, 0.16, 1.1, 0.16, TILE.WOOD, WOOD_DARK, { uvScale: 1.1 });
      railPts.push([px, ym + 1.08, pz]);
    }
  }
  // rope rails connecting posts
  for (let i = 0; i < railPts.length - 1; i++) {
    beam3(mb, railPts[i], railPts[i + 1], 0.08, 0.08, TILE.WOOD, [0.84, 0.76, 0.64], { uvScale: 1.2, caps: false });
    beam3(mb, [railPts[i][0], railPts[i][1] - 0.45, railPts[i][2]], [railPts[i + 1][0], railPts[i + 1][1] - 0.45, railPts[i + 1][2]], 0.06, 0.06, TILE.WOOD, [0.8, 0.72, 0.6], { uvScale: 1.2, caps: false });
  }
  // entry landing at terrace rim
  {
    const ac = aEnd;
    const rot = -ac;
    const px = cx + Math.cos(ac) * 5.25, pz = cz + Math.sin(ac) * 5.25;
    mb.push(m4mul(m4translate(px, yT - 0.2, pz), m4rotY(rot)));
    mb.box(0, 0, 0, 2.5, 0.4, 2.0, TILE.STONE, [0.9, 0.87, 0.81], { uvScale: 1.8, topCol: [0.97, 0.94, 0.88] });
    mb.pop();
    addPlatformBox(px, pz, 1.28, 1.02, rot, yT, 'stone');
  }
  // parapet + merlons (with gap at ramp arrival)
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * TAU;
    if (Math.abs(wrapAngle(a - aEnd)) < 0.42) continue;
    const r = a + PI / 2;
    const px = cx + Math.cos(a) * 4.72, pz = cz + Math.sin(a) * 4.72;
    mb.box(px, yT + 0.2, pz, 1.75, 0.4, 0.42, TILE.STONE, [0.84, 0.81, 0.76], { rotY: r, uvScale: 1.8 });
    if (i % 2 === 0) mb.box(px, yT + 0.65, pz, 1.1, 0.62, 0.46, TILE.STONE, [0.88, 0.85, 0.79], { rotY: r, uvScale: 1.8 });
    addSolidBox(px, pz, 0.12, 0.88, -a, yT - 0.1, yT + 1.1, 'parapet');
  }
  // pavilion pillars + pyramid roof
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + i * PI / 2;
    const px = cx + Math.cos(a) * 3.5, pz = cz + Math.sin(a) * 3.5;
    mb.cyl(px, yT, pz, 0.26, 0.22, 2.65, 8, TILE.STONE, [0.94, 0.9, 0.84], { uvScale: 1.4 });
    mb.box(px, yT + 0.14, pz, 0.66, 0.28, 0.66, TILE.STONE, [0.84, 0.8, 0.74], { uvScale: 1.4 });
    mb.box(px, yT + 2.74, pz, 0.62, 0.26, 0.62, TILE.STONE, [0.86, 0.82, 0.76], { uvScale: 1.4 });
  }
  mb.cone(cx, yT + 2.86, cz, 2.85, 2.3, 12, TILE.SLATE, [0.9, 0.94, 1.0], { uvScale: 2.0, jitter: 0 });
  mb.sphere(cx, yT + 5.2, cz, 0.2, 0.24, 0.2, 8, 5, TILE.GOLD, [1.1, 0.92, 0.5], { emit: 0.3 });
  // small dais under pavilion
  mb.cyl(cx, yT, cz, 0.95, 0.85, 0.26, 12, TILE.STONE, [0.92, 0.88, 0.82], { uvScale: 1.6, caps: true });
  addPlatformDisc(cx, cz, 0.95, yT + 0.26, 'stone');
  // flag banners on two pillars
  for (const a of [PI / 4, PI * 3 / 4]) {
    const px = cx + Math.cos(a) * 3.5, pz = cz + Math.sin(a) * 3.5;
    mb.box(px, yT + 3.4, pz, 0.08, 1.5, 0.08, TILE.WOOD, WOOD_DARK, { shade: false });
    const fdir = a + 0.9;
    const c = [0.95, 0.32, 0.28];
    const x1 = px + Math.cos(fdir) * 1.1, z1 = pz + Math.sin(fdir) * 1.1;
    mb.quad([px, yT + 4.1, pz], [x1, yT + 3.95, z1], [x1, yT + 3.15, z1], [px, yT + 3.35, pz], c, TILE.PLASTER, { doubleSided: true, uvScale: 1.2 });
  }
  // colliders
  addSolidCircle(cx, cz, rBot + 0.12, baseY - 1, yT - 0.3, 'tower');
  addKeepOut(isl, cx, cz, 8.4);
  return { yT, baseY, treasure: [cx, yT + 1.75, cz], aStart, aEnd };
}
function aStartOfTower() { return Math.atan2(28, -52); }

function buildTemple(mb, isl, mainIsl) {
  const cx = isl.x, cz = isl.z;
  const baseY = isl.topFn(cx, cz);
  const dirX = 48 / 59.07, dirZ = 34 / 59.07;
  const rot = Math.atan2(dirX, dirZ);
  const marble = [0.97, 0.95, 0.9];
  const floorL = 1.35, floorY = baseY + floorL;
  const colTopL = floorL + 0.3 + 4.9 + 0.34;
  const colTopW = baseY + colTopL;
  mb.push(m4mul(m4translate(cx, baseY, cz), m4rotY(rot)));
  const lx2 = (lx, lz) => l2w(lx, lz, cx, cz, rot);
  // stylobate steps
  for (let i = 0; i < 3; i++) {
    const sx = 14 - i * 1.6, sz = 20 - i * 1.6, topL = 0.45 * (i + 1);
    mb.box(0, topL - 0.45 / 2, 0, sx, 0.45, sz, TILE.MARBLE, tint(marble, 0.9 + i * 0.03), { uvScale: 2.4, topCol: marble });
    addPlatformBox(cx, cz, sx / 2, sz / 2, rot, baseY + topL, 'stone');
  }
  // columns
  const colPos = [];
  const addCol = (lx, lz, broken) => {
    colPos.push([lx, lz]);
    mb.box(lx, floorL + 0.15, lz, 0.98, 0.3, 0.98, TILE.MARBLE, tint(marble, 0.92), { uvScale: 1.8 });
    if (broken) {
      mb.cyl(lx, floorL + 0.3, lz, 0.46, 0.42, 1.1, 12, TILE.MARBLE, tint(marble, 0.9), { uvScale: 1.8, caps: true });
      mb.rock(lx + 0.85, floorL + 0.2, lz + 0.3, 0.62, 0.4, 0.62, lx * 3 + lz, TILE.MARBLE, tint(marble, 0.84), { jitter: 0.25 });
      const w = lx2(lx, lz);
      addSolidCircle(w[0], w[1], 0.55, baseY, floorY + 1.4, 'column');
      return;
    }
    mb.lathe(lx, floorL + 0.3, lz, [[0.46, 0], [0.43, 0.5], [0.4, 2.5], [0.36, 4.5], [0.39, 4.78], [0.46, 4.9]], 12, TILE.MARBLE, marble, { uvScale: 1.7 });
    mb.box(lx, floorL + 0.3 + 4.9 + 0.17, lz, 1.06, 0.34, 1.06, TILE.MARBLE, tint(marble, 0.94), { uvScale: 1.8 });
    const w = lx2(lx, lz);
    addSolidCircle(w[0], w[1], 0.6, baseY, floorY + 5.6, 'column');
  };
  for (const lx of [-4.3, -2.15, 2.15, 4.3]) addCol(lx, 7.25, false);
  for (const lx of [-4.3, -2.15, 0, 2.15, 4.3]) addCol(lx, -7.25, false);
  for (const lz of [-3.6, 0, 3.6]) { addCol(-4.3, lz, lz === 0); addCol(4.3, lz, false); }
  // entablature slab
  mb.box(0, colTopL + 0.38, 0, 10.3, 0.76, 16.2, TILE.MARBLE, tint(marble, 0.93), { uvScale: 2.6 });
  // frieze gold accents
  for (const z of [8.16, -8.16]) {
    mb.box(0, colTopL + 0.38, z, 9.6, 0.3, 0.14, TILE.GOLD, [1.05, 0.88, 0.5], { emit: 0.35, uvScale: 1.4 });
  }
  // pediment roof
  mb.gable(0, colTopL + 0.76, 0, 10.3, 16.2, 2.7, 0.55, TILE.SLATE, [0.9, 0.94, 1.0], { thick: 0.3, gableCol: marble, gableTile: TILE.MARBLE, uvScale: 2.4 });
  // front pediment emblem
  mb.push(m4mul(m4translate(0, colTopL + 0.76 + 0.95, 8.13), m4rotX(PI / 2)));
  mb.cyl(0, 0, 0, 0.62, 0.62, 0.16, 14, TILE.GOLD, [1.08, 0.9, 0.52], { caps: true, emit: 0.4, uvScale: 1.2 });
  mb.pop();
  // cella walls (interior)
  const wallH = colTopL - floorL;
  const wcol = [0.93, 0.9, 0.84];
  mb.box(0, floorL + wallH / 2, -5.7, 7.2, wallH, 0.55, TILE.MARBLE, tint(wcol, 0.82), { uvScale: 2.2 });
  for (const sx of [-1, 1]) {
    mb.box(sx * 3.45, floorL + wallH / 2, -1.15, 0.55, wallH, 9.1, TILE.MARBLE, tint(wcol, 0.86), { uvScale: 2.2 });
    mb.box(sx * 2.6, floorL + wallH / 2, 3.4, 1.7, wallH, 0.55, TILE.MARBLE, tint(wcol, 0.88), { uvScale: 2.2 });
  }
  mb.box(0, colTopL - 0.6, 3.4, 3.6, 1.2, 0.55, TILE.MARBLE, tint(wcol, 0.84), { uvScale: 2.2 });
  // interior sun emblem & gold trim
  mb.sphere(0, floorL + 4.25, -5.36, 0.6, 0.6, 0.1, 14, 7, TILE.GOLD, [1.06, 0.9, 0.52], { emit: 0.32, uvScale: 1.0 });
  mb.sphere(0, floorL + 4.25, -5.3, 0.28, 0.28, 0.08, 10, 5, TILE.PLASTER, [0.62, 0.98, 1.06], { emit: 0.7, uvScale: 0.8 });
  for (const sx of [-1, 1]) {
    mb.box(sx * 3.14, floorL + wallH - 0.35, -2.0, 0.08, 0.18, 5.6, TILE.GOLD, [1.0, 0.86, 0.5], { emit: 0.25, uvScale: 1.2 });
    // hanging wreath/vine garland on side walls
    mb.push(m4mul(m4translate(sx * 3.14, floorL + 3.4, -1.4), m4rotY(-sx * PI / 2)));
    mb.box(0, 0, 0, 0.95, 2.25, 0.06, TILE.PLASTER, [0.95, 0.9, 0.8], { uvScale: 1.3 });
    mb.box(0, 0.1, 0.045, 0.55, 1.2, 0.04, TILE.PLASTER, [0.85, 0.3, 0.26], { uvScale: 1.0 });
    mb.box(0, 1.16, 0.04, 1.12, 0.12, 0.12, TILE.GOLD, [1.02, 0.86, 0.5], { emit: 0.25, uvScale: 1.0 });
    mb.box(0, -1.14, 0.04, 1.02, 0.1, 0.12, TILE.GOLD, [1.02, 0.86, 0.5], { emit: 0.25, uvScale: 1.0 });
    mb.pop();
  }
  // solid colliders for cella walls + altar (world space)
  const addTempleSolidBox = (lx, lz, hx, hz, y0, y1) => { const w = lx2(lx, lz); addSolidBox(w[0], w[1], hx, hz, rot, y0, y1, 'temple'); };
  addTempleSolidBox(0, -5.7, 3.7, 0.32, baseY, colTopW);
  addTempleSolidBox(-3.45, -1.15, 0.32, 4.7, baseY, colTopW);
  addTempleSolidBox(3.45, -1.15, 0.32, 4.7, baseY, colTopW);
  addTempleSolidBox(-2.6, 3.4, 0.9, 0.32, baseY, colTopW);
  addTempleSolidBox(2.6, 3.4, 0.9, 0.32, baseY, colTopW);
  // altar
  mb.box(0, floorL + 0.17, -4.15, 2.8, 0.34, 1.7, TILE.MARBLE, tint(marble, 0.9), { uvScale: 1.8 });
  mb.box(0, floorL + 0.34 + 0.48, -4.15, 1.95, 0.96, 1.05, TILE.MARBLE, marble, { uvScale: 1.6 });
  mb.box(0, floorL + 1.32, -4.15, 2.09, 0.14, 1.19, TILE.GOLD, [1.06, 0.9, 0.55], { emit: 0.3, uvScale: 1.2 });
  mb.box(0, floorL + 0.82, -3.61, 1.1, 0.5, 0.08, TILE.GOLD, [1.1, 0.9, 0.5], { emit: 0.55, uvScale: 1.0 });
  addTempleSolidBox(0, -4.15, 1.0, 0.56, baseY, floorY + 1.38);
  // doorway doors swung open (wood/gold)
  for (const sx of [-1, 1]) {
    mb.push(m4mul(m4mul(m4translate(sx * 1.5, floorL + 2.05, 3.35), m4rotY(sx * 1.15)), m4translate(sx * 0.8, 0, 0)));
    mb.box(0, 0, 0, 1.55, 4.0, 0.16, TILE.GOLD, [0.92, 0.78, 0.46], { uvScale: 1.6 });
    mb.box(0, 0, 0.05, 1.3, 3.7, 0.12, TILE.WOOD, [0.72, 0.6, 0.5], { uvScale: 1.2 });
    mb.pop();
  }
  mb.pop();
  // braziers inside (world space)
  for (const sx of [-1, 1]) {
    const w = lx2(sx * 2.7, 1.0);
    buildBrazier(mb, w[0], floorY, w[1], [1.1, 0.6, 0.22]);
  }
  // braziers outside at top of stairs
  for (const sx of [-1, 1]) {
    const w = lx2(sx * 5.6, 10.6);
    buildBrazier(mb, w[0], isl.topFn(w[0], w[1]), w[1]);
  }
  const tw = lx2(0, -4.05);
  const treasure = [tw[0], floorY + 2.3, tw[1]];
  const light = { x: tw[0], y: floorY + 2.2, z: tw[1], r: 12.5, col: [1.0, 0.8, 0.48] };
  addKeepOut(isl, cx, cz, 13.5);
  return { floorY, rot, baseY, treasure, light, colPos, lx2 };
}

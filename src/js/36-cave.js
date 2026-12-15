// ---------------------------------------------------------------------------
// Cave isle: rocky mound with hollow interior + magical pool
// ---------------------------------------------------------------------------
function buildDome(mb, o) {
  const rows = o.rows, segs = o.segs;
  const grid = [];
  for (let v = 0; v <= rows; v++) {
    const t = v / rows, el = t * PI / 2;
    const row = [];
    for (let ia = 0; ia < segs; ia++) {
      const a = ia / segs * TAU;
      const lump = 1 + (fbm2(Math.cos(a) * 2.4 + t * 1.5 + o.seed, Math.sin(a) * 2.4 - t * 1.1, o.seed, 3) - 0.5) * o.lumpAmp;
      let rad = v === rows ? 0.001 : o.R0 * Math.pow(Math.max(0, Math.cos(el)), o.powR) * lump;
      if (v === 0) rad = o.R0 * lump;
      const yn = (fbm2(Math.cos(a) * 1.7 + 3, Math.sin(a) * 1.7 + t, o.seed + 5, 2) - 0.5) * o.lumpAmp * 0.9;
      const y = o.baseY + o.H * Math.sin(el) * (1 + yn);
      row.push({ x: o.cx + Math.cos(a) * rad, y, z: o.cz + Math.sin(a) * rad, a, t });
    }
    grid.push(row);
  }
  const normalAt = (v, ia) => {
    const vp = Math.min(rows, v + 1), vm = Math.max(0, v - 1);
    const ap = (ia + 1 + segs) % segs, am = (ia - 1 + segs) % segs;
    const Pvp = grid[vp][ia], Pvm = grid[vm][ia], Pap = grid[v][ap], Pam = grid[v][am];
    const mer = [Pvp.x - Pvm.x, Pvp.y - Pvm.y, Pvp.z - Pvm.z];
    const tan = [Pap.x - Pam.x, Pap.y - Pam.y, Pap.z - Pam.z];
    let n = V3.cross(mer, tan);
    if (V3.len(n) < 1e-6) n = [o.cx - grid[v][ia].x, o.inward ? -1 : 1, o.cz - grid[v][ia].z];
    n = V3.norm(n);
    if (o.inward) n = [-n[0], -n[1], -n[2]];
    return n;
  };
  const uvRound = Math.max(4, Math.round(TAU * o.R0 * 0.8 / o.uvS));
  for (let v = 0; v < rows; v++) {
    for (let ia = 0; ia < segs; ia++) {
      const ia1 = (ia + 1) % segs;
      const A = grid[v][ia], B = grid[v][ia1], C = grid[v + 1][ia1], D = grid[v + 1][ia];
      const am = (A.a + (ia1 === 0 ? TAU : B.a)) / 2;
      const midY = (A.y + B.y + C.y + D.y) / 4;
      if (o.openHalf > 0) {
        const dd = Math.abs(wrapAngle(am - o.openAng));
        if (dd < o.openHalf) {
          const arch = o.archH * Math.sqrt(Math.max(0, 1 - (dd / o.openHalf) * (dd / o.openHalf)));
          if (midY - o.openY < arch) continue;
        }
      }
      const nA = normalAt(v, ia), nB = normalAt(v, ia1), nC = normalAt(v + 1, ia1), nD = normalAt(v + 1, ia);
      const u0 = ia / segs * uvRound, u1 = (ia + 1) / segs * uvRound;
      const v0 = (v / rows) * (o.H * 0.9 / o.uvS), v1 = ((v + 1) / rows) * (o.H * 0.9 / o.uvS);
      const geo = o.geo(A, B, C, D, midY);
      const pts = [[A, nA, u0, v0], [B, nB, u1, v0], [C, nC, u1, v1], [D, nD, u0, v1]];
      if (o.inward) {
        const i0 = mb.vert([A.x, A.y, A.z], nA, u0, v0, geo.colA, geo.tile, 0);
        const i1 = mb.vert([B.x, B.y, B.z], nB, u1, v0, geo.colB, geo.tile, 0);
        const i2 = mb.vert([C.x, C.y, C.z], nC, u1, v1, geo.colC, geo.tile, 0);
        const i3 = mb.vert([D.x, D.y, D.z], nD, u0, v1, geo.colD, geo.tile, 0);
        mb.I.push(i0, i1, i2, i0, i2, i3);
      } else {
        const i0 = mb.vert([A.x, A.y, A.z], nA, u0, v0, geo.colA, geo.tile, 0);
        const i1 = mb.vert([D.x, D.y, D.z], nD, u0, v1, geo.colD, geo.tile, 0);
        const i2 = mb.vert([C.x, C.y, C.z], nC, u1, v1, geo.colC, geo.tile, 0);
        const i3 = mb.vert([B.x, B.y, B.z], nB, u1, v0, geo.colB, geo.tile, 0);
        mb.I.push(i0, i1, i2, i0, i2, i3);
      }
    }
  }
}

function addCrystalCluster(mb, x, y, z, size, rng, col, outDirX, outDirZ, spots) {
  const n = 4 + Math.floor(rng() * 3);
  const c = col || [0.55, 0.95, 1.0];
  let leanX = outDirX || 0, leanZ = outDirZ || 0;
  for (let i = 0; i < n; i++) {
    const a = rng() * TAU, d = rng() * size * 0.45;
    const h = size * (0.55 + rng() * 0.75);
    const r = size * (0.1 + rng() * 0.08);
    const lx = leanX * (0.25 + rng() * 0.35) + (rng() - 0.5) * 0.25;
    const lz = leanZ * (0.25 + rng() * 0.35) + (rng() - 0.5) * 0.25;
    const ang = Math.atan2(lx, lz);
    // tilt away from up
    const tilt = Math.hypot(lx, lz);
    mb.push(m4mul(m4translate(x + Math.cos(a) * d, y - 0.05, z + Math.sin(a) * d), m4mul(m4rotY(ang), m4rotX(-tilt * 0.55))));
    mb.lathe(0, 0, 0, [[r * 0.9, 0], [r, h * 0.12], [r * 0.86, h * 0.68], [r * 0.45, h * 0.9], [0.001, h]], 6, TILE.PLASTER, tint(c, 0.8 + rng() * 0.35), { emit: 0.95, uvScale: 0.8 });
    mb.pop();
  }
  if (spots) spots.push({ x, y: y + size * 0.6, z, col: c });
}

function buildCave(mb, isl) {
  const cx = isl.x, cz = isl.z, baseY = isl.y;
  const dirX = -46 / 58.42, dirZ = -36 / 58.42;
  const doorAng = Math.atan2(dirZ, dirX);
  const dirR = Math.atan2(dirX, dirZ);
  const Rm = { x: cx + dirX * 1.2, z: cz + dirZ * 1.2 };
  const Pc = { x: Rm.x - dirX * 2.9, z: Rm.z - dirZ * 2.9 };
  const rockCol = [0.82, 0.79, 0.75];
  const mossCol = [0.46, 0.62, 0.4];

  // ---- exterior mound ----
  buildDome(mb, {
    cx, cz, baseY: baseY - 0.25, R0: 10.4, H: 8.9, rows: 12, segs: 48, powR: 0.78, lumpAmp: 0.24, seed: isl.seed + 3,
    inward: false, openAng: doorAng, openHalf: 0.285, archH: 4.3, openY: baseY, uvS: 2.6,
    geo: (A, B, C, D, midY) => {
      const a = (A.a + B.a) / 2;
      const mossN = fbm2(Math.cos(a) * 3.1 + 2, Math.sin(a) * 3.1 + midY * 0.25, isl.seed + 77, 3);
      const v = 0.82 + 0.3 * hashN(Math.floor(a * 5), Math.floor(midY * 2), 0, isl.seed);
      const moss = smoothstep(0.5, 0.7, mossN) * smoothstep(6.5, 2.5, midY - baseY);
      const mk = (p) => { const k = v * (0.86 + 0.26 * hashN(p.a * 3, p.y, 0, 3)); return [lerp(rockCol[0] * k, mossCol[0] * k, moss), lerp(rockCol[1] * k, mossCol[1] * k, moss), lerp(rockCol[2] * k, mossCol[2] * k, moss)]; };
      return { tile: TILE.ROCK, colA: mk(A), colB: mk(B), colC: mk(C), colD: mk(D) };
    }
  });

  // ---- interior dome (inward-facing) ----
  const inCol = [0.5, 0.5, 0.6];
  buildDome(mb, {
    cx: Rm.x, cz: Rm.z, baseY: baseY - 0.05, R0: 6.9, H: 5.75, rows: 11, segs: 44, powR: 0.7, lumpAmp: 0.14, seed: isl.seed + 11,
    inward: true, openAng: doorAng, openHalf: 0.36, archH: 3.5, openY: baseY, uvS: 2.2,
    geo: (A, B, C, D, midY) => {
      const a = (A.a + B.a) / 2;
      const k = 0.82 + 0.3 * fbm2(Math.cos(a) * 3 + 1, Math.sin(a) * 3 + midY, isl.seed + 21, 2);
      const t = (midY - baseY) / 5.75;
      const cc = (p) => { const kk = k * (0.78 + 0.3 * t) * (0.86 + 0.22 * hashN(p.a * 4, p.y, 0, 9)); return [inCol[0] * kk, inCol[1] * kk, inCol[2] * kk]; };
      const moss = smoothstep(0.6, 0.35, t) * 0.25;
      const mm = (p) => { const c = cc(p); return [c[0] * 0.78, c[1] * (1 + moss), c[2] * 0.72]; };
      return { tile: TILE.DARKROCK, colA: mm(A), colB: mm(B), colC: mm(C), colD: mm(D) };
    }
  });

  // ---- tunnel (inward-facing half tube) ----
  const sx = -dirZ, sz = dirX;
  const tunR = 2.45, tunH = 2.9;
  const tubeAt = (a, dist) => {
    const lat = Math.cos(a) * tunR, up = Math.sin(a) * tunH;
    return [Rm.x + dirX * dist + sx * lat, baseY - 0.02 + up, Rm.z + dirZ * dist + sz * lat];
  };
  const tSegs = 9, tSteps = 4, d0 = 6.45, d1 = 9.7;
  for (let s = 0; s < tSteps; s++) {
    const da = d0 + (d1 - d0) * s / tSteps, db = d0 + (d1 - d0) * (s + 1) / tSteps;
    for (let j = 0; j < tSegs; j++) {
      const a0 = j / tSegs * PI, a1 = (j + 1) / tSegs * PI;
      const p00 = tubeAt(a0, da), p10 = tubeAt(a1, da), p11 = tubeAt(a1, db), p01 = tubeAt(a0, db);
      const k = 0.85 + 0.25 * hashN(s * 3.1, j, 0, 5);
      mb.quad(p00, p10, p11, p01, [0.56 * k, 0.55 * k, 0.64 * k], TILE.DARKROCK, { uvScale: 2.0 });
    }
  }
  // tunnel & interior floor overlays
  for (let i = 0; i < 6; i++) {
    const d = 5.9 + i * 0.78;
    mb.box(Rm.x + dirX * d, baseY + 0.03, Rm.z + dirZ * d, 4.9, 0.1, 0.86, TILE.DARKROCK, [0.74, 0.74, 0.8], { rotY: dirR, uvScale: 2.0, shade: false });
  }
  mb.lathe(Rm.x, baseY + 0.015, Rm.z, [[6.52, 0], [6.52, 0.055]], 36, TILE.DARKROCK, [0.68, 0.68, 0.75], { uvScale: 2.4, caps: true, capCol: [0.78, 0.78, 0.84] });
  addPlatformDisc(Rm.x, Rm.z, 6.5, baseY + 0.07, 'stone');

  // ---- pool ----
  mb.lathe(Pc.x, baseY + 0.045, Pc.z, [[3.55, 0], [3.55, 0.05]], 32, TILE.DARKROCK, [0.4, 0.62, 0.66], { uvScale: 2.0, caps: true, capCol: [0.42, 0.66, 0.68] });
  addWaterDisc(Pc.x, baseY + 0.135, Pc.z, 3.35, { deep: [0.02, 0.28, 0.36], shallow: [0.1, 0.72, 0.72], glow: [0.16, 0.62, 0.66], alpha: 0.9, sparkle: 0.5 });
  const rng = makeRng(isl.seed + 404);
  // pool rim rocks
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * TAU + rng() * 0.2;
    if (Math.abs(wrapAngle(a - Math.atan2(dirZ, dirX))) < 0.28) continue;
    const rr = 3.45 + rng() * 0.35;
    const x = Pc.x + Math.cos(a) * rr, z = Pc.z + Math.sin(a) * rr, r = 0.35 + rng() * 0.35;
    mb.rock(x, baseY + 0.16 + r * 0.15, z, r * 1.1, r * 0.7, r, rng() * 99, TILE.ROCK, [0.62, 0.72, 0.76], { jitter: 0.35 });
    if (rng() < 0.5) addMossPatch(mb, x, baseY + 0.14, z, r * 0.9, rng() * 99, [0.6, 0.85, 0.7]);
  }
  // center pedestal rock with treasure
  mb.cyl(Pc.x, baseY + 0.06, Pc.z, 1.2, 1.05, 0.36, 12, TILE.ROCK, [0.7, 0.8, 0.86], { uvScale: 1.5, caps: true, capCol: [0.74, 0.86, 0.86] });
  addPlatformDisc(Pc.x, Pc.z, 1.08, baseY + 0.42, 'stone');
  mb.rock(Pc.x, baseY + 0.42, Pc.z, 0.55, 0.3, 0.55, 8.8, TILE.MOSS, [0.68, 0.9, 0.85], { jitter: 0.3 });
  // stepping stone
  {
    const stx = Pc.x + dirX * 1.95, stz = Pc.z + dirZ * 1.95;
    mb.rock(stx, baseY + 0.14, stz, 0.82, 0.5, 0.82, 12.3, TILE.ROCK, [0.64, 0.74, 0.8], { jitter: 0.22 });
    addPlatformDisc(stx, stz, 0.72, baseY + 0.3, 'stone');
  }
  // stalactites
  for (let i = 0; i < 14; i++) {
    const a = rng() * TAU, rr = 1.2 + rng() * 3.4;
    const ceilY = baseY + 5.75 * Math.sin(Math.acos(clamp(rr / 6.9, 0, 1)));
    const len = 0.55 + rng() * 1.55, rad = 0.14 + rng() * 0.24;
    mb.lathe(Rm.x + Math.cos(a) * rr, ceilY - len, Rm.z + Math.sin(a) * rr, [[0.001, 0], [rad * 0.4, len * 0.35], [rad, len * 0.86], [rad * 0.7, len]], 6, TILE.DARKROCK, [0.44, 0.44, 0.54], { uvScale: 1.3 });
  }
  // stalagmites near walls
  for (let i = 0; i < 8; i++) {
    const a = rng() * TAU, rr = 4.6 + rng() * 1.2;
    if (Math.abs(wrapAngle(a - Math.atan2(dirZ, dirX))) < 0.5) continue;
    const x = Rm.x + Math.cos(a) * rr, z = Rm.z + Math.sin(a) * rr;
    const h = 0.2 + rng() * 0.5, rad = 0.14 + rng() * 0.14;
    mb.lathe(x, baseY + 0.06, z, [[rad, 0], [rad * 0.55, h * 0.6], [0.001, h]], 6, TILE.DARKROCK, [0.48, 0.48, 0.58], { uvScale: 1.3 });
  }
  // crystals
  const spots = [];
  const ccol = [0.5, 0.95, 1.0];
  const cAngles = [doorAng + 1.35, doorAng - 1.45, doorAng + 2.55, doorAng - 2.6, doorAng + 3.14];
  for (let i = 0; i < cAngles.length; i++) {
    const a = cAngles[i], rr = 5.2 + (i % 2) * 0.4;
    const x = Rm.x + Math.cos(a) * rr, z = Rm.z + Math.sin(a) * rr;
    addCrystalCluster(mb, x, baseY + 0.08, z, 0.7 + (i % 3) * 0.25, rng, i === 2 ? [0.74, 0.6, 1.0] : ccol, Math.cos(a), Math.sin(a), spots);
    addSolidCircle(x, z, 0.45, baseY - 0.3, baseY + 1.4, 'crystal');
  }
  // crystal clusters by pool back
  for (let i = 0; i < 2; i++) {
    const a = Math.atan2(-dirZ, -dirX) + (i ? 0.6 : -0.6);
    const x = Pc.x + Math.cos(a) * 3.9, z = Pc.z + Math.sin(a) * 3.9;
    addCrystalCluster(mb, x, baseY + 0.12, z, 0.5, rng, i ? ccol : [0.72, 0.62, 1.0], Math.cos(a), Math.sin(a), spots);
  }
  // crystals outside by entrance
  for (const side of [-1, 1]) {
    const a = doorAng + side * 0.55;
    const rr = 10.9;
    const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
    addCrystalCluster(mb, x, isl.topFn(x, z) + 0.02, z, 0.6, rng, ccol, Math.cos(a), Math.sin(a), spots);
    addSolidCircle(x, z, 0.5, baseY - 0.3, baseY + 1.5, 'crystal');
  }
  // rubble rocks around entrance
  for (let i = 0; i < 8; i++) {
    const a = doorAng + (rng() < 0.5 ? -1 : 1) * (0.42 + rng() * 0.55);
    const rr = 10.0 + rng() * 1.2;
    const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr, r = 0.5 + rng() * 0.55;
    mb.rock(x, isl.topFn(x, z) + r * 0.3, z, r, r * 0.75, r, rng() * 99, TILE.ROCK, [0.8, 0.78, 0.74], { jitter: 0.4 });
  }
  // ---- collision: outer ring, interior ring, tunnel walls ----
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * TAU;
    if (Math.abs(wrapAngle(a - doorAng)) < 0.34) continue;
    addSolidCircle(cx + Math.cos(a) * 9.75, cz + Math.sin(a) * 9.75, 1.15, baseY - 1.5, baseY + 10.5, 'caveRock');
  }
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * TAU;
    if (Math.abs(wrapAngle(a - doorAng)) < 0.46) continue;
    addSolidCircle(Rm.x + Math.cos(a) * 6.55, Rm.z + Math.sin(a) * 6.55, 1.15, baseY - 1, baseY + 6, 'caveWall');
  }
  for (const side of [-1, 1]) {
    for (let s = 0; s < 2; s++) {
      const d = 7.0 + s * 2.0;
      const px = Rm.x + dirX * d + sx * side * 3.0, pz = Rm.z + dirZ * d + sz * side * 3.0;
      addSolidBox(px, pz, 0.7, 1.25, dirR, baseY - 1, baseY + 5, 'caveTunnel');
    }
  }
  addKeepOut(isl, cx, cz, 12.2);

  const poolLight = { x: Pc.x, y: baseY + 1.6, z: Pc.z, r: 14.5, col: [0.28, 0.9, 1.0] };
  return {
    center: [cx, baseY, cz], room: Rm, pool: Pc, doorAng, dir: [dirX, dirZ], light: poolLight,
    treasure: [Pc.x, baseY + 1.75, Pc.z], crystalSpots: spots, poolY: baseY + 0.135
  };
}

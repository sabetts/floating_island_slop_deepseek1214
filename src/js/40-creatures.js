// ---------------------------------------------------------------------------
// Creatures: birds, butterflies, sheep, ghosts
// ---------------------------------------------------------------------------
World.birdFlocks = [];
World.butterflies = [];
World.sheep = [];
World.ghosts = [];
World.creatureMeshes = {};

function initBirds() {
  const flocks = [
    { cx: 0, cy: 15, cz: -2, rMin: 18, rMax: 33, n: 10, seed: 11 },
    { cx: 46, cy: 15, cz: -22, rMin: 10, rMax: 22, n: 6, seed: 12 },
    { cx: -44, cy: 16, cz: -28, rMin: 10, rMax: 22, n: 6, seed: 13 },
    { cx: 42, cy: 12, cz: 32, rMin: 11, rMax: 21, n: 5, seed: 14 },
    { cx: 0, cy: 16, cz: 44, rMin: 20, rMax: 34, n: 5, seed: 15 }
  ];
  for (const f of flocks) {
    const rng = makeRng(f.seed * 97);
    const birds = [];
    for (let i = 0; i < f.n; i++) {
      birds.push({
        r: lerp(f.rMin, f.rMax, rng()), a0: rng() * TAU, spd: (0.16 + rng() * 0.15) * (rng() < 0.5 ? 1 : -1),
        hAmp: 1.4 + rng() * 3.6, hFreq: 0.12 + rng() * 0.25, ph: rng() * TAU,
        flapFreq: 5.5 + rng() * 3.5, size: 0.72 + rng() * 0.5,
        col: rng() < 0.3 ? [0.97, 0.95, 0.9] : (rng() < 0.6 ? [0.36, 0.34, 0.4] : [0.66, 0.52, 0.4]),
        wob: rng() * TAU
      });
    }
    World.birdFlocks.push({ cx: f.cx, cy: f.cy, cz: f.cz, birds });
  }
}

function buildBirdsDynamic(mb, time) {
  for (const f of World.birdFlocks) {
    for (const b of f.birds) {
      const ang = b.a0 + b.spd * time;
      const rad = b.r + Math.sin(time * 0.3 + b.wob) * 2.2;
      const x = f.cx + Math.cos(ang) * rad, z = f.cz + Math.sin(ang) * rad * 0.85;
      const y = f.cy + Math.sin(time * b.hFreq + b.ph) * b.hAmp;
      let hx = -Math.sin(ang) * Math.sign(b.spd), hz = Math.cos(ang) * Math.sign(b.spd) * 0.85;
      const hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
      const s = b.size, c = b.col;
      const nx = -hz, nz = hx;
      const fx = x + hx * 0.6 * s, fz = z + hz * 0.6 * s;
      const bx = x - hx * 0.5 * s, bz = z - hz * 0.5 * s;
      const wingY = (Math.sin(time * b.flapFreq + b.ph) * 0.55 + 0.1) * s;
      const pF = [fx, y, fz], pB = [bx, y + 0.05 * s, bz];
      const pL = [x + nx * 0.22 * s, y + 0.09 * s, z + nz * 0.22 * s];
      const pR = [x - nx * 0.22 * s, y + 0.09 * s, z - nz * 0.22 * s];
      mb.tri(pB, pF, pL, c, TILE.PLASTER, { doubleSided: true, uvScale: 1, emit: 0.06 });
      mb.tri(pB, pR, pF, tint(c, 0.85), TILE.PLASTER, { doubleSided: true, uvScale: 1, emit: 0.06 });
      for (const side of [1, -1]) {
        const tip = [x + nx * side * 1.3 * s, y + wingY + 0.06 * s, z + nz * side * 1.3 * s];
        const mid = [x + nx * side * 0.5 * s, y + 0.07 * s, z + nz * side * 0.5 * s];
        const fr = [x + nx * side * 0.28 * s + hx * 0.28 * s, y + 0.05 * s, z + nz * side * 0.28 * s + hz * 0.28 * s];
        const bk = [x + nx * side * 0.28 * s - hx * 0.38 * s, y + 0.05 * s, z + nz * side * 0.28 * s - hz * 0.38 * s];
        const wc = tint(c, side > 0 ? 1.06 : 0.92);
        mb.tri(bk, fr, tip, wc, TILE.PLASTER, { doubleSided: true, uvScale: 1, emit: 0.05 });
        mb.tri(bk, tip, mid, tint(wc, 0.9), TILE.PLASTER, { doubleSided: true, uvScale: 1, emit: 0.05 });
      }
    }
  }
}

function initButterflies(mainIsl, templeIsl, caveIsl) {
  const rng = makeRng(4242);
  const anchors = [];
  const add = (isl, x, z) => { if (Math.hypot(x - isl.x, z - isl.z) < isl.r * 0.92) anchors.push([x, isl.topFn(x, z), z]); };
  // main meadow anchors
  for (const p of [[10, 4], [-11, 5], [13, 15], [-8, 20], [3, -19], [12, -1], [-22, 2], [6, 10]]) add(mainIsl, p[0], p[1]);
  // temple garden
  for (const p of [[-56, -29], [-40, -28], [-55, -41], [-41, -42], [-48, -24]]) add(templeIsl, p[0], p[1]);
  // cave isle outer
  for (const p of [[36, 29], [55, 42], [38, 44], [56, 28]]) add(caveIsl, p[0], p[1]);
  const cols = [[1.28, 0.86, 0.18], [1.2, 0.42, 0.7], [0.42, 0.78, 1.28], [1.25, 0.55, 0.18], [0.62, 0.9, 1.2], [1.25, 0.3, 0.28]];
  for (const a of anchors) {
    const n = 1 + Math.floor(rng() * 2);
    for (let k = 0; k < n; k++) {
      World.butterflies.push({
        ax: a[0] + (rng() - 0.5) * 2.5, ay: a[1], az: a[2] + (rng() - 0.5) * 2.5,
        r: 1.4 + rng() * 2.2, spX: 0.5 + rng() * 0.6, spZ: 0.45 + rng() * 0.6, spY: 0.9 + rng() * 0.9,
        ph: rng() * TAU, flap: 11 + rng() * 6, size: 0.55 + rng() * 0.4,
        col: cols[Math.floor(rng() * cols.length)]
      });
    }
  }
}

function butterflyPos(b, t) {
  const x = b.ax + Math.sin(t * b.spX + b.ph) * b.r + Math.sin(t * b.spX * 2.3 + b.ph * 1.7) * b.r * 0.35;
  const z = b.az + Math.cos(t * b.spZ + b.ph * 0.7) * b.r * 0.85 + Math.sin(t * b.spZ * 2.1 + b.ph) * b.r * 0.3;
  const y = b.ay + 0.85 + Math.sin(t * b.spY + b.ph) * 0.5;
  return [x, y, z];
}
function buildButterfliesDynamic(mb, time) {
  for (const b of World.butterflies) {
    const p = butterflyPos(b, time);
    const p2 = butterflyPos(b, time + 0.06);
    let hx = p2[0] - p[0], hz = p2[2] - p[2];
    const hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
    const nx = -hz, nz = hx, s = b.size;
    const flap = Math.sin(time * b.flap + b.ph);
    const lift = 0.45 * Math.abs(flap) + 0.25;
    for (const side of [1, -1]) {
      const tip = [p[0] + nx * side * 0.42 * s, p[1] + flap * 0.28 * s, p[2] + nz * side * 0.42 * s];
      const f1 = [p[0] + hx * 0.2 * s, p[1], p[2] + hz * 0.2 * s];
      const f2 = [p[0] - hx * 0.22 * s, p[1], p[2] - hz * 0.22 * s];
      const wc = tint(b.col, side > 0 ? 1.0 : 0.82);
      mb.tri(f2, f1, tip, wc, TILE.PLASTER, { doubleSided: true, uvScale: 1, emit: 0.24 });
      mb.tri(f2, tip, [p[0] + nx * side * 0.16 * s - hx * 0.12 * s, p[1] + lift * 0.2 * s, p[2] + nz * side * 0.16 * s - hz * 0.12 * s], tint(wc, 0.78), TILE.PLASTER, { doubleSided: true, uvScale: 1, emit: 0.24 });
    }
    // tiny body
    mb.tri([p[0] + hx * 0.22 * s, p[1], p[2] + hz * 0.22 * s], [p[0] - hx * 0.25 * s, p[1] + 0.02, p[2] - hz * 0.25 * s], [p[0], p[1] + 0.12 * s, p[2]], [0.18, 0.14, 0.12], TILE.DARKROCK, { doubleSided: true });
  }
}

function initSheep(mainIsl, templeIsl) {
  const rng = makeRng(7771);
  const spots = [];
  // pasture spots on the main island
  const cand = [[12, 0], [-20, 4], [-3, 19], [24, -2], [-10, -20], [2, -8], [9, -15], [14, -5], [-11, 19], [26, 10], [13, 9], [-25, 15], [7, 19]];
  for (const c of cand) {
    if (spots.length >= 6) break;
    if (Math.hypot(c[0], c[1]) > mainIsl.r * 0.9) continue;
    if (!keepOutFree(mainIsl, c[0], c[1], 0.8)) continue;
    let close = false;
    for (const s of spots) if (Math.hypot(s[1] - c[0], s[2] - c[1]) < 2.4) close = true;
    if (close) continue;
    spots.push([mainIsl, c[0], c[1]]);
  }
  // a couple at the temple meadow edge
  for (const c of [[-62.0, -32.5], [-34.2, -36.2], [-58.5, -22.0]]) {
    if (spots.length >= 8) break;
    if (Math.hypot(c[0] - templeIsl.x, c[1] - templeIsl.z) > templeIsl.r * 0.93) continue;
    if (!keepOutFree(templeIsl, c[0], c[1], 0.1)) continue;
    spots.push([templeIsl, c[0], c[1]]);
  }
  for (const s of spots) {
    const isl = s[0], x = s[1], z = s[2];
    World.sheep.push({
      isl, home: [x, z], x, z, y: isl.topFn(x, z), angle: rng() * TAU, target: null,
      timer: 1 + rng() * 3, speed: 0.45 + rng() * 0.25, scale: 0.82 + rng() * 0.3, hop: 0, hopV: 0,
      phase: rng() * TAU, bleatT: 5 + rng() * 10, graze: 0, yoff: 0, roam: 3.2 + rng() * 1.8
    });
  }
}

function buildSheepMesh() {
  const mb = new MeshBuilder();
  const wool = [1.0, 0.98, 0.93], dark = [0.42, 0.37, 0.36];
  mb.sphere(0, 0.82, 0, 0.55, 0.44, 0.76, 9, 6, TILE.PLASTER, wool, { uvScale: 0.9 });
  for (const o of [[-0.32, 0.95, 0.25], [0.3, 0.98, -0.15], [0, 1.09, -0.38], [0.12, 0.9, 0.45], [-0.15, 0.9, -0.5]]) mb.sphere(o[0], o[1], o[2], 0.3, 0.26, 0.3, 7, 5, TILE.PLASTER, tint(wool, 0.93), { uvScale: 0.7 });
  mb.sphere(0, 1.0, 0.76, 0.23, 0.26, 0.3, 8, 6, TILE.DARKROCK, dark, { uvScale: 0.8 });
  mb.sphere(0, 1.13, 0.67, 0.2, 0.18, 0.19, 7, 5, TILE.PLASTER, wool, { uvScale: 0.7 });
  mb.sphere(-0.25, 1.08, 0.73, 0.13, 0.07, 0.09, 6, 4, TILE.DARKROCK, dark, { uvScale: 0.6 });
  mb.sphere(0.25, 1.08, 0.73, 0.13, 0.07, 0.09, 6, 4, TILE.DARKROCK, dark, { uvScale: 0.6 });
  for (const lx of [-0.27, 0.27]) for (const lz of [-0.42, 0.44]) mb.box(lx, 0.3, lz, 0.14, 0.62, 0.14, TILE.DARKROCK, tint(dark, 0.82), { uvScale: 0.6 });
  mb.sphere(0, 0.95, -0.74, 0.15, 0.15, 0.2, 6, 4, TILE.PLASTER, wool, { uvScale: 0.6 });
  return uploadMesh(mb);
}

function buildGhostMesh() {
  const mb = new MeshBuilder();
  const col = [0.78, 0.98, 0.96];
  mb.lathe(0, 0, 0, [[0.02, 0], [0.34, 0.16], [0.46, 0.45], [0.4, 0.82], [0.32, 1.1], [0.3, 1.28], [0.24, 1.4]], 10, TILE.PLASTER, col, { emit: 0.42, uvScale: 1.2 });
  mb.sphere(0, 1.44, 0, 0.28, 0.27, 0.26, 10, 7, TILE.PLASTER, tint(col, 1.05), { emit: 0.45, uvScale: 1.0 });
  // hood/wisps: trailing smaller blobs
  for (let i = 0; i < 3; i++) mb.rock((i - 1) * 0.26, 0.08 + i * 0.03, -0.22 - i * 0.12, 0.2, 0.14, 0.22, 3 + i, TILE.PLASTER, tint(col, 0.72), { emit: 0.3, jitter: 0.3 });
  // eyes
  mb.box(-0.1, 1.48, 0.24, 0.075, 0.11, 0.05, TILE.DARKROCK, [0.06, 0.08, 0.1], { shade: false });
  mb.box(0.1, 1.48, 0.24, 0.075, 0.11, 0.05, TILE.DARKROCK, [0.06, 0.08, 0.1], { shade: false });
  return uploadMesh(mb);
}

function initGhosts(cryptInfo, isl) {
  for (const a of cryptInfo.ghostAnchors) {
    World.ghosts.push({ ax: a.x, ay: a.y, az: a.z, r: a.r, s: a.s, spd: 0.35 + (a.s * 0.4), ph: Math.random() * TAU });
  }
  // one extra wandering ghost near the gate
  World.ghosts.push({ ax: 0, ay: isl.topFn(0, 74) + 1.9, az: 74, r: 5.5, s: 0.4, spd: 0.3, ph: 1.3 });
}

function initCreatureMeshes() {
  World.creatureMeshes.sheep = buildSheepMesh();
  World.creatureMeshes.ghost = buildGhostMesh();
  World.creatureMeshes.birdsDyn = makeDynamicMesh(4000, 12000);
  World.creatureMeshes.butterDyn = makeDynamicMesh(2500, 6000);
}
function updateSheep(dt, time, player) {
  for (const s of World.sheep) {
    s.timer -= dt;
    s.bleatT -= dt;
    if (s.timer <= 0) {
      if (s.target && Math.random() < 0.5) { s.target = null; s.graze = 1.4 + Math.random() * 2.6; s.timer = s.graze; }
      else {
        const a = Math.random() * TAU, r = Math.random() * s.roam;
        let tx = s.home[0] + Math.cos(a) * r, tz = s.home[1] + Math.sin(a) * r;
        if (keepOutFree(s.isl, tx, tz, 0.8)) s.target = [tx, tz];
        s.timer = 2 + Math.random() * 3;
      }
    }
    let moving = false;
    if (s.target) {
      const dx = s.target[0] - s.x, dz = s.target[1] - s.z, d = Math.hypot(dx, dz);
      if (d > 0.15) {
        const step = Math.min(d, s.speed * dt);
        s.x += dx / d * step; s.z += dz / d * step;
        s.angle = angleLerp(s.angle, Math.atan2(dx, dz), Math.min(1, dt * 5));
        moving = true;
      } else s.target = null;
    }
    const gy = s.isl.topFn(s.x, s.z);
    // hop occasionally
    if (s.hop > 0 || s.hopV > 0) { s.hopV -= 14 * dt; s.hop += s.hopV * dt; if (s.hop <= 0) { s.hop = 0; s.hopV = 0; } }
    else if (moving && Math.random() < dt * 1.2) { s.hopV = 2.6; }
    s.y = gy;
    const distP = Math.hypot(player.x - s.x, player.z - s.z);
    if (s.bleatT <= 0) { s.bleatT = 9 + Math.random() * 14; if (distP < 16 && AudioSys.started) AudioSys.sheep(); }
  }
}

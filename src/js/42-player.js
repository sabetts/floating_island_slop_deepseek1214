// ---------------------------------------------------------------------------
// Player controller, camera, procedural character model
// ---------------------------------------------------------------------------
function approach(v, t, d) { return v < t ? Math.min(t, v + d) : Math.max(t, v - d); }

const Player = {
  pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 },
  grounded: false, jumpsUsed: 0, gliding: false, gliderT: 0, coyote: 0,
  facing: 0, camYaw: 0, camPitch: -0.2, camDist: 7.4, firstPerson: false,
  camPos: { x: 0, y: 0, z: 0 }, camLook: { x: 0, y: 0, z: 0 }, camFov: 60,
  walkPhase: 0, speed: 0, lastSolid: { x: 0, y: 0, z: 0 }, respawnFlash: 0, stepDist: 0,
  landing: 0, bank: 0, initialized: false, glideTime: 0, jumpPressT: 0, sprinting: false,
  view: null, proj: null, vp: null, invVP: null
};

function initPlayer(spawn) {
  Player.pos.x = spawn.x; Player.pos.y = spawn.y; Player.pos.z = spawn.z;
  Player.lastSolid.x = spawn.x; Player.lastSolid.y = spawn.y; Player.lastSolid.z = spawn.z;
  Player.camYaw = spawn.yaw; Player.camPitch = -0.18; Player.facing = spawn.yaw + PI;
  Player.vel.x = Player.vel.y = Player.vel.z = 0;
  Player.camPos.x = spawn.x; Player.camPos.y = spawn.y + 3; Player.camPos.z = spawn.z + 7;
  Player.camLook.x = spawn.x; Player.camLook.y = spawn.y + 1.4; Player.camLook.z = spawn.z;
  Player.grounded = true; Player.jumpsUsed = 0; Player.gliding = false; Player.gliderT = 0;
  Player.initialized = true;
}

function cameraForward(yaw, pitch) {
  const cp = Math.cos(pitch);
  return { x: Math.sin(yaw) * cp, y: Math.sin(pitch), z: -Math.cos(yaw) * cp };
}

function respawnPlayer() {
  const ls = Player.lastSolid;
  const old = { x: Player.pos.x, y: Player.pos.y, z: Player.pos.z };
  Player.pos.x = ls.x; Player.pos.y = ls.y + 0.06; Player.pos.z = ls.z;
  Player.vel.x = 0; Player.vel.y = 0; Player.vel.z = 0;
  Player.grounded = false; Player.coyote = 0.12; Player.jumpsUsed = 1; Player.gliding = false;
  Player.respawnFlash = 1;
  AudioSys.respawn();
  if (typeof FX !== 'undefined' && FX) {
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * TAU, sp = 1.5 + Math.random() * 3;
      FX.spawn({ x: ls.x, y: ls.y + 0.9 + Math.random() * 0.8, z: ls.z, vx: Math.cos(a) * sp, vy: 1 + Math.random() * 2.5, vz: Math.sin(a) * sp, life: 0.7 + Math.random() * 0.5, size: 0.28 + Math.random() * 0.2, r: 1.0, g: 0.9, b: 0.6, sprite: 0, add: true, drag: 2.5, fadePow: 1.5 });
    }
  }
}

function pointInSolidAt(x, y, z, pad) {
  for (let i = 0; i < World.solids.length; i++) {
    const s = World.solids[i];
    if (s.enabled && !s.enabled()) continue;
    if (y < s.y0 - pad || y > s.y1 + pad) continue;
    if (s.type === 'circle') {
      const dx = x - s.x, dz = z - s.z, rr = s.r + pad;
      if (dx * dx + dz * dz < rr * rr) return true;
    } else {
      const c = Math.cos(s.rot || 0), sn = Math.sin(s.rot || 0);
      const dx = x - s.x, dz = z - s.z;
      const lx = c * dx - sn * dz, lz = sn * dx + c * dz;
      if (Math.abs(lx) < s.hx + pad && Math.abs(lz) < s.hz + pad) return true;
    }
  }
  return false;
}
function cameraClearDistance(tx, ty, tz, dx, dy, dz, maxDist) {
  const steps = 24;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = tx + dx * maxDist * t, y = ty + dy * maxDist * t, z = tz + dz * maxDist * t;
    let blocked = pointInSolidAt(x, y, z, 0.24);
    if (!blocked) { const g = groundAt(x, z, y + 0.3); if (g > -1e8 && y < g + 0.3) blocked = true; }
    if (blocked) return Math.max(0.35, maxDist * (i - 1) / steps - 0.12);
  }
  return maxDist;
}

function updatePlayer(dt, inp) {
  const P = Player, pos = P.pos, vel = P.vel;
  // ---------------- camera look ----------------
  P.camYaw += inp.mouseDX * 0.0022;
  P.camPitch = clamp(P.camPitch - inp.mouseDY * 0.0019, P.firstPerson ? -1.45 : -1.1, P.firstPerson ? 1.45 : 0.62);
  if (inp.wheel) P.camDist = clamp(P.camDist + inp.wheel * 0.004, 3.6, 13);

  // ---------------- movement input relative to camera ----------------
  let ix = inp.moveX, iz = inp.moveZ;
  const il = Math.hypot(ix, iz);
  if (il > 1) { ix /= il; iz /= il; }
  const fx = Math.sin(P.camYaw), fz = -Math.cos(P.camYaw);
  const rx = Math.cos(P.camYaw), rz = Math.sin(P.camYaw);
  const wishX = fx * iz + rx * ix, wishZ = fz * iz + rz * ix;
  const hasInput = il > 0.01;

  // ---------------- jump / double jump / glider ----------------
  if (inp.jumpPressed) {
    if (P.grounded || P.coyote > 0) {
      vel.y = 10.4; P.grounded = false; P.coyote = 0; P.jumpsUsed = 1;
      AudioSys.jump();
      spawnJumpFx(0.55);
    } else if (P.jumpsUsed < 2) {
      vel.y = 9.9; P.jumpsUsed = 2; P.glideTime = 0;
      AudioSys.doubleJump();
      spawnDoubleJumpFx();
    }
  }

  const wantGlide = !P.grounded && inp.jumpHeld && P.jumpsUsed >= 2 && vel.y < 1.6;
  if (wantGlide && !P.gliding) {
    P.gliding = true; P.glideTime = 0;
    spawnGliderOpenFx();
  } else if (!wantGlide && P.gliding) {
    P.gliding = false;
  }

  // ---------------- horizontal velocity ----------------
  const sprinting = !!inp.sprint;
  const maxSpd = P.grounded ? (sprinting ? 11.0 : 7.6) : (P.gliding ? 10.4 : (sprinting ? 9.2 : 7.3));
  const accel = P.grounded ? (sprinting ? 76 : 58) : (P.gliding ? 15 : 22);
  P.sprinting = sprinting;
  if (hasInput) {
    vel.x = approach(vel.x, wishX * maxSpd, accel * dt);
    vel.z = approach(vel.z, wishZ * maxSpd, accel * dt);
  } else if (P.grounded) {
    const sp = Math.hypot(vel.x, vel.z);
    const ns = Math.max(0, sp - 42 * dt);
    if (sp > 1e-4) { vel.x *= ns / sp; vel.z *= ns / sp; }
  } else {
    const k = Math.exp(-0.35 * dt); vel.x *= k; vel.z *= k;
  }

  // ---------------- vertical velocity ----------------
  if (P.grounded) {
    vel.y = 0;
  } else if (P.gliding) {
    P.glideTime += dt;
    if (vel.y > -2.3) { vel.y -= 13 * dt; if (vel.y < -2.3) vel.y = -2.3; }
    else vel.y = approach(vel.y, -2.3, 38 * dt);
  } else {
    vel.y -= 21 * dt;
    if (vel.y < -34) vel.y = -34;
  }

  // ---------------- integrate horizontal + solids ----------------
  pos.x += vel.x * dt; pos.z += vel.z * dt;
  resolveSolids(pos, 0.42);

  // ---------------- ground / vertical integration ----------------
  if (P.grounded) {
    const g = groundAt(pos.x, pos.z, pos.y + 0.56);
    if (g > -1e8 && g >= pos.y - 0.62) {
      pos.y = g; vel.y = 0; P.jumpsUsed = 0; P.coyote = 0.12;
      P.lastSolid.x = pos.x; P.lastSolid.y = pos.y; P.lastSolid.z = pos.z;
    } else {
      P.grounded = false; P.coyote = 0.12; if (P.jumpsUsed < 1) P.jumpsUsed = 1;
    }
  } else {
    P.coyote = Math.max(0, P.coyote - dt);
    const prevY = pos.y;
    pos.y += vel.y * dt;
    const g = groundAt(pos.x, pos.z, prevY + 0.22);
    if (vel.y <= 0 && g > -1e8 && pos.y <= g) {
      const impact = -vel.y;
      pos.y = g; vel.y = 0; P.grounded = true; P.jumpsUsed = 0; P.coyote = 0.12;
      if (P.gliding) { P.gliding = false; }
      P.lastSolid.x = pos.x; P.lastSolid.y = pos.y; P.lastSolid.z = pos.z;
      if (impact > 3.5) {
        P.landing = Math.min(1, impact / 17);
        AudioSys.land(impact / 15);
        spawnLandFx(Math.min(1, impact / 16));
      }
    }
  }
  // respawn fall check
  if (pos.y < -46) respawnPlayer();
  else if (!isFinite(pos.x) || !isFinite(pos.z) || !isFinite(pos.y)) respawnPlayer();

  // ---------------- facing & animation state ----------------
  const hs = Math.hypot(vel.x, vel.z);
  P.speed = hs;
  let targetFacing = P.facing;
  if (P.firstPerson) targetFacing = Math.atan2(fx, fz);
  else if (hs > 0.6) targetFacing = Math.atan2(vel.x, vel.z);
  P.facing = angleLerp(P.facing, targetFacing, 1 - Math.exp(-13 * dt));
  P.gliderT = damp(P.gliderT, P.gliding ? 1 : 0, P.gliding ? 13 : 9, dt);
  P.landing = Math.max(0, P.landing - dt * 4.2);
  P.respawnFlash = Math.max(0, P.respawnFlash - dt * 1.8);
  P.bank = damp(P.bank, clamp(ix * -0.35, -0.35, 0.35), 6, dt);
  if (P.grounded && hs > 0.8) {
    P.walkPhase += dt * (3.4 + hs * 1.25);
    P.stepDist += hs * dt;
    if (P.stepDist > 2.05) {
      P.stepDist = 0;
      AudioSys.step(surfaceAt(pos.x, pos.z, pos.y));
      spawnStepDust();
    }
  } else if (P.grounded) {
    P.stepDist = Math.min(P.stepDist, 1.8);
    P.walkPhase = damp(P.walkPhase, Math.round(P.walkPhase / PI) * PI, 8, dt);
  }

  // ---------------- camera ----------------
  const f = cameraForward(P.camYaw, P.camPitch);
  P.camFov = damp(P.camFov, 61 + (P.gliding ? 9 : 0) + (P.grounded ? 0 : 1.5) + (P.sprinting && P.grounded ? 2.5 : 0), 5, dt);
  if (P.firstPerson) {
    P.camPos.x = pos.x; P.camPos.y = pos.y + 1.62; P.camPos.z = pos.z;
    P.camLook.x = pos.x + f.x * 10; P.camLook.y = pos.y + 1.62 + f.y * 10; P.camLook.z = pos.z + f.z * 10;
  } else {
    const tx = pos.x, ty = pos.y + 1.45, tz = pos.z;
    // desired offset from target to camera
    let ox = -f.x * P.camDist, oy = -f.y * P.camDist + 0.35, oz = -f.z * P.camDist;
    const olen = Math.hypot(ox, oy, oz) || 1;
    const clear = cameraClearDistance(tx, ty, tz, ox / olen, oy / olen, oz / olen, olen);
    const sc = clear / olen;
    let dx = tx + ox * sc, dy = ty + oy * sc, dz = tz + oz * sc;
    const gc = groundAt(dx, dz, dy + 0.5);
    if (gc > -1e8 && dy < gc + 0.5) dy = gc + 0.5;
    const curDist = Math.hypot(P.camPos.x - tx, P.camPos.y - ty, P.camPos.z - tz);
    const pulling = clear < curDist - 0.05;
    const k = 1 - Math.exp(-(pulling ? 30 : 14) * dt), ky = 1 - Math.exp(-(pulling ? 26 : 11) * dt);
    P.camPos.x += (dx - P.camPos.x) * k;
    P.camPos.y += (dy - P.camPos.y) * ky;
    P.camPos.z += (dz - P.camPos.z) * k;
    const kl = 1 - Math.exp(-20 * dt);
    P.camLook.x += (tx - P.camLook.x) * kl;
    P.camLook.y += (ty - P.camLook.y) * kl;
    P.camLook.z += (tz - P.camLook.z) * kl;
  }
  P.view = m4lookAt([P.camPos.x, P.camPos.y, P.camPos.z], [P.camLook.x, P.camLook.y, P.camLook.z], [0, 1, 0]);
  P.proj = m4perspective(P.camFov * PI / 180, R.W / R.H, 0.12, 780);
  P.vp = m4mul(P.proj, P.view);
  P.invVP = m4invert(P.vp);
}

function spawnJumpFx(strength) {
  if (typeof FX === 'undefined' || !FX) return;
  const p = Player.pos;
  for (let i = 0; i < 7; i++) {
    const a = Math.random() * TAU, sp = 0.6 + Math.random() * 1.2;
    FX.spawn({ x: p.x + Math.cos(a) * 0.3, y: p.y + 0.08, z: p.z + Math.sin(a) * 0.3, vx: Math.cos(a) * sp, vy: 0.25 + Math.random() * 0.4, vz: Math.sin(a) * sp, life: 0.45 + Math.random() * 0.25, size: 0.25 + Math.random() * 0.2, r: 0.92, g: 0.9, b: 0.82, a: 0.4, sprite: 1, add: false, drag: 3, grow: 1.2 });
  }
}
function spawnDoubleJumpFx() {
  if (typeof FX === 'undefined' || !FX) return;
  const p = Player.pos;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU, sp = 2.4 + Math.random() * 0.8;
    FX.spawn({ x: p.x + Math.cos(a) * 0.2, y: p.y + 0.25, z: p.z + Math.sin(a) * 0.2, vx: Math.cos(a) * sp, vy: 0.4 + Math.random() * 0.6, vz: Math.sin(a) * sp, life: 0.45 + Math.random() * 0.25, size: 0.28 + Math.random() * 0.18, r: 1.05, g: 0.92, b: 0.62, sprite: 2, add: true, drag: 4 });
  }
  FX.spawn({ x: p.x, y: p.y + 0.5, z: p.z, life: 0.3, size: 1.8, r: 1.0, g: 0.9, b: 0.65, a: 0.6, sprite: 0, add: true, grow: 1.4, fadePow: 1.8, custom: false, vx: 0, vy: 0, vz: 0 });
}
function spawnGliderOpenFx() {
  if (typeof FX === 'undefined' || !FX) return;
  const p = Player.pos;
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1;
    FX.spawn({ x: p.x, y: p.y + 1.2, z: p.z, vx: side * (1.5 + Math.random() * 1.5), vy: 0.3, vz: (Math.random() - 0.5) * 1.2, life: 0.4 + Math.random() * 0.3, size: 0.3 + Math.random() * 0.2, r: 1.0, g: 0.88, b: 0.6, sprite: 2, add: true, drag: 3.5 });
  }
}
function spawnLandFx(s) {
  if (typeof FX === 'undefined' || !FX) return;
  const p = Player.pos;
  const n = Math.floor(4 + s * 12);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, sp = 0.8 + Math.random() * 1.8 * (0.5 + s);
    FX.spawn({ x: p.x + Math.cos(a) * 0.25, y: p.y + 0.07, z: p.z + Math.sin(a) * 0.25, vx: Math.cos(a) * sp, vy: 0.15 + Math.random() * 0.5, vz: Math.sin(a) * sp, life: 0.5 + Math.random() * 0.4, size: 0.3 + Math.random() * 0.3, r: 0.9, g: 0.88, b: 0.82, a: 0.38, sprite: 1, add: false, drag: 3.2, grow: 1.3 });
  }
}
function spawnStepDust() {
  if (typeof FX === 'undefined' || !FX) return;
  const p = Player.pos;
  if (Math.random() < 0.6) FX.spawn({ x: p.x + (Math.random() - 0.5) * 0.3, y: p.y + 0.06, z: p.z + (Math.random() - 0.5) * 0.3, vx: (Math.random() - 0.5) * 0.4, vy: 0.25 + Math.random() * 0.2, vz: (Math.random() - 0.5) * 0.4, life: 0.55, size: 0.22 + Math.random() * 0.12, r: 0.9, g: 0.88, b: 0.82, a: 0.3, sprite: 1, add: false, drag: 1.5, grow: 1.2 });
}

// ------------------------- character model parts ---------------------------
function buildPlayerPart(builder) {
  const mb = new MeshBuilder();
  builder(mb);
  return uploadMesh(mb);
}
function initPlayerModel() {
  const red = [1.02, 0.34, 0.27], darkRed = [0.82, 0.27, 0.24], gold = [1.15, 0.9, 0.48], skin = [1.08, 0.88, 0.74],
    leather = [0.62, 0.46, 0.36], pants = [0.45, 0.42, 0.52], boot = [0.42, 0.3, 0.26], wool = [1.06, 0.99, 0.9];
  const M = {};
  M.torso = buildPlayerPart(mb => {
    mb.lathe(0, -0.38, 0, [[0.37, 0], [0.33, 0.12], [0.27, 0.42], [0.29, 0.72], [0.35, 0.86], [0.3, 0.96], [0.12, 1.02]], 12, TILE.PLASTER, red, { uvScale: 1.15 });
    // belt
    mb.lathe(0, 0.0, 0, [[0.29, 0], [0.315, 0.03], [0.3, 0.1]], 12, TILE.PLASTER, leather, { uvScale: 0.8 });
    mb.sphere(0, 0.07, 0.3, 0.1, 0.1, 0.05, 6, 4, TILE.GOLD, gold, { emit: 0.25, uvScale: 0.7 });
    // shoulder mantle
    mb.sphere(0, 0.5, -0.01, 0.34, 0.17, 0.31, 10, 6, TILE.PLASTER, darkRed, { uvScale: 0.9 });
    // chest emblem
    mb.sphere(0, 0.34, 0.27, 0.075, 0.095, 0.04, 6, 4, TILE.GOLD, gold, { emit: 0.45 });
    // small satchel
    mb.box(-0.26, 0.05, -0.16, 0.2, 0.24, 0.16, TILE.WOOD, leather, { uvScale: 0.8, rotY: 0.3 });
  });
  M.head = buildPlayerPart(mb => {
    mb.sphere(0, 0.13, 0.04, 0.19, 0.205, 0.19, 10, 8, TILE.PLASTER, skin, { uvScale: 0.8 });
    mb.sphere(0, 0.17, -0.06, 0.245, 0.25, 0.235, 10, 8, TILE.PLASTER, red, { uvScale: 0.9 });
    mb.lathe(0.0, 0.06, 0.0, [[0.23, 0], [0.255, 0.05], [0.2, 0.06]], 10, TILE.PLASTER, darkRed, { uvScale: 0.8 });
    // hood tip
    mb.sphere(0, 0.32, -0.24, 0.13, 0.15, 0.18, 7, 5, TILE.PLASTER, red, { uvScale: 0.8 });
    // eyes + hair fringe
    mb.box(-0.072, 0.14, 0.215, 0.05, 0.065, 0.04, TILE.DARKROCK, [0.1, 0.09, 0.11], { shade: false });
    mb.box(0.072, 0.14, 0.215, 0.05, 0.065, 0.04, TILE.DARKROCK, [0.1, 0.09, 0.11], { shade: false });
    mb.box(0, 0.265, 0.17, 0.22, 0.06, 0.1, TILE.PLASTER, [0.52, 0.34, 0.2], { uvScale: 0.7, shade: false });
  });
  M.arm = buildPlayerPart(mb => {
    mb.lathe(0, -0.56, 0, [[0.075, 0], [0.095, 0.06], [0.105, 0.3], [0.12, 0.54], [0.125, 0.6], [0.08, 0.64]], 8, TILE.PLASTER, red, { uvScale: 0.9, caps: true });
    mb.lathe(0, -0.52, 0, [[0.1, 0], [0.115, 0.035], [0.1, 0.07]], 8, TILE.GOLD, gold, { uvScale: 0.7, emit: 0.12 });
    mb.sphere(0, -0.62, 0, 0.09, 0.1, 0.09, 7, 5, TILE.PLASTER, skin, { uvScale: 0.6 });
  });
  M.leg = buildPlayerPart(mb => {
    mb.lathe(0, -0.64, 0, [[0.085, 0], [0.1, 0.08], [0.115, 0.38], [0.13, 0.62], [0.12, 0.66]], 8, TILE.PLASTER, pants, { uvScale: 0.9, caps: true });
    mb.box(0, -0.76, 0.045, 0.18, 0.25, 0.3, TILE.PLASTER, boot, { uvScale: 0.8 });
    mb.box(0, -0.7, 0.03, 0.2, 0.1, 0.25, TILE.PLASTER, tint(boot, 1.25), { uvScale: 0.8 });
  });
  M.scarf = buildPlayerPart(mb => {
    const c1 = [1.2, 0.88, 0.32], c2 = [1.05, 0.76, 0.28];
    const N = 5;
    let prev = null;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const z = -0.14 - t * 1.05;
      const y = 0.085 * Math.sin(t * 6.2) - t * 0.32;
      const x = 0.11 * Math.sin(t * 4.2 + 0.5);
      const half = 0.115 * (1 - t * 0.4);
      const cur = { l: [x, y - half, z], r: [x, y + half, z] };
      if (prev) {
        mb.quad(prev.l, cur.l, cur.r, prev.r, i % 2 ? c1 : c2, TILE.PLASTER, { doubleSided: true, uvScale: 0.8, emit: 0.06 });
      }
      prev = cur;
    }
  });
  M.wings = buildPlayerPart(mb => {
    for (const s of [-1, 1]) {
      const rootF = [s * 0.14, 0.02, 0.02], rootB = [s * 0.16, -0.04, -0.58];
      const midF = [s * 1.05, 0.36, -0.08], midB = [s * 1.0, 0.14, -0.98];
      const tipF = [s * 2.2, 0.5, -0.58], tipB = [s * 2.02, 0.16, -1.28];
      const inner = tint(wool, 1.0), outer = tint(wool, 0.9);
      if (s > 0) {
        mb.quad(rootB, rootF, midF, midB, inner, TILE.PLASTER, { doubleSided: true, uvScale: 1.3, emit: 0.14 });
        mb.quad(midB, midF, tipF, tipB, outer, TILE.PLASTER, { doubleSided: true, uvScale: 1.3, emit: 0.14 });
      } else {
        mb.quad(rootF, rootB, midB, midF, inner, TILE.PLASTER, { doubleSided: true, uvScale: 1.3, emit: 0.14 });
        mb.quad(midF, midB, tipB, tipF, outer, TILE.PLASTER, { doubleSided: true, uvScale: 1.3, emit: 0.14 });
      }
      // spars
      beam3(mb, rootF, midF, 0.07, 0.07, TILE.WOOD, leather, { uvScale: 1, caps: false });
      beam3(mb, midF, tipF, 0.06, 0.06, TILE.WOOD, leather, { uvScale: 1, caps: false });
      beam3(mb, midB, tipB, 0.05, 0.05, TILE.GOLD, gold, { uvScale: 1, caps: false, emit: 0.25 });
      beam3(mb, rootB, midB, 0.06, 0.06, TILE.GOLD, gold, { uvScale: 1, caps: false, emit: 0.25 });
      beam3(mb, midB, tipB, 0.05, 0.05, TILE.GOLD, gold, { uvScale: 1, caps: false, emit: 0.25 });
      // wingtip ornament
      mb.sphere(tipF[0], tipF[1], tipF[2], 0.1, 0.1, 0.1, 6, 4, TILE.GOLD, gold, { emit: 0.6 });
    }
    // back mount
    mb.box(0, 0.02, -0.28, 0.34, 0.38, 0.2, TILE.WOOD, leather, { uvScale: 0.9 });
    mb.box(0, 0.02, -0.16, 0.2, 0.24, 0.08, TILE.GOLD, gold, { uvScale: 0.8, emit: 0.25 });
  });
  Player.parts = M;
  Player.partList = [
    { keys: ['torso'], cast: true }, { keys: ['leg', -1], cast: true }, { keys: ['leg', 1], cast: true },
    { keys: ['arm', -1], cast: true }, { keys: ['arm', 1], cast: true }, { keys: ['head'], cast: true },
    { keys: ['scarf'], cast: false }, { keys: ['wings'], cast: false }
  ];
}

// returns array of { mesh, matrix }
function getPlayerModelTransforms() {
  if (!Player.parts) return [];
  const P = Player, pos = P.pos;
  const out = [];
  const amp = P.grounded ? clamp(P.speed / 7.6, 0, 1.15) : 0;
  const sw = Math.sin(P.walkPhase) * 0.72 * amp;
  const sw2 = Math.sin(P.walkPhase + PI) * 0.72 * amp;
  const bob = P.grounded ? Math.abs(Math.sin(P.walkPhase)) * 0.055 * amp : 0;
  const crouch = P.landing * 0.2;
  const gl = P.gliderT;
  const base = m4mul(m4mul(m4translate(pos.x, pos.y + bob - crouch + gl * 0.32, pos.z), m4rotY(P.facing)), m4id());
  // torso lean
  let torsoRX = 0.05 * amp + (P.sprinting && P.grounded ? 0.1 : 0) + (P.grounded ? 0 : (P.gliding ? 0.62 : 0.14)) + P.landing * 0.25;
  let torsoRZ = gl * P.bank;
  const torsoM = m4mul(base, m4mul(m4translate(0, 0.92, 0), m4mul(m4rotX(torsoRX), m4rotZ(torsoRZ))));
  out.push({ mesh: P.parts.torso, matrix: torsoM, cast: true });
  // head
  const headPivot = m4mul(base, m4mul(m4translate(0, 1.5 + (P.grounded ? Math.abs(Math.sin(P.walkPhase)) * 0.018 * amp : 0), 0.02), m4mul(m4rotX(torsoRX * 0.35 - (P.gliding ? 0.32 : 0) + (P.firstPerson ? 0 : 0)), m4rotY(gl * P.bank * -0.4))));
  out.push({ mesh: P.parts.head, matrix: headPivot, cast: true });
  // legs
  let legL = sw, legR = sw2;
  if (!P.grounded) {
    if (P.gliding) { legL = -0.16 + Math.sin(P.glideTime * 3.1) * 0.05; legR = 0.2 + Math.sin(P.glideTime * 3.1 + 1) * 0.05; }
    else { legL = -0.5; legR = 0.38; }
  }
  const hipY = 0.92;
  out.push({ mesh: P.parts.leg, matrix: m4mul(m4mul(base, m4mul(m4translate(-0.145, hipY - crouch * 0.4, 0), m4rotX(legL))), m4id()), cast: true });
  out.push({ mesh: P.parts.leg, matrix: m4mul(m4mul(base, m4mul(m4translate(0.145, hipY - crouch * 0.4, 0), m4rotX(legR))), m4id()), cast: true });
  // arms
  let armLrx = -sw * 0.85, armRrx = -sw2 * 0.85, armLrz = -0.1, armRrz = 0.1;
  if (!P.grounded) {
    if (P.gliding) { armLrx = -0.5; armRrx = -0.5; armLrz = -2.05; armRrz = 2.05; }
    else if (P.jumpsUsed >= 2) { armLrx = -0.4; armRrx = -0.4; armLrz = -1.0; armRrz = 1.0; }
    else { armLrx = -0.35; armRrx = -0.35; armLrz = -0.55; armRrz = 0.55; }
  }
  const shY = 1.42, shX = 0.345;
  const armT = (sx, rzv, rxv) => m4mul(base, m4mul(m4translate(sx, shY, 0), m4mul(m4rotZ(rzv), m4rotX(rxv))));
  out.push({ mesh: P.parts.arm, matrix: armT(-shX, armLrz, armLrx), cast: true });
  out.push({ mesh: P.parts.arm, matrix: armT(shX, armRrz, armRrx), cast: true });
  // scarf
  const scarfM = m4mul(base, m4mul(m4translate(0, 1.5, -0.08), m4mul(m4rotX(-0.35 - amp * 0.25 - (P.gliding ? 0.5 : 0) + Math.sin(P.walkPhase * 1.0) * 0.08 * amp + (P.grounded ? 0 : -0.25)), m4rotY(Math.sin(clockTime * 3.2) * 0.16 + P.bank * -0.6))));
  out.push({ mesh: P.parts.scarf, matrix: scarfM, cast: false });
  // wings
  if (gl > 0.02) {
    const sc = 0.12 + 0.88 * gl;
    const wy = 0.5 + 1.36 + gl * 0.32 - 0.92; // adjusted: wings attach to torso back
    const wingM = m4mul(m4mul(m4translate(pos.x, pos.y + bob - crouch + gl * 0.32, pos.z), m4rotY(P.facing)),
      m4mul(m4translate(0, 1.34, -0.12), m4mul(m4rotX(0.32 + gl * 0.25 + (P.gliding ? Math.sin(clockTime * 2.0) * 0.03 : 0)), m4mul(m4rotZ(gl * P.bank * 1.3), m4scale(sc * (0.9 + 0.1 * gl), sc * (0.55 + 0.45 * gl), sc)))));
    out.push({ mesh: P.parts.wings, matrix: wingM, cast: false });
  }
  return out;
}

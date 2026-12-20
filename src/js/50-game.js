// ---------------------------------------------------------------------------
// Game orchestration: input, loop, rendering, state flow
// ---------------------------------------------------------------------------
const FX = new Particles(3800);
let clockTime = 0;
const IDENT = m4id();

const Game = {
  started: false, time: 0, vitals: {},
  bridgeForming: false, bridgeReady: false, bridgeT: 0, bridgeScheduled: -1,
  bridgeVisibleZ: -10000, bridgeBandZ: 0, bridgeBandI: 0,
  treasuresFound: 0, endingShown: false, endingAt: -1, endingOverlay: false,
  hintT: 0, firstFrame: true, staticShadowDirty: true, resumedHideT: 0, hadLock: false, usedDragLook: false, ghostT: 4, inWater: false
};

const Input = {
  keys: {}, mouseDX: 0, mouseDY: 0, wheel: 0, jumpPressed: false, dragging: false,
  pointerLocked: false, sprint: false, lastForwardTap: -1,
  touchX: 0, touchZ: 0, touchJumpHeld: false
};

const SUN_DIR = V3.norm([0.46, 0.7, 0.36]);
const COLORS = {
  sunCol: [1.55, 1.34, 1.05],
  skyCol: [0.5, 0.6, 0.76],
  gndCol: [0.3, 0.28, 0.26],
  fogCol: [0.8, 0.86, 0.92],
  fogDens: 0.0031
};

let shadowVP = null;
let forestCanvas = null;

function computeShadowVP() {
  const center = [0, 2, 30];
  const eye = [center[0] + SUN_DIR[0] * 220, center[1] + SUN_DIR[1] * 220, center[2] + SUN_DIR[2] * 220];
  const view = m4lookAt(eye, center, [0, 1, 0]);
  const proj = m4ortho(-124, 124, -124, 124, 20, 460);
  shadowVP = m4mul(proj, view);
}

function ghostPos(g, time) {
  const a = time * g.spd + g.ph;
  const x = g.ax + Math.sin(a) * g.r;
  const z = g.az + Math.cos(a * 0.8 + g.ph * 1.3) * g.r * 0.8;
  const a2 = a + 0.06;
  const x2 = g.ax + Math.sin(a2) * g.r, z2 = g.az + Math.cos(a2 * 0.8 + g.ph * 1.3) * g.r * 0.8;
  const y = g.ay + Math.sin(time * 0.9 + g.ph) * 0.45;
  return { x, y, z, rot: Math.atan2(x2 - x, z2 - z) };
}

// ------------------------------- UI / DOM -----------------------------------
function setupUI() {
  const intro = document.getElementById('intro');
  const canvas = R.canvas;
  const endEl = document.getElementById('end');
  const endBtn = document.getElementById('endBtn');
  intro.addEventListener('click', (e) => { e.stopPropagation(); startExperience(); });
  intro.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    e.preventDefault(); e.stopPropagation();
    startExperience();
  });
  canvas.addEventListener('click', () => {
    if (!Game.started) return;
    if (Game.endingOverlay) return;
    if (TouchUI.mode === 'touch') return;
    if (!Input.pointerLocked && canvas.requestPointerLock) {
      try { const pr = canvas.requestPointerLock(); if (pr && pr.catch) pr.catch(() => { }); } catch (e) { }
    }
  });
  if (endBtn) endBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    Game.endingOverlay = false;
    document.body.classList.remove('ending');
    endEl.classList.remove('show');
    if (TouchUI.mode !== 'touch' && canvas.requestPointerLock) { try { const pr = canvas.requestPointerLock(); if (pr && pr.catch) pr.catch(() => { }); } catch (e) { } }
  });
  document.addEventListener('pointerlockchange', () => {
    Input.pointerLocked = document.pointerLockElement === canvas;
    if (Input.pointerLocked) Game.hadLock = true; else Game.resumedHideT = Game.time + 8;
    updateResumeHint();
  });
  document.addEventListener('mousemove', (e) => {
    if (!Game.started) return;
    if (TouchUI.mode === 'touch') return;
    if (Input.dragging && !Input.pointerLocked) Game.usedDragLook = true;
    if (Input.pointerLocked || Input.dragging) {
      Input.mouseDX += e.movementX || 0;
      Input.mouseDY += e.movementY || 0;
    }
  });
  canvas.addEventListener('mousedown', (e) => {
    if (TouchUI.mode === 'touch') return;
    if (e.button === 0) Input.dragging = true;
  });
  window.addEventListener('mouseup', () => { Input.dragging = false; });
  canvas.addEventListener('wheel', (e) => {
    if (!Game.started) return;
    e.preventDefault();
    Input.wheel += e.deltaY;
  }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

function updateResumeHint() {
  const el = document.getElementById('resume');
  if (!el) return;
  const supported = !!(R.canvas && R.canvas.requestPointerLock);
  const touch = TouchUI.mode === 'touch';
  const show = !touch && supported && Game.started && !Input.pointerLocked && !Game.endingOverlay && !Game.usedDragLook && Game.time < Game.resumedHideT;
  el.classList.toggle('show', show);
}

function refreshRelicHud() {
  for (let i = 0; i < 3; i++) {
    const el = document.getElementById('r' + i);
    if (el) el.classList.toggle('got', World.treasures[i] && World.treasures[i].collected);
  }
  document.body.classList.toggle('found', Game.treasuresFound > 0);
}

function startExperience() {
  if (Game.started) return;
  Game.started = true;
  document.body.classList.add('playing');
  AudioSys.start();
  const intro = document.getElementById('intro');
  if (intro) intro.classList.add('hidden');
  const hint = document.getElementById('hint');
  if (hint) hint.classList.add('show');
  Game.hintT = 0;
  Game.resumedHideT = Game.time + 12;
  const canvas = R.canvas;
  if (TouchUI.mode !== 'touch' && canvas.requestPointerLock) { try { const pr = canvas.requestPointerLock(); if (pr && pr.catch) pr.catch(() => { }); } catch (e) { } }
  updateResumeHint();
}

function togglePlayerView() {
  if (!Game.started || Game.endingOverlay) return;
  Player.firstPerson = !Player.firstPerson;
  document.body.classList.toggle('fp', Player.firstPerson);
}

function toggleSound() {
  const mm = AudioSys.toggleMute();
  document.body.classList.toggle('muted', !!mm);
  const btn = document.getElementById('btnSound');
  if (btn) {
    btn.textContent = mm ? 'sound off' : 'sound';
    btn.setAttribute('aria-pressed', mm ? 'true' : 'false');
  }
  return mm;
}

// ------------------------------- input --------------------------------------
function setupInput(canvas) {
  window.addEventListener('keydown', (e) => {
    setInputMode('desktop');
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    Input.keys[e.code] = true;
    if ((e.code === 'KeyW' || e.code === 'ArrowUp') && Game.started && !Game.endingOverlay) {
      const now = performance.now() * 0.001;
      if (now - Input.lastForwardTap <= 0.3) Input.sprint = true;
      Input.lastForwardTap = now;
    }
    if (e.code === 'Space') Input.jumpPressed = true;
    if (e.code === 'KeyC' || e.code === 'KeyV') togglePlayerView();
    if (e.code === 'KeyM') toggleSound();
    if (e.code === 'Enter' && !Game.started) startExperience();
    if (e.code === 'Escape' && Game.endingOverlay) {
      const endEl = document.getElementById('end');
      if (endEl) endEl.classList.remove('show');
      Game.endingOverlay = false;
      document.body.classList.remove('ending');
      updateResumeHint();
    }
  });
  window.addEventListener('keyup', (e) => {
    Input.keys[e.code] = false;
    if (!Input.keys['KeyW'] && !Input.keys['ArrowUp']) Input.sprint = false;
  });
  window.addEventListener('blur', () => { Input.keys = {}; Input.dragging = false; Input.jumpPressed = false; Input.sprint = false; Input.lastForwardTap = -1; if (typeof clearTouchInput === 'function') clearTouchInput(); });
}

function gatherInput() {
  const k = Input.keys;
  const frozen = !Game.started || Game.endingOverlay;
  const touch = TouchUI.mode === 'touch';
  const tx = (!frozen && touch) ? Input.touchX : 0;
  const tz = (!frozen && touch) ? Input.touchZ : 0;
  let moveZ = frozen ? 0 : ((k['KeyW'] || k['ArrowUp'] ? 1 : 0) - (k['KeyS'] || k['ArrowDown'] ? 1 : 0));
  let moveX = frozen ? 0 : ((k['KeyD'] || k['ArrowRight'] ? 1 : 0) - (k['KeyA'] || k['ArrowLeft'] ? 1 : 0));
  moveX += tx; moveZ += tz;
  const ml = Math.hypot(moveX, moveZ);
  if (ml > 1) { moveX /= ml; moveZ /= ml; }
  const inp = {
    moveX, moveZ,
    sprint: frozen ? false : ((Input.sprint && moveZ > 0) || (touch && TouchUI.sprint && tz > 0.3)),
    jumpPressed: frozen ? false : Input.jumpPressed,
    jumpHeld: frozen ? false : (!!k['Space'] || (touch && Input.touchJumpHeld)),
    mouseDX: frozen ? 0 : Input.mouseDX,
    mouseDY: frozen ? 0 : Input.mouseDY,
    wheel: frozen ? 0 : Input.wheel
  };
  if (frozen) Input.sprint = false;
  Input.jumpPressed = false; Input.mouseDX = 0; Input.mouseDY = 0; Input.wheel = 0;
  return inp;
}

// ------------------------------ game update ---------------------------------
function updateGame(dt) {
  Game.time += dt;
  clockTime = Game.time;
  const t = Game.time;
  let inp;
  if (Game.started) {
    inp = gatherInput();
    if (Game.endingOverlay) { inp.jumpHeld = false; inp.jumpPressed = false; }
    updatePlayer(dt, inp);
    // water entry splash
    let inWater = false, waterZone = null;
    for (const wz of World.waterZones) {
      if (Player.pos.y < wz.y + 0.2 && Math.hypot(Player.pos.x - wz.x, Player.pos.z - wz.z) < wz.r) { inWater = true; waterZone = wz; break; }
    }
    if (inWater && !Game.inWater && Player.vel.y <= 0.5) {
      AudioSys.splash();
      spawnSplashFx(Player.pos.x, waterZone.y, Player.pos.z, !!waterZone.pool);
    }
    Game.inWater = inWater;
    // hint fade timing
    Game.hintT += dt;
    if (Game.hintT > 13 && Game.hintT < 13.2) { const hint = document.getElementById('hint'); if (hint) hint.classList.remove('show'); }
    // treasure pickup
    for (const tr of World.treasures) {
      if (tr.collected) continue;
      const hd = Math.hypot(Player.pos.x - tr.pos[0], Player.pos.z - tr.pos[2]);
      const vd = Math.abs(tr.pos[1] - (Player.pos.y + 1.05));
      if (hd < 1.8 && vd < 1.95) collectTreasure(tr);
    }
  } else {
    // cinematic intro camera orbit
    const a = 0.75 + t * 0.055;
    const rad = 62 + Math.sin(t * 0.08) * 6;
    const cx = Math.cos(a) * rad, cz = 4 + Math.sin(a) * rad * 0.82, cy = 20 + Math.sin(t * 0.11) * 4;
    const view = m4lookAt([cx, cy, cz], [0, 5, 2], [0, 1, 0]);
    const proj = m4perspective(56 * PI / 180, R.W / R.H, 0.12, 780);
    Player.view = view; Player.proj = proj; Player.vp = m4mul(proj, view); Player.invVP = m4invert(Player.vp);
    Player.camPos.x = cx; Player.camPos.y = cy; Player.camPos.z = cz;
    Input.jumpPressed = false; Input.mouseDX = 0; Input.mouseDY = 0; Input.wheel = 0;
  }

  // bridge state
  if (Game.bridgeScheduled > 0 && t >= Game.bridgeScheduled && !Game.bridgeForming && !Game.bridgeReady) {
    Game.bridgeForming = true; Game.bridgeT = 0;
    AudioSys.bridgeForm();
  }
  const br = World.bridge;
  if (Game.bridgeForming) {
    Game.bridgeT += dt / 4.8;
    const tt = clamp(Game.bridgeT, 0, 1);
    const front = br.z0 - 0.4 + (br.z1 - br.z0 + 0.8) * tt;
    Game.bridgeVisibleZ = front;
    Game.bridgeBandZ = front;
    Game.bridgeBandI = 1;
    Game.staticShadowDirty = true;
    if (Game.bridgeT >= 1) {
      Game.bridgeForming = false; Game.bridgeReady = true;
      Game.bridgeVisibleZ = br.z1 + 6;
      Game.staticShadowDirty = true;
    }
  } else if (Game.bridgeReady) {
    Game.bridgeBandI = Math.max(0, Game.bridgeBandI - dt * 0.75);
    Game.bridgeVisibleZ = br.z1 + 6;
  } else {
    Game.bridgeVisibleZ = -10000; Game.bridgeBandI = 0;
  }

  // ending trigger
  if (Game.started && !Game.endingShown) {
    const o = World.info.crypt.orb, p = Player.pos;
    if (Math.hypot(p.x - o.x, p.z - o.z) < 2.3 && Math.abs((p.y + 1.0) - o.y) < 2.5) triggerEnding();
  }
  if (Game.endingShown && Game.endingAt > 0 && t >= Game.endingAt && !Game.endingOverlay) {
    const endEl = document.getElementById('end');
    if (endEl) { endEl.classList.add('show'); Game.endingOverlay = true; document.body.classList.add('ending'); if (typeof clearTouchInput === 'function') clearTouchInput(); }
    Game.endingAt = -1;
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) { } }
    updateResumeHint();
  }

  updateTransforms(dt, t);
  updateAmbient(dt, t);
  FX.update(dt, t);

  // audio ambience
  const ci = World.info.cave, ti = World.info.temple, cr = World.info.crypt;
  let fallLvl = 0;
  for (const wf of World.waterfalls) {
    const d = Math.hypot(Player.pos.x - wf.x, Player.pos.z - wf.z);
    fallLvl = Math.max(fallLvl, clamp(1 - d / wf.r, 0, 1));
  }
  const caveLvl = clamp(1 - (Math.hypot(Player.pos.x - ci.center[0], Player.pos.z - ci.center[2]) - 4) / 16, 0, 1);
  const cryptLvl = clamp(1 - (Math.hypot(Player.pos.x - cr.orb.x, Player.pos.z - 86) - 8) / 24, 0, 1);
  const templeLvl = clamp(1 - (Math.hypot(Player.pos.x - ti.treasure[0], Player.pos.z - ti.treasure[2]) - 4) / 16, 0, 1);
  AudioSys.update(dt, { fall: fallLvl, cave: caveLvl, crypt: cryptLvl, temple: templeLvl, gliding: Player.gliding && Game.started });
  Game.vitals = { fallLvl, caveLvl, cryptLvl, templeLvl };
  // ghostly sighs when near the crypt spirits
  Game.ghostT -= dt;
  if (Game.ghostT <= 0) {
    Game.ghostT = 5 + Math.random() * 7;
    let nd = 1e9;
    for (const g of World.ghosts) { const gp = ghostPos(g, t); const d = Math.hypot(Player.pos.x - gp.x, Player.pos.y + 1 - gp.y, Player.pos.z - gp.z); if (d < nd) nd = d; }
    if (nd < 16 && Game.started) AudioSys.ghost();
  }
  Game.uiT = (Game.uiT || 0) - dt;
  if (Game.uiT <= 0) { Game.uiT = 0.2; updateResumeHint(); }

  // flash overlay
  const flash = document.getElementById('flash');
  if (flash) flash.style.opacity = String(clamp(Player.respawnFlash * 0.7, 0, 1));
}

function updateTransforms(dt, time) {
  const wm = World.windmill;
  wm.speed = damp(wm.speed, 0.6 + Math.sin(time * 0.23) * 0.12, 1, dt);
  wm.angle += dt * wm.speed;
  wm.matrix = m4mul(m4mul(m4translate(wm.hub[0], wm.hub[1], wm.hub[2]), m4rotY(wm.rotY)), m4rotZ(wm.angle));
  for (const t of World.treasures) {
    const bob = Math.sin(time * 1.7 + t.phase) * 0.15;
    t.model = m4mul(m4translate(t.pos[0], t.pos[1] + bob, t.pos[2]), m4mul(m4rotY(time * 1.15 + t.phase), m4rotX(0.22 + Math.sin(time * 1.3 + t.phase) * 0.12)));
  }
  updateSheep(dt, time, Player.pos);
  for (const s of World.sheep) {
    s.model = m4mul(m4mul(m4translate(s.x, s.y + (s.hop || 0) + 0.0, s.z), m4rotY(s.angle)), m4mul(m4rotX(s.hop > 0 ? -0.16 : 0), m4scale(s.scale)));
  }
  for (const g of World.ghosts) {
    const gp = ghostPos(g, time);
    g.model = m4mul(m4mul(m4translate(gp.x, gp.y, gp.z), m4rotY(gp.rot)), m4mul(m4rotX(Math.sin(time * 1.1 + g.ph) * 0.08), m4scale(g.s)));
  }
  const camD = Math.hypot(Player.camPos.x - Player.pos.x, Player.camPos.y - (Player.pos.y + 1.45), Player.camPos.z - Player.pos.z);
  Player.transforms = (Game.started && !Player.firstPerson && camD > 1.6) ? getPlayerModelTransforms() : [];
}

// ------------------------------- collect / end ------------------------------
function spawnSplashFx(x, y, z, cyan) {
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU + Math.random() * 0.4, sp = 0.9 + Math.random() * 1.8;
    FX.spawn({ x: x + Math.cos(a) * 0.25, y: y + 0.06, z: z + Math.sin(a) * 0.25, vx: Math.cos(a) * sp, vy: 1.1 + Math.random() * 1.8, vz: Math.sin(a) * sp, life: 0.45 + Math.random() * 0.35, size: 0.16 + Math.random() * 0.2, r: cyan ? 0.5 : 0.82, g: cyan ? 0.95 : 0.93, b: 1.0, a: 0.8, sprite: Math.random() < 0.5 ? 2 : 0, add: true, grav: 9, drag: 0.9, fadePow: 1.3 });
  }
  FX.spawn({ x, y: y + 0.08, z, life: 0.4, size: 0.9, r: 0.8, g: 0.95, b: 1.0, a: 0.4, sprite: 0, add: true, grow: 1.6, fadePow: 1.6 });
}
function collectTreasure(tr) {
  if (tr.collected) return;
  tr.collected = true; Game.treasuresFound++;
  AudioSys.collect(Game.treasuresFound - 1);
  refreshRelicHud();
  const p = tr.pos;
  const px = p[0], py = p[1], pz = p[2];
  for (let i = 0; i < 52; i++) {
    const a = Math.random() * TAU, el = (Math.random() - 0.2) * 1.6, sp = 1.8 + Math.random() * 5.2;
    FX.spawn({ x: px, y: py, z: pz, vx: Math.cos(a) * Math.cos(el) * sp, vy: Math.sin(el) * sp + 1.4, vz: Math.sin(a) * Math.cos(el) * sp, life: 0.8 + Math.random() * 1.0, size: 0.28 + Math.random() * 0.36, r: 1.2, g: 0.95, b: 0.55, a: 0.95, sprite: Math.random() < 0.5 ? 2 : 0, add: true, drag: 1.7, grav: 3.0, fadePow: 1.4 });
  }
  FX.spawn({ x: px, y: py, z: pz, life: 0.75, size: 4.6, r: 1.0, g: 0.85, b: 0.45, a: 0.85, sprite: 0, add: true, grow: 2.2, fadePow: 2.2 });
  if (Game.treasuresFound >= 3 && Game.bridgeScheduled < 0 && !Game.bridgeReady) Game.bridgeScheduled = Game.time + 1.7;
}

function triggerEnding() {
  Game.endingShown = true;
  Game.endingAt = Game.time + 1.5;
  AudioSys.ending();
  const o = World.info.crypt.orb;
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * TAU, el = (Math.random() - 0.25) * 1.6, sp = 1.5 + Math.random() * 5;
    FX.spawn({ x: o.x, y: o.y, z: o.z, vx: Math.cos(a) * Math.cos(el) * sp, vy: Math.sin(el) * sp + 1.2, vz: Math.sin(a) * Math.cos(el) * sp, life: 1.0 + Math.random() * 1.4, size: 0.3 + Math.random() * 0.4, r: 0.6, g: 1.15, b: 0.78, a: 0.9, sprite: Math.random() < 0.5 ? 2 : 0, add: true, drag: 1.4, grav: 1.0, fadePow: 1.5 });
  }
  FX.spawn({ x: o.x, y: o.y, z: o.z, life: 1.4, size: 8, r: 0.6, g: 1.0, b: 0.75, a: 0.85, sprite: 0, add: true, grow: 2.5, fadePow: 2.0 });
}

// ------------------------------- rendering ----------------------------------
function renderStaticShadow() {
  const gl = R.gl, sp = R.progs.shadow;
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.shadow.fbo);
  gl.viewport(0, 0, R.shadow.size, R.shadow.size);
  gl.depthMask(true);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.enable(gl.CULL_FACE);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(sp.p);
  gl.uniformMatrix4fv(sp.u.uLightVP, false, shadowVP);
  gl.uniform1f(sp.u.uClipZ, 1e9);
  gl.uniformMatrix4fv(sp.u.uModel, false, IDENT);
  gl.bindVertexArray(World.staticMesh.vao);
  gl.drawElements(gl.TRIANGLES, World.staticMesh.count, gl.UNSIGNED_INT, 0);
  if (Game.bridgeVisibleZ > World.bridge.z0 - 2) {
    gl.uniform1f(sp.u.uClipZ, Game.bridgeVisibleZ);
    gl.bindVertexArray(World.bridge.mesh.vao);
    gl.drawElements(gl.TRIANGLES, World.bridge.mesh.count, gl.UNSIGNED_INT, 0);
    gl.uniform1f(sp.u.uClipZ, 1e9);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, R.W, R.H);
}

function renderDynamicShadow() {
  const gl = R.gl, sp = R.progs.shadow;
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.shadowDyn.fbo);
  gl.viewport(0, 0, R.shadowDyn.size, R.shadowDyn.size);
  gl.depthMask(true);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.enable(gl.CULL_FACE);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(sp.p);
  gl.uniformMatrix4fv(sp.u.uLightVP, false, shadowVP);
  gl.uniform1f(sp.u.uClipZ, 1e9);
  const drawM = (mesh, m) => {
    if (!mesh || mesh.count === 0) return;
    gl.uniformMatrix4fv(sp.u.uModel, false, m);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
  };
  drawM(World.windmill.mesh, World.windmill.matrix);
  for (const t of World.treasures) if (!t.collected) drawM(World.relicMesh, t.model);
  for (const s of World.sheep) drawM(World.creatureMeshes.sheep, s.model);
  if (Player.transforms) for (const tr of Player.transforms) if (tr.cast) drawM(tr.mesh, tr.matrix);
  gl.uniformMatrix4fv(sp.u.uModel, false, IDENT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, R.W, R.H);
}

function computeLights() {
  const L = World.info.lights;
  const lpos = new Float32Array(16), lcol = new Float32Array(12);
  const setL = (i, x, y, z, r, c, inten) => {
    lpos[i * 4] = x; lpos[i * 4 + 1] = y; lpos[i * 4 + 2] = z; lpos[i * 4 + 3] = r;
    lcol[i * 3] = c[0] * inten; lcol[i * 3 + 1] = c[1] * inten; lcol[i * 3 + 2] = c[2] * inten;
  };
  setL(0, L.cave.x, L.cave.y, L.cave.z, L.cave.r, L.cave.col, 1.25);
  setL(1, L.temple.x, L.temple.y, L.temple.z, L.temple.r, L.temple.col, 1.0);
  setL(2, L.crypt.x, L.crypt.y, L.crypt.z, L.crypt.r, L.crypt.col, 1.35);
  // 4th: nearest treasure / bridge band
  if (Game.bridgeForming) {
    const br = World.bridge;
    const tt = clamp((Game.bridgeBandZ - br.z0) / (br.z1 - br.z0), 0, 1);
    setL(3, 0, br.yAt(tt) + 1.2, Game.bridgeBandZ, 18, [1.0, 0.78, 0.4], 1.0);
  } else {
    let best = null, bd = 1e9;
    for (const t of World.treasures) {
      if (t.collected) continue;
      const d = Math.hypot(Player.pos.x - t.pos[0], Player.pos.y - t.pos[1], Player.pos.z - t.pos[2]);
      if (d < bd) { bd = d; best = t; }
    }
    if (best) setL(3, best.pos[0], best.pos[1], best.pos[2], 9, [1.0, 0.82, 0.4], 0.7);
    else setL(3, 0, -1000, 0, 1, [0, 0, 0], 0);
  }
  return { lpos, lcol };
}

function renderFrame() {
  const gl = R.gl;
  const t = Game.time;
  const vp = Player.vp;
  if (!shadowVP) computeShadowVP();

  if (Game.staticShadowDirty) { renderStaticShadow(); Game.staticShadowDirty = false; }
  renderDynamicShadow();

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, R.W, R.H);
  gl.depthMask(true);
  gl.clearColor(COLORS.fogCol[0], COLORS.fogCol[1], COLORS.fogCol[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // ---------- SKY ----------
  gl.disable(gl.DEPTH_TEST);
  gl.depthMask(false);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.BLEND);
  {
    const sp = R.progs.sky;
    gl.useProgram(sp.p);
    gl.uniformMatrix4fv(sp.u.uInvVP, false, Player.invVP);
    gl.uniform3f(sp.u.uCamPos, Player.camPos.x, Player.camPos.y, Player.camPos.z);
    gl.uniform3fv(sp.u.uSunDir, SUN_DIR);
    gl.uniform3fv(sp.u.uSunCol, COLORS.sunCol);
    gl.uniform1f(sp.u.uTime, t);
    gl.uniform1f(sp.u.uMood, 0);
    gl.bindVertexArray(R.emptyVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.depthMask(true);
  gl.enable(gl.CULL_FACE);

  // ---------- MAIN GEOMETRY ----------
  const lights = computeLights();
  const mp = R.progs.main;
  gl.useProgram(mp.p);
  gl.uniformMatrix4fv(mp.u.uVP, false, vp);
  gl.uniformMatrix4fv(mp.u.uShadowMat, false, shadowVP);
  gl.uniform3f(mp.u.uCamPos, Player.camPos.x, Player.camPos.y, Player.camPos.z);
  gl.uniform3fv(mp.u.uSunDir, SUN_DIR);
  gl.uniform3fv(mp.u.uSunCol, COLORS.sunCol);
  gl.uniform3fv(mp.u.uSkyCol, COLORS.skyCol);
  gl.uniform3fv(mp.u.uGndCol, COLORS.gndCol);
  gl.uniform3fv(mp.u.uFogCol, COLORS.fogCol);
  gl.uniform1f(mp.u.uFogDens, COLORS.fogDens);
  gl.uniform1f(mp.u.uTime, t);
  gl.uniform1f(mp.u.uEmissiveBoost, 0);
  gl.uniform1f(mp.u.uShadowOn, (typeof location !== 'undefined' && location.hash === '#noshadow') ? 0 : 1);
  gl.uniform4fv(mp.u.uLPos, lights.lpos);
  gl.uniform3fv(mp.u.uLCol, lights.lcol);
  gl.uniform1f(mp.u.uClipZ, 1e9);
  gl.uniform1f(mp.u.uBandZ, Game.bridgeBandZ);
  const bi = Game.bridgeBandI;
  gl.uniform3f(mp.u.uBandCol, 0.95 * bi, 0.7 * bi, 0.34 * bi);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.atlas); gl.uniform1i(mp.u.uAtlas, 0);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, R.shadow.tex); gl.uniform1i(mp.u.uShadow, 2);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, R.shadowDyn.tex); gl.uniform1i(mp.u.uShadowDyn, 3);
  gl.uniformMatrix4fv(mp.u.uModel, false, IDENT);
  gl.bindVertexArray(World.staticMesh.vao);
  gl.drawElements(gl.TRIANGLES, World.staticMesh.count, gl.UNSIGNED_INT, 0);

  const drawM = (mesh, m, clipZ) => {
    if (!mesh || mesh.count === 0) return;
    if (clipZ !== undefined) gl.uniform1f(mp.u.uClipZ, clipZ);
    gl.uniformMatrix4fv(mp.u.uModel, false, m);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
    if (clipZ !== undefined) gl.uniform1f(mp.u.uClipZ, 1e9);
  };
  if (Game.bridgeVisibleZ > World.bridge.z0 - 2) drawM(World.bridge.mesh, IDENT, Game.bridgeVisibleZ);
  // reset model for shadow-independent objects
  drawM(World.windmill.mesh, World.windmill.matrix);
  for (const tr of World.treasures) if (!tr.collected) drawM(World.relicMesh, tr.model);
  const cm = World.creatureMeshes;
  for (const s of World.sheep) drawM(cm.sheep, s.model);
  for (const g of World.ghosts) drawM(cm.ghost, g.model);
  if (Player.transforms) for (const tr of Player.transforms) drawM(tr.mesh, tr.matrix);
  // birds + butterflies dynamic
  if (cm.birdsDyn) {
    const mb1 = new MeshBuilder();
    buildBirdsDynamic(mb1, t);
    uploadDynamicMesh(mb1, cm.birdsDyn);
    drawM(cm.birdsDyn, IDENT);
  }
  if (cm.butterDyn) {
    const mb2 = new MeshBuilder();
    buildButterfliesDynamic(mb2, t);
    uploadDynamicMesh(mb2, cm.butterDyn);
    drawM(cm.butterDyn, IDENT);
  }
  gl.uniformMatrix4fv(mp.u.uModel, false, IDENT);

  // ---------- WATER (blended stage) ----------
  gl.enable(gl.BLEND);
  gl.depthMask(false);
  gl.disable(gl.CULL_FACE);
  // ---------- CLOUDS (soft, blended) ----------
  {
    const cp = R.progs.cloud;
    gl.useProgram(cp.p);
    gl.uniformMatrix4fv(cp.u.uVP, false, vp);
    gl.uniform3f(cp.u.uCamPos, Player.camPos.x, Player.camPos.y, Player.camPos.z);
    gl.uniform3fv(cp.u.uSunDir, SUN_DIR);
    gl.uniform3fv(cp.u.uFogCol, COLORS.fogCol);
    gl.uniform1f(cp.u.uFogDens, COLORS.fogDens);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    // dark crypt shroud first (behind/around)
    gl.uniform3f(cp.u.uCloudLit, 0.6, 0.57, 0.73);
    gl.uniform3f(cp.u.uCloudShade, 0.25, 0.24, 0.37);
    gl.uniform1f(cp.u.uCloudDark, 0.8);
    gl.uniform1f(cp.u.uCloudAlpha, 0.88);
    gl.bindVertexArray(World.clouds.dark.vao);
    gl.drawElements(gl.TRIANGLES, World.clouds.dark.count, gl.UNSIGNED_INT, 0);
    // light clouds
    gl.uniform3f(cp.u.uCloudLit, 1.08, 1.04, 0.99);
    gl.uniform3f(cp.u.uCloudShade, 0.62, 0.72, 0.9);
    gl.uniform1f(cp.u.uCloudDark, 0);
    gl.uniform1f(cp.u.uCloudAlpha, 0.94);
    gl.bindVertexArray(World.clouds.light.vao);
    gl.drawElements(gl.TRIANGLES, World.clouds.light.count, gl.UNSIGNED_INT, 0);
  }
  gl.disable(gl.CULL_FACE);
  {
    const wp = R.progs.water;
    gl.useProgram(wp.p);
    gl.uniformMatrix4fv(wp.u.uVP, false, vp);
    gl.uniform3f(wp.u.uCamPos, Player.camPos.x, Player.camPos.y, Player.camPos.z);
    gl.uniform3fv(wp.u.uSunDir, SUN_DIR);
    gl.uniform3fv(wp.u.uSunCol, COLORS.sunCol);
    gl.uniform1f(wp.u.uTime, t);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const b of R.waterBodies) {
      const o = b.opts;
      gl.uniform3fv(wp.u.uDeepCol, o.deep || [0.05, 0.25, 0.32]);
      gl.uniform3fv(wp.u.uShallowCol, o.shallow || [0.15, 0.45, 0.46]);
      gl.uniform3fv(wp.u.uGlowCol, o.glow || [0.04, 0.08, 0.07]);
      gl.uniform1f(wp.u.uAlpha, o.alpha === undefined ? 0.88 : o.alpha);
      gl.uniform1f(wp.u.uSparkle, o.sparkle === undefined ? 0.6 : o.sparkle);
      gl.uniform1f(wp.u.uMode, b.mode);
      gl.bindVertexArray(b.vao);
      gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_SHORT, 0);
    }
  }
  // ---------- WATERFALLS ----------
  {
    const fp = R.progs.fall;
    gl.useProgram(fp.p);
    gl.uniformMatrix4fv(fp.u.uVP, false, vp);
    gl.uniform3f(fp.u.uCamPos, Player.camPos.x, Player.camPos.y, Player.camPos.z);
    gl.uniform1f(fp.u.uTime, t);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const b of R.fallBodies) {
      gl.uniform3fv(fp.u.uTint, b.opts.tint || [0.6, 0.82, 0.95]);
      gl.bindVertexArray(b.vao);
      gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_SHORT, 0);
    }
  }
  gl.depthMask(true);
  gl.disable(gl.BLEND);
  gl.enable(gl.CULL_FACE);

  // ---------- PARTICLES ----------
  FX.render(gl, vp, R.H, t, 0.86);

  gl.bindVertexArray(null);
}

// ------------------------------- boot / loop --------------------------------
let lastNow = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!lastNow) lastNow = now;
  let dt = (now - lastNow) / 1000;
  lastNow = now;
  if (!(dt > 0)) dt = 0.016;
  dt = Math.min(dt, 0.05);
  try {
    if (Game.started) {
      // substep for stability on slow frames
      if (dt > 0.026) { updateGame(dt * 0.5); updateGame(dt * 0.5); }
      else updateGame(dt);
    } else updateGame(dt);
    renderFrame();
  } catch (err) {
    console.error('Frame error:', err);
    if (!frame._err) { frame._err = true; showFatal(err); }
  }
}

function showFatal(err) {
  const el = document.getElementById('fatal');
  if (el) { el.textContent = 'Something went wrong: ' + (err && err.message ? err.message : err); el.style.display = 'block'; }
}



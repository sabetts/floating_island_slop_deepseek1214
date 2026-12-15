// ---------------------------------------------------------------------------
// Ambient particle emitters (smoke, flames, mist, fireflies, pollen, wisps)
// ---------------------------------------------------------------------------
const Emit = { acc: {} };

function initAmbientState() {
  Emit.acc = {};
  for (const t of World.treasures) {
    FX.spawn({
      x: t.pos[0], y: t.pos[1], z: t.pos[2], persistent: true, custom: true, add: true, sprite: 0, size: 1.45, r: 1.0, g: 0.8, b: 0.38, a: 0.2,
      updateFn: (p, dt, time) => {
        if (t.collected) { p.dead = true; return; }
        p.x = t.pos[0]; p.y = t.pos[1] + Math.sin(time * 1.6 + t.phase) * 0.15; p.z = t.pos[2];
        const pul = 0.5 + 0.5 * Math.sin(time * 2.3 + t.phase);
        p.size = 1.35 + pul * 0.4; p.a = 0.16 + pul * 0.08;
      }
    });
  }
  for (const g of World.ghosts) {
    FX.spawn({
      x: g.ax, y: g.ay, z: g.az, persistent: true, custom: true, add: true, sprite: 0, size: 2.2, r: 0.55, g: 0.95, b: 0.85, a: 0.2,
      updateFn: (p, dt, time) => {
        const gp = ghostPos(g, time);
        p.x = gp.x; p.y = gp.y + 1.05 * g.s; p.z = gp.z;
        p.size = (1.85 + Math.sin(time * 1.7 + g.ph) * 0.35) * g.s; p.a = 0.1 + 0.05 * Math.sin(time * 2.1 + g.ph);
      }
    });
  }
  const orb = World.info.crypt.orb;
  FX.spawn({
    x: orb.x, y: orb.y, z: orb.z, persistent: true, custom: true, add: true, sprite: 0, size: 2.4, r: 0.4, g: 1.0, b: 0.6, a: 0.4,
    updateFn: (p, dt, time) => {
      const pul = 0.5 + 0.5 * Math.sin(time * 2.0);
      p.x = orb.x; p.y = orb.y + Math.sin(time * 1.4) * 0.05; p.z = orb.z;
      p.size = 1.35 + pul * 0.45; p.a = 0.22 + pul * 0.1;
    }
  });
}

function updateAmbient(dt, time) {
  const pl = Player.pos;
  const cave = World.info.cave;
  const cryptOrb = World.info.crypt.orb;
  const temple = World.info.temple;
  const isl0 = World.info.mainIsl;

  // ---- flames & smoke ----
  for (const f of World.flames) {
    if (Math.random() < dt * (f.soft ? 6 : 14)) {
      FX.spawn({
        x: f.x + (Math.random() - 0.5) * 0.1 * f.s, y: f.y, z: f.z + (Math.random() - 0.5) * 0.1 * f.s,
        vx: (Math.random() - 0.5) * 0.14, vy: 0.5 + Math.random() * 0.5, vz: (Math.random() - 0.5) * 0.14,
        life: 0.3 + Math.random() * 0.32, size: (0.2 + Math.random() * 0.14) * f.s, grow: -0.35,
        r: f.col[0], g: f.col[1], b: f.col[2], a: 0.85, sprite: Math.random() < 0.35 ? 2 : 0, add: true, drag: 1.2, fadePow: 1.4
      });
      if (f.s > 0.8 && Math.random() < 0.22) {
        FX.spawn({
          x: f.x, y: f.y + 0.2, z: f.z, vx: (Math.random() - 0.5) * 0.6, vy: 1.0 + Math.random() * 1.1, vz: (Math.random() - 0.5) * 0.6,
          life: 1.0 + Math.random() * 0.9, size: 0.07 + Math.random() * 0.06, r: f.col[0], g: f.col[1], b: f.col[2], a: 0.9, sprite: 0, add: true, drag: 0.5, grav: -0.25, fadePow: 1.2
        });
      }
    }
  }
  for (let i = 0; i < World.smokeEmitters.length; i++) {
    const e = World.smokeEmitters[i];
    e.t -= dt;
    if (e.t <= 0) {
      e.t = 0.24 + Math.random() * 0.28;
      FX.spawn({
        x: e.x + (Math.random() - 0.5) * 0.25, y: e.y, z: e.z + (Math.random() - 0.5) * 0.25,
        vx: 0.4 + Math.random() * 0.35, vy: 0.75 + Math.random() * 0.4, vz: 0.1 + Math.random() * 0.25,
        life: 3.0 + Math.random() * 1.5, size: 0.5 + Math.random() * 0.25, grow: 2.3,
        r: 0.93, g: 0.93, b: 0.95, a: 0.26, sprite: 1, add: false, drag: 0.22, fadePow: 1.1
      });
    }
  }

  // ---- waterfall mist & spray ----
  for (const wf of World.waterfalls) {
    const dCam = Math.hypot(pl.x - wf.landX, pl.z - wf.landZ, pl.y - wf.landY);
    if (dCam > 80) continue;
    if (Math.random() < dt * 20) {
      const ang = Math.random() * TAU, rr = Math.pow(Math.random(), 0.6) * 4.6;
      FX.spawn({
        x: wf.landX + wf.dirX * (Math.random() * 1.5) + Math.cos(ang) * rr, y: wf.landY + 0.8 + Math.random() * 3.4, z: wf.landZ + wf.dirZ * (Math.random() * 1.5) + Math.sin(ang) * rr,
        vx: wf.dirX * 0.3 + (Math.random() - 0.5) * 0.5, vy: 0.25 + Math.random() * 0.65, vz: wf.dirZ * 0.3 + (Math.random() - 0.5) * 0.5,
        life: 2.4 + Math.random() * 2.4, size: 1.1 + Math.random() * 1.6, grow: 1.8,
        r: 0.88, g: 0.94, b: 1.0, a: 0.22, sprite: 1, add: false, drag: 0.25, fadePow: 1.1
      });
    }
    if (Math.random() < dt * 9) {
      FX.spawn({
        x: wf.topX + wf.dirX * 0.4 + (Math.random() - 0.5) * 2.2, y: wf.topY + 0.12, z: wf.topZ + wf.dirZ * 0.4 + (Math.random() - 0.5) * 1.4,
        vx: wf.dirX * 0.9, vy: -0.6 - Math.random() * 0.9, vz: wf.dirZ * 0.9,
        life: 0.7 + Math.random() * 0.6, size: 0.5 + Math.random() * 0.4, grow: 1.3, r: 0.88, g: 0.95, b: 1.0, a: 0.3, sprite: 0, add: true, drag: 0.6, fadePow: 1.2
      });
    }
    if (Math.random() < dt * 26) {
      const tt = Math.random();
      const out = 2.8 * Math.pow(tt, 1.5);
      const spread = 0.45 + 1.3 * tt;
      const ox = wf.topX + wf.dirX * out + (Math.random() - 0.5) * spread * 2.4;
      const oz = wf.topZ + wf.dirZ * out + (Math.random() - 0.5) * spread * 2.4;
      const oy = wf.topY - (wf.topY - wf.landY) * tt;
      FX.spawn({
        x: ox, y: oy, z: oz, vx: wf.dirX * 0.5, vy: -2.5 - Math.random() * 2.5, vz: wf.dirZ * 0.5,
        life: 0.6 + Math.random() * 0.7, size: 0.3 + Math.random() * 0.3, r: 0.88, g: 0.95, b: 1.0, a: 0.5, sprite: 0, add: true, drag: 0.4, fadePow: 1.2
      });
    }
  }

  // ---- pond sparkles ----
  if (Math.random() < dt * 2.4) {
    const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 3.5;
    FX.spawn({
      x: -16 + Math.cos(a) * r, y: -0.12, z: 13 + Math.sin(a) * r, vx: 0, vy: 0.1, vz: 0,
      life: 0.9 + Math.random() * 0.6, size: 0.35 + Math.random() * 0.3, r: 0.92, g: 0.98, b: 1.0, a: 0.55, sprite: 2, add: true, fadePow: 1.8
    });
  }

  // ---- cave pool & fireflies ----
  const dCave = Math.hypot(pl.x - cave.room.x, pl.z - cave.room.z);
  if (dCave < 24) {
    if (Math.random() < dt * 6.5) {
      const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 3.1;
      FX.spawn({
        x: cave.pool.x + Math.cos(a) * r, y: cave.poolY + 0.06, z: cave.pool.z + Math.sin(a) * r,
        vx: Math.cos(a) * 0.1, vy: 0.28 + Math.random() * 0.45, vz: Math.sin(a) * 0.1,
        life: 2.6 + Math.random() * 2.6, size: 0.14 + Math.random() * 0.15, r: 0.35, g: 0.95, b: 1.0, a: 0.85,
        sprite: Math.random() < 0.5 ? 2 : 0, add: true, drag: 0.2, fadePow: 1.3
      });
    }
    if (Math.random() < dt * 3.2) {
      const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 5.2;
      FX.spawn({
        x: cave.room.x + Math.cos(a) * r, y: 1.75 + Math.random() * 2.7, z: cave.room.z + Math.sin(a) * r,
        vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.2, vz: (Math.random() - 0.5) * 0.4,
        life: 3.6 + Math.random() * 2.4, size: 0.15 + Math.random() * 0.1, r: 0.55, g: 1.0, b: 0.95, a: 0.8, sprite: 0, add: true, drag: 0.6, fadePow: 0.8
      });
    }
    for (const cs of cave.crystalSpots) {
      if (Math.random() < dt * 0.55) {
        FX.spawn({
          x: cs.x + (Math.random() - 0.5) * 0.5, y: cs.y + Math.random() * 0.6, z: cs.z + (Math.random() - 0.5) * 0.5,
          vx: 0, vy: 0.15 + Math.random() * 0.2, vz: 0, life: 1.0 + Math.random() * 0.8, size: 0.5 + Math.random() * 0.35,
          r: cs.col ? cs.col[0] : 0.45, g: cs.col ? cs.col[1] : 0.95, b: cs.col ? cs.col[2] : 1.0, a: 0.7, sprite: 2, add: true, drag: 0.5, fadePow: 1.5
        });
      }
    }
  }

  // ---- temple motes ----
  const dTemple = Math.hypot(pl.x - temple.treasure[0], pl.z - temple.treasure[2]);
  if (dTemple < 26 && !World.treasures[1].collected) {
    if (Math.random() < dt * 4) {
      const x = temple.treasure[0] + (Math.random() - 0.5) * 5.5, z = temple.treasure[2] + (Math.random() - 0.5) * 5.5;
      FX.spawn({
        x, y: temple.floorY + 0.4 + Math.random() * 2.4, z, vx: (Math.random() - 0.5) * 0.15, vy: 0.12 + Math.random() * 0.22, vz: (Math.random() - 0.5) * 0.15,
        life: 2.2 + Math.random() * 1.6, size: 0.16 + Math.random() * 0.12, r: 1.1, g: 0.9, b: 0.55, a: 0.7, sprite: Math.random() < 0.4 ? 2 : 0, add: true, drag: 0.3, fadePow: 1.3
      });
    }
  }

  // ---- crypt fog, wisps, graveyard glow ----
  const dCrypt = Math.hypot(pl.x - 0, pl.z - 86);
  if (dCrypt < 50) {
    if (Math.random() < dt * 5.5) {
      const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 17.5;
      const x = Math.cos(a) * r, z = 86 + Math.sin(a) * r;
      const gy = World.info.cryptIsl.topFn(x, z);
      FX.spawn({
        x, y: gy + 0.5 + Math.random() * 0.7, z, vx: 0.3 + Math.random() * 0.25, vy: 0.02, vz: 0.06 + Math.random() * 0.1,
        life: 5 + Math.random() * 3.5, size: 3.4 + Math.random() * 2.6, grow: 0.5, r: 0.62, g: 0.68, b: 0.74, a: 0.15, sprite: 1, add: false, drag: 0.05, fadePow: 1.0, fadeIn: 1.4
      });
    }
    if (Math.random() < dt * 3.4) {
      const x = (Math.random() - 0.5) * 16, z = 71 + Math.random() * 23;
      const gy = World.info.cryptIsl.topFn(x, z);
      FX.spawn({
        x, y: gy + 0.15, z, vx: (Math.random() - 0.5) * 0.2, vy: 0.45 + Math.random() * 0.5, vz: (Math.random() - 0.5) * 0.2,
        life: 2.2 + Math.random() * 2.0, size: 0.13 + Math.random() * 0.12, r: 0.4, g: 1.0, b: 0.58, a: 0.7, sprite: 0, add: true, drag: 0.3, fadePow: 1.2, fadeIn: 0.4
      });
    }
    if (Math.random() < dt * 2.2) {
      const a = Math.random() * TAU, r = 3.5 + Math.random() * 6;
      FX.spawn({
        x: cryptOrb.x + Math.cos(a) * r, y: World.info.crypt.floorY + 0.4 + Math.random() * 3.4, z: cryptOrb.z + Math.sin(a) * r,
        vx: (Math.random() - 0.5) * 0.15, vy: 0.1 + Math.random() * 0.2, vz: (Math.random() - 0.5) * 0.15,
        life: 2.4 + Math.random() * 1.8, size: 0.15 + Math.random() * 0.12, r: 0.4, g: 1.05, b: 0.62, a: 0.65, sprite: 2, add: true, drag: 0.2, fadePow: 1.4
      });
    }
  }

  // ---- bridge particles ----
  const br = World.bridge;
  if (Game.bridgeForming) {
    for (let i = 0; i < 2; i++) {
      const z = Game.bridgeBandZ + (Math.random() - 0.5) * 1.5;
      const tt = clamp((z - br.z0) / (br.z1 - br.z0), 0, 1);
      FX.spawn({
        x: (Math.random() - 0.5) * 4.6, y: br.yAt(tt) + 0.2 + Math.random() * 0.8, z,
        vx: (Math.random() - 0.5) * 2.0, vy: 0.8 + Math.random() * 2.4, vz: (Math.random() - 0.5) * 1.2,
        life: 0.6 + Math.random() * 0.8, size: 0.22 + Math.random() * 0.3, r: 1.25, g: 0.95, b: 0.5, a: 0.95, sprite: Math.random() < 0.5 ? 2 : 0, add: true, drag: 0.9, grav: 1.2, fadePow: 1.3
      });
    }
  } else if (Game.bridgeReady) {
    if (Math.random() < dt * 4.5) {
      const tt = Math.random();
      FX.spawn({
        x: (Math.random() - 0.5) * 4.0, y: br.yAt(tt) + 0.7 + Math.random() * 1.0, z: br.z0 + (br.z1 - br.z0) * tt,
        vx: (Math.random() - 0.5) * 0.25, vy: 0.15 + Math.random() * 0.25, vz: (Math.random() - 0.5) * 0.25,
        life: 2.4 + Math.random() * 2.0, size: 0.14 + Math.random() * 0.12, r: 1.15, g: 0.92, b: 0.52, a: 0.65, sprite: Math.random() < 0.4 ? 2 : 0, add: true, drag: 0.25, fadePow: 1.2
      });
    }
  }

  // ---- ambient pollen around player ----
  if (Game.started) {
    if (Math.random() < dt * 7) {
      const a = Math.random() * TAU, r = 2 + Math.random() * 16;
      FX.spawn({
        x: pl.x + Math.cos(a) * r, y: pl.y + 0.4 + Math.random() * 4.0, z: pl.z + Math.sin(a) * r,
        vx: 0.15 + Math.random() * 0.25, vy: 0.08 + Math.random() * 0.2, vz: 0.05 + Math.random() * 0.15,
        life: 4 + Math.random() * 3, size: 0.09 + Math.random() * 0.08, r: 1.05, g: 0.98, b: 0.78, a: 0.65, sprite: 0, add: true, drag: 0.1, fadeIn: 0.8, fadePow: 1.0
      });
    }
    if (Math.random() < dt * 0.75) {
      const a = Math.random() * TAU, r = 6 + Math.random() * 11;
      FX.spawn({
        x: pl.x + Math.cos(a) * r, y: pl.y + 0.6 + Math.random() * 2.6, z: pl.z + Math.sin(a) * r,
        vx: 0.12, vy: 0.1, vz: 0.04, life: 4.5 + Math.random() * 2.5, size: 0.28 + Math.random() * 0.22, r: 1.0, g: 0.96, b: 0.82, a: 0.1, sprite: 0, add: true, drag: 0.1, fadeIn: 1.0, fadePow: 1.0
      });
    }
  }
}

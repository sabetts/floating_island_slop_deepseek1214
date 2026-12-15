// ---------------------------------------------------------------------------
// World data + collision queries
// ---------------------------------------------------------------------------
const World = {
  islands: [],
  platforms: [],   // walkable flat shapes {type:'disc'|'box', x,z,r|hx,hz,rot,y,tag}
  strips: [],      // walkable sloped ribbons {x0,z0,y0,x1,z1,y1,halfW,arch,enabled,tag}
  solids: [],      // blocking shapes {type:'circle'|'box', x,z,r|hx,hz,rot,y0,y1,tag}
  treasures: [],
  lights: [],      // fixed point lights {x,y,z,r,color:intensity}
  islandsById: {}
};

function islandEdge(seed, a) {
  return 1.032 + (fbm2(Math.cos(a) * 2.1 + seed, Math.sin(a) * 2.1, seed + 3, 3) - 0.5) * 0.07;
}
function islandRadiusAt(isl, x, z) {
  return isl.r * islandEdge(isl.seed, Math.atan2(z - isl.z, x - isl.x));
}
function makeIsland(def) {
  const isl = Object.assign({}, def);
  isl.walkR = def.walkR || def.r * 0.985;
  isl.bumps = def.bumps || [];
  isl.noiseAmp = def.noiseAmp === undefined ? 0.22 : def.noiseAmp;
  isl.topFn = function (x, z) {
    let h = 0;
    for (const b of isl.bumps) {
      const d = Math.hypot(x - b.x, z - b.z);
      if (d < b.r) { const t = 1 - (d / b.r) * (d / b.r); h += b.h * t * t; }
    }
    if (isl.noiseAmp) h += (fbm2(x * 0.12 + isl.seed * 0.7, z * 0.12, isl.seed, 3) - 0.5) * isl.noiseAmp;
    return isl.y + h;
  };
  World.islands.push(isl);
  World.islandsById[isl.id] = isl;
  return isl;
}

function addPlatformDisc(x, z, r, y, tag) {
  const p = { type: 'disc', x, z, r, y, tag: tag || 'plat' };
  World.platforms.push(p); return p;
}
function addPlatformBox(x, z, hx, hz, rot, y, tag) {
  const p = { type: 'box', x, z, hx, hz, rot: rot || 0, y, tag: tag || 'plat' };
  World.platforms.push(p); return p;
}
function addStrip(x0, z0, y0, x1, z1, y1, halfW, tag, enabled, arch) {
  const s = { x0, z0, y0, x1, z1, y1, halfW, tag: tag || 'strip', enabled: enabled || (() => true), arch: arch || 0 };
  World.strips.push(s); return s;
}
function addSolidCircle(x, z, r, y0, y1, tag) {
  const s = { type: 'circle', x, z, r, y0, y1, tag: tag || 'solid' };
  World.solids.push(s); return s;
}
function addSolidBox(x, z, hx, hz, rot, y0, y1, tag) {
  const s = { type: 'box', x, z, hx, hz, rot: rot || 0, y0, y1, tag: tag || 'solid' };
  World.solids.push(s); return s;
}

// transform helpers (match m4rotY convention)
function l2w(lx, lz, px, pz, rot) {
  const c = Math.cos(rot || 0), s = Math.sin(rot || 0);
  return [px + c * lx + s * lz, pz - s * lx + c * lz];
}
function w2l(x, z, px, pz, rot) {
  const c = Math.cos(rot || 0), s = Math.sin(rot || 0);
  const dx = x - px, dz = z - pz;
  return [c * dx - s * dz, s * dx + c * dz];
}

function groundAt(x, z, maxY) {
  let best = -Infinity;
  for (let i = 0; i < World.islands.length; i++) {
    const isl = World.islands[i];
    const dx = x - isl.x, dz = z - isl.z, d2 = dx * dx + dz * dz;
    if (d2 > isl.r * isl.r * 1.14) continue;
    const rimR = islandRadiusAt(isl, x, z);
    if (d2 <= rimR * rimR) {
      const y = isl.topFn(x, z);
      if (y <= maxY && y > best) best = y;
    }
  }
  for (let i = 0; i < World.platforms.length; i++) {
    const p = World.platforms[i];
    if (p.y > maxY || p.y <= best) continue;
    if (p.type === 'disc') {
      const dx = x - p.x, dz = z - p.z;
      if (dx * dx + dz * dz <= p.r * p.r) best = p.y;
    } else {
      let lx, lz;
      if (p.rot) { const c = Math.cos(p.rot), s = Math.sin(p.rot); const dx = x - p.x, dz = z - p.z; lx = c * dx - s * dz; lz = s * dx + c * dz; }
      else { lx = x - p.x; lz = z - p.z; }
      if (Math.abs(lx) <= p.hx && Math.abs(lz) <= p.hz) best = p.y;
    }
  }
  for (let i = 0; i < World.strips.length; i++) {
    const s = World.strips[i];
    if (!s.enabled()) continue;
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0;
    const len2 = dx * dx + dz * dz;
    const t = clamp(((x - s.x0) * dx + (z - s.z0) * dz) / len2, 0, 1);
    const px = s.x0 + dx * t, pz = s.z0 + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d <= s.halfW) {
      const y = lerp(s.y0, s.y1, t) + s.arch * Math.sin(PI * t);
      if (y <= maxY && y > best) best = y;
    }
  }
  return best;
}

// returns surface type for footstep sounds
function surfaceAt(x, z, y) {
  for (const p of World.platforms) {
    if (Math.abs(p.y - y) > 0.06) continue;
    if (p.type === 'disc') { if (Math.hypot(x - p.x, z - p.z) <= p.r) return p.tag; }
    else {
      let lx, lz;
      if (p.rot) { const c = Math.cos(p.rot), s = Math.sin(p.rot); const dx = x - p.x, dz = z - p.z; lx = c * dx - s * dz; lz = s * dx + c * dz; }
      else { lx = x - p.x; lz = z - p.z; }
      if (Math.abs(lx) <= p.hx && Math.abs(lz) <= p.hz) return p.tag;
    }
  }
  for (const s of World.strips) {
    if (!s.enabled()) continue;
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0, len2 = dx * dx + dz * dz;
    const t = clamp(((x - s.x0) * dx + (z - s.z0) * dz) / len2, 0, 1);
    const y0 = lerp(s.y0, s.y1, t) + s.arch * Math.sin(PI * t);
    if (Math.abs(y0 - y) < 0.1 && Math.hypot(x - (s.x0 + dx * t), z - (s.z0 + dz * t)) <= s.halfW) return s.tag;
  }
  return 'grass';
}

// Push a player circle out of blocking solids; mutates pos.x / pos.z
function resolveSolids(pos, radius) {
  const py = pos.y;
  for (let i = 0; i < World.solids.length; i++) {
    const s = World.solids[i];
    if (s.enabled && !s.enabled()) continue;
    if (py + 1.75 <= s.y0 || py + 0.28 >= s.y1) continue;
    if (s.type === 'circle') {
      const dx = pos.x - s.x, dz = pos.z - s.z;
      const d = Math.hypot(dx, dz), min = s.r + radius;
      if (d < min) {
        if (d < 1e-4) { pos.x += min; }
        else { const k = (min - d) / d; pos.x += dx * k; pos.z += dz * k; }
      }
    } else {
      const c = Math.cos(s.rot || 0), sn = Math.sin(s.rot || 0);
      const dx = pos.x - s.x, dz = pos.z - s.z;
      const lx = c * dx - sn * dz, lz = sn * dx + c * dz;
      const cx = clamp(lx, -s.hx, s.hx), cz = clamp(lz, -s.hz, s.hz);
      let ox = lx - cx, oz = lz - cz;
      const d2 = ox * ox + oz * oz;
      if (d2 < radius * radius) {
        let pushX = 0, pushZ = 0;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2), k = (radius - d) / d;
          pushX = ox * k; pushZ = oz * k;
        } else {
          const px = s.hx - Math.abs(lx), pz = s.hz - Math.abs(lz);
          if (px < pz) pushX = (lx >= 0 ? 1 : -1) * (px + radius);
          else pushZ = (lz >= 0 ? 1 : -1) * (pz + radius);
        }
        pos.x += c * pushX + sn * pushZ;
        pos.z += -sn * pushX + c * pushZ;
      }
    }
  }
  // island cliff / underside hull: keep the player outside the rock body once below the rim
  for (let i = 0; i < World.islands.length; i++) {
    const isl = World.islands[i];
    const dx = pos.x - isl.x, dz = pos.z - isl.z;
    const d = Math.hypot(dx, dz);
    const top = isl.topFn(pos.x, pos.z);
    if (pos.y >= top - 0.65) continue;
    const tDepth = clamp((top - pos.y - 0.3) / (isl.r * 1.3), 0, 1);
    const hullR = islandRadiusAt(isl, pos.x, pos.z) * (1 - Math.pow(tDepth, 1.22) * 0.8);
    const lim = hullR + radius + 0.14;
    if (d < lim) {
      if (d < 1e-4) { pos.x += lim; }
      else { const k = (lim - d) / d; pos.x += dx * k; pos.z += dz * k; }
    }
  }
}

function addFenceSolidLine(isl, x0, z0, x1, z1, extraH) {
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
  if (len < 0.3) return;
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  const y0 = Math.min(isl.topFn(x0, z0), isl.topFn(x1, z1)) - 0.5;
  const y1 = Math.max(isl.topFn(x0, z0), isl.topFn(x1, z1)) + (extraH || 1.15);
  addSolidBox(mx, mz, 0.09, len / 2, Math.atan2(dx, dz), y0, y1, 'fence');
}

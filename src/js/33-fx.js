// ---------------------------------------------------------------------------
// Water / waterfall mesh helpers + general beam builder
// ---------------------------------------------------------------------------
R.waterBodies = [];
R.fallBodies = [];

function addWaterDisc(cx, cy, cz, r, opts) {
  opts = opts || {};
  const segs = opts.segs || 44;
  const pos = [cx, cy, cz], nor = [0, 1, 0], uv = [0.5, 0.5];
  for (let i = 0; i < segs; i++) {
    const a = i / segs * TAU;
    pos.push(cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r);
    nor.push(0, 1, 0);
    uv.push(0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a));
  }
  const idx = [];
  for (let i = 0; i < segs; i++) { const j = (i + 1) % segs; idx.push(0, 1 + j, 1 + i); }
  R.waterBodies.push({ pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), idx: new Uint16Array(idx), opts, mode: 0 });
}

function addWaterStrip(points, width, opts) {
  opts = opts || {};
  const n = points.length;
  const pos = [], nor = [], uv = [];
  let dist = 0;
  for (let i = 0; i < n; i++) {
    const p = points[i];
    const prev = points[Math.max(0, i - 1)], next = points[Math.min(n - 1, i + 1)];
    let tx = next[0] - prev[0], tz = next[2] - prev[2];
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const sx = -tz, sz = tx;
    if (i > 0) dist += Math.hypot(p[0] - points[i - 1][0], p[2] - points[i - 1][2]);
    const w = (p[3] !== undefined ? p[3] : 1) * width * 0.5;
    pos.push(p[0] + sx * w, p[1], p[2] + sz * w, p[0] - sx * w, p[1], p[2] - sz * w);
    nor.push(0, 1, 0, 0, 1, 0);
    uv.push(0, dist / 2.2, 1, dist / 2.2);
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, c, b, b, c, d);
  }
  R.waterBodies.push({ pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), idx: new Uint16Array(idx), opts, mode: 1 });
}

function addWaterfall(x, y, z, dirX, dirZ, width, drop, opts) {
  opts = opts || {};
  const rows = opts.rows || 20, cols = 3;
  const len = Math.hypot(dirX, dirZ) || 1; dirX /= len; dirZ /= len;
  const sx = -dirZ, sz = dirX;
  const bulge = opts.bulge === undefined ? 1.8 : opts.bulge;
  const colPos = [], colUv = [];
  const push = (px, py, pz, u, v) => { colPos.push(px, py, pz); colUv.push(u, v); };
  for (let r = 0; r <= rows; r++) {
    const t = r / rows;
    const cy = y - drop * Math.pow(t, 1.04);
    const out = bulge * Math.pow(t, 1.5) + Math.sin(t * 9.0) * 0.12;
    const cx = x + dirX * out + Math.sin(t * 5.3) * 0.15 * t;
    const cz = z + dirZ * out + Math.cos(t * 4.7) * 0.15 * t;
    const w = width * (0.82 + 0.45 * Math.pow(t, 0.6));
    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1);
      const bow = Math.sin((u - 0.5) * 1.4) * 0.35 * (0.3 + t);
      push(cx + sx * (u - 0.5) * w + dirX * bow, cy, cz + sz * (u - 0.5) * w + dirZ * bow, u, t);
    }
  }
  const idx = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols - 1; c++) {
    const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  R.fallBodies.push({ pos: new Float32Array(colPos), uv: new Float32Array(colUv), idx: new Uint16Array(idx), opts });
}

function buildWaterMeshes() {
  const gl = R.gl;
  for (const b of R.waterBodies) {
    const data = new Float32Array((b.pos.length / 3) * 8);
    for (let i = 0; i < b.pos.length / 3; i++) {
      data[i * 8] = b.pos[i * 3]; data[i * 8 + 1] = b.pos[i * 3 + 1]; data[i * 8 + 2] = b.pos[i * 3 + 2];
      data[i * 8 + 3] = b.nor[i * 3]; data[i * 8 + 4] = b.nor[i * 3 + 1]; data[i * 8 + 5] = b.nor[i * 3 + 2];
      data[i * 8 + 6] = b.uv[i * 2]; data[i * 8 + 7] = b.uv[i * 2 + 1];
    }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
    const ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    b.vao = vao; b.count = b.idx.length;
  }
  for (const b of R.fallBodies) {
    const n = b.pos.length / 3;
    const data = new Float32Array(n * 5);
    for (let i = 0; i < n; i++) {
      data[i * 5] = b.pos[i * 3]; data[i * 5 + 1] = b.pos[i * 3 + 1]; data[i * 5 + 2] = b.pos[i * 3 + 2];
      data[i * 5 + 3] = b.uv[i * 2]; data[i * 5 + 4] = b.uv[i * 2 + 1];
    }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 20, 12);
    const ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    b.vao = vao; b.count = b.idx.length;
  }
}

// Square-section beam between two arbitrary points
function beam3(mb, a, b, w, h, tile, col, opts) {
  opts = opts || {};
  const dv = V3.sub(b, a), len = V3.len(dv);
  if (len < 1e-5) return;
  const dir = V3.scale(dv, 1 / len);
  let side, side2;
  if (Math.abs(dir[1]) > 0.95) { side = [1, 0, 0]; side2 = V3.cross(dir, side); }
  else { side = V3.norm(V3.cross([0, 1, 0], dir)); side2 = V3.cross(dir, side); }
  const hw = w / 2, hh = h / 2;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const normals = [V3.scale(side, -1), side2, side, V3.scale(side2, -1)];
  const emit = opts.emit || 0;
  const s = opts.uvScale || 1.6;
  const off = opts.uvOff || [0, 0];
  for (let f = 0; f < 4; f++) {
    const c0 = corners[f], c1 = corners[(f + 1) % 4];
    const o0 = V3.add(V3.scale(side, c0[0] * hw), V3.scale(side2, c0[1] * hh));
    const o1 = V3.add(V3.scale(side, c1[0] * hw), V3.scale(side2, c1[1] * hh));
    const p0 = V3.add(a, o0), p1 = V3.add(a, o1), p2 = V3.add(b, o1), p3 = V3.add(b, o0);
    const n = normals[f];
    // ensure outward winding
    let nrm = V3.cross(V3.sub(p1, p0), V3.sub(p2, p0));
    let pp0 = p0, pp1 = p1, pp2 = p2, pp3 = p3;
    if (V3.dot(nrm, n) < 0) { pp1 = p3; pp3 = p1; pp2 = p2; nrm = [-nrm[0], -nrm[1], -nrm[2]]; }
    const wface = w, hface = len;
    const i0 = mb.vert(pp0, n, off[0], off[1], col, tile, emit);
    const i1 = mb.vert(pp1, n, off[0] + (f % 2 ? hface : wface) / s, off[1], col, tile, emit);
    const i2 = mb.vert(pp2, n, off[0] + (f % 2 ? hface : wface) / s, off[1] + (f % 2 ? wface : hface) / s, col, tile, emit);
    const i3 = mb.vert(pp3, n, off[0], off[1] + (f % 2 ? wface : hface) / s, col, tile, emit);
    mb.I.push(i0, i1, i2, i0, i2, i3);
  }
  if (opts.caps !== false) {
    for (const e of [0, 1]) {
      const c = e ? b : a;
      const n = e ? dir : [-dir[0], -dir[1], -dir[2]];
      const pts = corners.map(cr => V3.add(c, V3.add(V3.scale(side, cr[0] * hw), V3.scale(side2, cr[1] * hh))));
      let p1 = pts[0], p2 = pts[1], p3 = pts[2], p4 = pts[3];
      if (V3.dot(V3.cross(V3.sub(p2, p1), V3.sub(p3, p1)), n) < 0) { const t = p2; p2 = p4; p4 = t; }
      const i0 = mb.vert(p1, n, 0, 0, col, tile, emit);
      const i1 = mb.vert(p2, n, w / s, 0, col, tile, emit);
      const i2 = mb.vert(p3, n, w / s, h / s, col, tile, emit);
      const i3 = mb.vert(p4, n, 0, h / s, col, tile, emit);
      mb.I.push(i0, i1, i2, i0, i2, i3);
    }
  }
}

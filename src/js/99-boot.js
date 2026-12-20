// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
(function boot() {
  try {
    const canvas = document.getElementById('scene');
    initRenderer(canvas);
    R.emptyVAO = R.gl.createVertexArray();
    buildWorld();
    initPlayerModel();
    initPlayer(World.info.spawn);
    setupTouchControls();
    setupInput(canvas);
    setupUI();
    initAmbientState();
    refreshRelicHud();
    computeShadowVP();
    console.log('World ready. Static vertices:', World.vertexCount, 'platforms:', World.platforms.length, 'solids:', World.solids.length);
    window.__fi = {
      Game, Player, World, Input, R, FX, AudioSys, Particles, Emit, TouchUI,
      startExperience, collectTreasure, triggerEnding, respawnPlayer, setInputMode, clearTouchInput,
      teleport(x, y, z) { Player.pos.x = x; Player.pos.y = y; Player.pos.z = z; Player.vel.x = Player.vel.y = Player.vel.z = 0; Player.grounded = false; },
      giveTreasure(id) { const tr = World.treasures.find(v => v.id === id); if (tr) collectTreasure(tr); },
      setCamera(yaw, pitch) { Player.camYaw = yaw; Player.camPitch = pitch; },
      advance(sec) { const n = Math.min(3000, Math.round(sec / 0.033)); for (let i = 0; i < n; i++) updateGame(0.033); },
      snap() {
        const P = Player, f = cameraForward(P.camYaw, P.camPitch);
        if (P.firstPerson) {
          P.camPos.x = P.pos.x; P.camPos.y = P.pos.y + 1.62; P.camPos.z = P.pos.z;
          P.camLook.x = P.pos.x + f.x * 10; P.camLook.y = P.pos.y + 1.62 + f.y * 10; P.camLook.z = P.pos.z + f.z * 10;
        } else {
          const tx = P.pos.x, ty = P.pos.y + 1.45, tz = P.pos.z;
          P.camLook.x = tx; P.camLook.y = ty; P.camLook.z = tz;
          let ox = -f.x * P.camDist, oy = -f.y * P.camDist + 0.35, oz = -f.z * P.camDist;
          const olen = Math.hypot(ox, oy, oz) || 1;
          const clear = cameraClearDistance(tx, ty, tz, ox / olen, oy / olen, oz / olen, olen);
          const sc = clear / olen;
          let dx = tx + ox * sc, dy = ty + oy * sc, dz = tz + oz * sc;
          const gc = groundAt(dx, dz, dy + 0.5);
          if (gc > -1e8 && dy < gc + 0.5) dy = gc + 0.5;
          P.camPos.x = dx; P.camPos.y = dy; P.camPos.z = dz;
        }
        P.view = m4lookAt([P.camPos.x, P.camPos.y, P.camPos.z], [P.camLook.x, P.camLook.y, P.camLook.z], [0, 1, 0]);
        P.proj = m4perspective(P.camFov * PI / 180, R.W / R.H, 0.12, 780);
        P.vp = m4mul(P.proj, P.view); P.invVP = m4invert(P.vp);
        updateTransforms(0.016, Game.time);
        renderFrame();
      },
      renderOnce() { updateGame(0.016); renderFrame(); },
      groundAt, l2w, w2l, ghostPos
    };
    requestAnimationFrame(frame);
  } catch (err) {
    console.error('Boot error:', err);
    showFatal(err);
  }
})();

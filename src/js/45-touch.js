// ---------------------------------------------------------------------------
// Touch controls + input-modality detection (touch vs desktop) + help copy
// ---------------------------------------------------------------------------
function _isTouchPrimary() {
  try {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true;
    if ((navigator.maxTouchPoints || 0) > 0 && window.matchMedia && !window.matchMedia('(any-pointer: fine)').matches) return true;
  } catch (e) { }
  return false;
}

const HELP_HTML = {
  desktop: 'W A S D &nbsp;move, double-tap W to run&nbsp; &middot; &nbsp;Space&nbsp; jump, again to double-jump, hold to glide &nbsp;&middot;&nbsp; C&nbsp; view &nbsp;&middot;&nbsp; scroll&nbsp; zoom',
  touch: 'left stick&nbsp; move, push far to run &nbsp;&middot;&nbsp; drag&nbsp; look &nbsp;&middot;&nbsp; jump button&nbsp; jump, again to double-jump, hold to glide'
};
const CTA_TEXT = { desktop: 'click to explore', touch: 'tap to explore' };

const TouchUI = {
  mode: 'desktop', initialized: false,
  joy: { id: null, cx: 0, cy: 0 },
  jumpId: null, lookId: null, lookX: 0, lookY: 0,
  sprint: false, LOOK_SCALE: 2.2,
  els: {}
};
TouchUI.mode = _isTouchPrimary() ? 'touch' : 'desktop';

function _resetJoy() {
  const T = TouchUI, els = T.els, joy = T.joy;
  const id = joy.id;
  joy.id = null;
  if (id !== null && els.joy) {
    try { els.joy.releasePointerCapture(id); } catch (e) { }
  }
  if (els.joy) els.joy.classList.remove('active');
  if (els.knob) els.knob.style.transform = 'translate(-50%, -50%)';
  T.sprint = false;
  if (typeof Input !== 'undefined') { Input.touchX = 0; Input.touchZ = 0; }
}

function _resetJump() {
  const T = TouchUI, els = T.els;
  const id = T.jumpId;
  T.jumpId = null;
  if (id !== null && els.jump) {
    try { els.jump.releasePointerCapture(id); } catch (e) { }
  }
  if (els.jump) els.jump.classList.remove('down');
  if (typeof Input !== 'undefined') Input.touchJumpHeld = false;
}

function _resetLook() {
  const T = TouchUI, els = T.els;
  const id = T.lookId;
  T.lookId = null;
  if (id !== null && els.canvas) {
    try { els.canvas.releasePointerCapture(id); } catch (e) { }
  }
}

function clearTouchInput() {
  _resetJoy();
  _resetJump();
  _resetLook();
  if (typeof Input !== 'undefined') Input.jumpPressed = false;
}

function applyHelpMode() {
  const touch = TouchUI.mode === 'touch';
  const hint = document.getElementById('hint');
  if (hint) hint.innerHTML = touch ? HELP_HTML.touch : HELP_HTML.desktop;
  const cta = document.querySelector('#intro .cta');
  if (cta) cta.textContent = touch ? CTA_TEXT.touch : CTA_TEXT.desktop;
  const resume = document.getElementById('resume');
  if (resume && touch) resume.classList.remove('show');
}

function setInputMode(mode) {
  if (mode !== 'touch' && mode !== 'desktop') return;
  if (TouchUI.mode === mode && TouchUI.initialized) return;
  const prev = TouchUI.mode;
  TouchUI.mode = mode;
  TouchUI.initialized = true;
  document.body.dataset.input = mode;
  document.body.classList.toggle('touch', mode === 'touch');
  if (mode === 'touch') {
    Input.keys = {};
    Input.dragging = false; Input.sprint = false; Input.lastForwardTap = -1; Input.jumpPressed = false;
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) { } }
  } else {
    clearTouchInput();
  }
  applyHelpMode();
  if (prev !== mode && typeof resizeRenderer === 'function') resizeRenderer();
  if (typeof updateResumeHint === 'function' && typeof Game !== 'undefined') updateResumeHint();
}

function _updateJoy(clientX, clientY) {
  const T = TouchUI, els = T.els, joy = T.joy;
  const dx = clientX - joy.cx, dy = clientY - joy.cy;
  const dist = Math.hypot(dx, dy);
  const R = Math.max(24, (els.joy.clientWidth - els.knob.clientWidth) * 0.5);
  const cl = Math.min(1, dist / R);
  const nx = dist > 1e-6 ? dx / dist : 0, ny = dist > 1e-6 ? dy / dist : 0;
  els.knob.style.transform = 'translate(calc(-50% + ' + (nx * cl * R).toFixed(1) + 'px), calc(-50% + ' + (ny * cl * R).toFixed(1) + 'px))';
  Input.touchX = nx * cl;
  Input.touchZ = -ny * cl;
  const mag = Math.hypot(Input.touchX, Input.touchZ);
  if (T.sprint) T.sprint = !(mag < 0.78 || Input.touchZ < 0.5);
  else T.sprint = mag > 0.9 && Input.touchZ > 0.65;
}

function setupTouchControls() {
  const canvas = R.canvas;
  const joy = document.getElementById('joy');
  const knob = document.getElementById('joyKnob');
  const jump = document.getElementById('btnJump');
  const btnView = document.getElementById('btnView');
  const btnSound = document.getElementById('btnSound');
  TouchUI.els = { canvas, joy, knob, jump };

  // ---- modality tracking: last-used input wins ----
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      // A new primary touch means any previously tracked pointer never delivered
      // its release (e.g. a lost pointerup/cancel). Clear stale controls so a
      // stuck joystick or held button can always recover on the next tap.
      if (e.isPrimary) {
        if (TouchUI.joy.id !== null) _resetJoy();
        if (TouchUI.jumpId !== null) _resetJump();
        if (TouchUI.lookId !== null) _resetLook();
      }
      setInputMode('touch');
    } else if (e.pointerType === 'mouse') setInputMode('desktop');
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) setInputMode('desktop');
  }, { capture: true, passive: true });

  // Release controls from anywhere on the page, even if pointer capture failed
  // or the release happens outside the control that received the press.
  const endPointer = (e) => {
    if (e.pointerId === TouchUI.joy.id) _resetJoy();
    if (e.pointerId === TouchUI.jumpId) _resetJump();
    if (e.pointerId === TouchUI.lookId) _resetLook();
  };
  window.addEventListener('pointerup', endPointer, true);
  window.addEventListener('pointercancel', endPointer, true);
  window.addEventListener('lostpointercapture', endPointer, true);

  // Touch-event fallback: when the last finger lifts, no control may stay held.
  const onTouchEnd = (e) => {
    if (e.touches && e.touches.length === 0) {
      _resetJoy();
      _resetJump();
      _resetLook();
    }
  };
  window.addEventListener('touchend', onTouchEnd, { capture: true, passive: true });
  window.addEventListener('touchcancel', onTouchEnd, { capture: true, passive: true });

  if (joy && knob) {
    joy.addEventListener('pointerdown', (e) => {
      if (TouchUI.mode !== 'touch' || TouchUI.joy.id !== null) return;
      if (!Game.started || Game.endingOverlay) return;
      e.preventDefault(); e.stopPropagation();
      const rect = joy.getBoundingClientRect();
      TouchUI.joy.id = e.pointerId;
      TouchUI.joy.cx = rect.left + rect.width * 0.5;
      TouchUI.joy.cy = rect.top + rect.height * 0.5;
      try { joy.setPointerCapture(e.pointerId); } catch (err) { }
      joy.classList.add('active');
      _updateJoy(e.clientX, e.clientY);
    });
    joy.addEventListener('pointermove', (e) => {
      if (e.pointerId !== TouchUI.joy.id) return;
      e.preventDefault();
      _updateJoy(e.clientX, e.clientY);
    });
  }

  if (jump) {
    jump.addEventListener('pointerdown', (e) => {
      if (TouchUI.mode !== 'touch' || TouchUI.jumpId !== null) return;
      if (!Game.started || Game.endingOverlay) return;
      e.preventDefault(); e.stopPropagation();
      TouchUI.jumpId = e.pointerId;
      try { jump.setPointerCapture(e.pointerId); } catch (err) { }
      jump.classList.add('down');
      Input.jumpPressed = true;
      Input.touchJumpHeld = true;
    });
  }

  if (btnView) btnView.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (typeof togglePlayerView === 'function') togglePlayerView();
  });
  if (btnSound) btnSound.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (typeof toggleSound === 'function') toggleSound();
  });

  if (canvas) {
    canvas.addEventListener('pointerdown', (e) => {
      if (TouchUI.mode !== 'touch' || e.pointerType === 'mouse') return;
      if (!Game.started || Game.endingOverlay || TouchUI.lookId !== null) return;
      e.preventDefault();
      TouchUI.lookId = e.pointerId;
      TouchUI.lookX = e.clientX; TouchUI.lookY = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== TouchUI.lookId) return;
      e.preventDefault();
      const dx = e.clientX - TouchUI.lookX, dy = e.clientY - TouchUI.lookY;
      TouchUI.lookX = e.clientX; TouchUI.lookY = e.clientY;
      if (TouchUI.mode === 'touch' && Game.started && !Game.endingOverlay) {
        Input.mouseDX += dx * TouchUI.LOOK_SCALE;
        Input.mouseDY += dy * TouchUI.LOOK_SCALE;
      }
    });
  }

  // keep mobile Safari from pinch-zooming the page
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  // release stuck input on focus loss / backgrounding
  const resetAll = () => {
    clearTouchInput();
    Input.keys = {}; Input.dragging = false; Input.jumpPressed = false; Input.sprint = false; Input.lastForwardTap = -1;
    Input.mouseDX = 0; Input.mouseDY = 0; Input.wheel = 0;
  };
  window.addEventListener('blur', resetAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resetAll();
      if (TouchUI.mode === 'touch' && AudioSys.ctx && AudioSys.ctx.state === 'running') {
        try { AudioSys.ctx.suspend(); } catch (e) { }
      }
    } else if (TouchUI.mode === 'touch' && Game.started) {
      try { AudioSys.start(); } catch (e) { }
    }
  });

  setInputMode(_isTouchPrimary() ? 'touch' : 'desktop');
}

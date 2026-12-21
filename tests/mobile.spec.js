import { test, expect, devices } from '@playwright/test';
import { loadGame, expectClean, openTouch } from './helpers.js';

test.use({ ...devices['Pixel 7'] });

test('touch device gets touch-only help, touch controls and scaled quality', async ({ page }) => {
  await loadGame(page);
  await expect(page.locator('body')).toHaveAttribute('data-input', 'touch');
  await expect(page.locator('#intro .cta')).toHaveText('tap to explore');

  const hint = await page.locator('#hint').textContent();
  expect(hint).toContain('left stick');
  expect(hint).toContain('drag');
  expect(hint).toContain('jump');
  for (const desktopOnly of ['W A S D', 'Space', 'scroll', 'click', 'double-tap W']) {
    expect(hint).not.toContain(desktopOnly);
  }

  await expect(page.locator('#touch')).toBeHidden();
  await expect(page.locator('#resume')).toBeHidden();

  const quality = await page.evaluate(() => ({
    dpr: __fi.R.dpr, shadow: __fi.R.shadow.size,
    w: __fi.R.W, innerW: innerWidth, canvasW: __fi.R.canvas.width
  }));
  expect(quality.dpr).toBeLessThanOrEqual(1.25);
  expect(quality.dpr).toBe(Math.min(2.625, 1.25));
  expect(quality.shadow).toBe(1024);
  expect(quality.canvasW).toBe(Math.floor(quality.innerW * quality.dpr));

  await page.locator('#intro .cta').tap();
  await expect(page.locator('body')).toHaveClass(/playing/);
  await expect(page.locator('#intro')).toBeHidden();
  await expect(page.locator('#touch')).toBeVisible();
  await expect(page.locator('#joy')).toBeVisible();
  await expect(page.locator('#btnJump')).toBeVisible();
  await expect(page.locator('#btnView')).toBeVisible();
  await expect(page.locator('#btnSound')).toBeVisible();
  await expect(page.locator('#resume')).toBeHidden();
  expect(await page.locator('#hint').textContent()).toContain('left stick');

  await expectClean(page);
});

test('joystick moves the player, full deflection sprints, release stops', async ({ page }) => {
  await loadGame(page);
  await page.locator('#intro').tap();
  await expect(page.locator('#touch')).toBeVisible();

  const box = await page.locator('#joy').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  const touch = await openTouch(page);
  const start = await page.evaluate(() => ({ x: __fi.Player.pos.x, z: __fi.Player.pos.z }));

  await touch.start(1, cx, cy);
  await touch.move(1, cx, cy - box.height * 0.42);
  await expect.poll(() => page.evaluate(() => __fi.Input.touchZ), { timeout: 2_000 }).toBeGreaterThan(0.85);
  const joyInput = await page.evaluate(() => ({ x: __fi.Input.touchX, sprint: __fi.TouchUI.sprint }));
  expect(joyInput.sprint).toBe(true);
  expect(Math.abs(joyInput.x)).toBeLessThan(0.05);
  await page.waitForFunction(
    (s) => Math.hypot(__fi.Player.pos.x - s.x, __fi.Player.pos.z - s.z) > 0.15,
    start,
    { timeout: 10_000 }
  );
  expect(await page.locator('#joyKnob').evaluate((el) => el.style.transform)).toContain('calc');

  await touch.end(1);
  await expect.poll(() => page.evaluate(() => ({
    x: __fi.Input.touchX, z: __fi.Input.touchZ, sprint: __fi.TouchUI.sprint
  })), { timeout: 2_000 }).toEqual({ x: 0, z: 0, sprint: false });
  expect(await page.locator('#joyKnob').evaluate((el) => el.style.transform)).toContain('-50%');

  await expectClean(page);
});

test('joystick recovers if a touch release is lost', async ({ page }) => {
  await loadGame(page);
  await page.locator('#intro').tap();
  await expect(page.locator('#touch')).toBeVisible();

  const box = await page.locator('#joy').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;

  // Press and deflect the stick, then simulate a lost pointerup/pointercancel.
  await page.evaluate(({ cx, cy }) => {
    const joy = document.getElementById('joy');
    joy.dispatchEvent(new PointerEvent('pointerdown', {
      pointerType: 'touch', pointerId: 41, isPrimary: true, bubbles: true, cancelable: true, clientX: cx, clientY: cy
    }));
    joy.dispatchEvent(new PointerEvent('pointermove', {
      pointerType: 'touch', pointerId: 41, isPrimary: true, bubbles: true, cancelable: true, clientX: cx, clientY: cy - 50
    }));
  }, { cx, cy });
  await expect.poll(() => page.evaluate(() => __fi.Input.touchZ)).toBeGreaterThan(0.5);
  expect(await page.evaluate(() => document.getElementById('joy').classList.contains('active'))).toBe(true);

  // The next primary tap anywhere must clear the stale joystick state.
  await page.evaluate(() => {
    document.body.dispatchEvent(new PointerEvent('pointerdown', {
      pointerType: 'touch', pointerId: 42, isPrimary: true, bubbles: true, cancelable: true, clientX: 200, clientY: 200
    }));
  });
  await expect.poll(() => page.evaluate(() => ({
    x: __fi.Input.touchX, z: __fi.Input.touchZ, sprint: __fi.TouchUI.sprint,
    active: document.getElementById('joy').classList.contains('active')
  }))).toEqual({ x: 0, z: 0, sprint: false, active: false });
  expect(await page.locator('#joyKnob').evaluate((el) => el.style.transform)).toContain('-50%');
  await expectClean(page);
});

test('dragging the canvas rotates the camera', async ({ page }) => {
  await loadGame(page);
  await page.locator('#intro').tap();
  await expect(page.locator('#touch')).toBeVisible();

  const before = await page.evaluate(() => ({ yaw: __fi.Player.camYaw, pitch: __fi.Player.camPitch }));
  const vp = page.viewportSize();
  const touch = await openTouch(page);
  const from = { x: vp.width * 0.5, y: vp.height * 0.4 };
  await touch.drag(1, from, { x: from.x + 90, y: from.y + 45 }, 8, 15);

  await page.waitForFunction(
    (b) => __fi.Player.camYaw - b.yaw > 0.12,
    before,
    { timeout: 5_000 }
  );
  const after = await page.evaluate(() => ({ yaw: __fi.Player.camYaw, pitch: __fi.Player.camPitch }));
  expect(after.yaw - before.yaw).toBeGreaterThan(0.12);
  expect(after.pitch - before.pitch).toBeLessThan(-0.05);
  expect(await page.evaluate(() => !!document.pointerLockElement)).toBe(false);

  await expectClean(page);
});

test('jump button jumps, double jumps and hold glides', async ({ page }) => {
  await loadGame(page);
  await page.locator('#intro').tap();
  await expect(page.locator('#touch')).toBeVisible();

  const box = await page.locator('#btnJump').boundingBox();
  const bx = box.x + box.width / 2, by = box.y + box.height / 2;
  const touch = await openTouch(page);
  await page.waitForFunction(() => __fi.Player.grounded, null, { timeout: 10_000 });

  // First tap: jump
  await touch.start(1, bx, by);
  await touch.end(1);
  await page.waitForFunction(() => __fi.Player.jumpsUsed >= 1 && !__fi.Player.grounded, null, { timeout: 10_000 });

  // Second tap: double jump
  await touch.start(2, bx, by);
  await touch.end(2);
  await page.waitForFunction(() => __fi.Player.jumpsUsed >= 2, null, { timeout: 10_000 });

  // Hold: glide
  await touch.start(3, bx, by);
  await page.waitForFunction(() => __fi.Player.gliding === true, null, { timeout: 15_000 });
  expect(await page.evaluate(() => ({
    held: __fi.Input.touchJumpHeld,
    down: document.getElementById('btnJump').classList.contains('down')
  }))).toEqual({ held: true, down: true });

  await touch.end(3);
  await page.waitForFunction(
    () => __fi.Player.gliding === false && __fi.Input.touchJumpHeld === false,
    null,
    { timeout: 10_000 }
  );
  await expectClean(page);
});

test('view and sound buttons toggle, ending overlay hides touch controls', async ({ page }) => {
  await loadGame(page);
  await page.locator('#intro').tap();
  await expect(page.locator('#touch')).toBeVisible();

  await page.locator('#btnView').tap();
  await expect.poll(() => page.evaluate(() => __fi.Player.firstPerson)).toBe(true);
  await expect(page.locator('body')).toHaveClass(/fp/);
  await page.locator('#btnView').tap();
  await expect.poll(() => page.evaluate(() => __fi.Player.firstPerson)).toBe(false);
  await expect(page.locator('body')).not.toHaveClass(/fp/);

  await page.locator('#btnSound').tap();
  await expect(page.locator('body')).toHaveClass(/muted/);
  await expect(page.locator('#btnSound')).toHaveText('sound off');
  await expect(page.locator('#mute')).toBeHidden();
  await page.locator('#btnSound').tap();
  await expect(page.locator('body')).not.toHaveClass(/muted/);
  await expect(page.locator('#btnSound')).toHaveText('sound');

  await page.evaluate(() => {
    __fi.triggerEnding();
    __fi.Game.endingAt = __fi.Game.time;
    __fi.advance(0.1);
  });
  await expect(page.locator('#end')).toHaveClass(/show/);
  await expect(page.locator('body')).toHaveClass(/ending/);
  await expect(page.locator('#touch')).toBeHidden();
  await page.locator('#endBtn').tap();
  await expect(page.locator('#end')).not.toHaveClass(/show/);
  await expect(page.locator('#touch')).toBeVisible();

  await expectClean(page);
});

test.describe('landscape phone', () => {
  test.use({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true });

  test('touch controls fit on screen without overlapping', async ({ page }) => {
    await loadGame(page);
    await page.locator('#intro').tap();
    await expect(page.locator('#touch')).toBeVisible();

    const vp = page.viewportSize();
    const joy = await page.locator('#joy').boundingBox();
    const jump = await page.locator('#btnJump').boundingBox();
    const btns = await page.locator('#touchBtns').boundingBox();
    for (const b of [joy, jump, btns]) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(vp.width + 0.5);
      expect(b.y + b.height).toBeLessThanOrEqual(vp.height + 0.5);
    }
    expect(joy.x + joy.width).toBeLessThan(jump.x);
    expect(btns.y + btns.height).toBeLessThan(jump.y);

    const dims = await page.evaluate(() => ({
      w: __fi.R.W, h: __fi.R.H,
      dw: __fi.R.canvas.clientWidth, dh: __fi.R.canvas.clientHeight
    }));
    expect(dims.dw).toBe(vp.width);
    expect(dims.dh).toBe(vp.height);
    expect(dims.w).toBe(Math.floor(vp.width * 1.25));
    expect(dims.h).toBe(Math.floor(vp.height * 1.25));
    await expectClean(page);
  });
});

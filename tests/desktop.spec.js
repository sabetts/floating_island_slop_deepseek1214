import { test, expect } from '@playwright/test';
import { loadGame, expectClean } from './helpers.js';

test.use({ viewport: { width: 1280, height: 800 } });

test('desktop gets desktop-only help and never sees touch controls', async ({ page }) => {
  await loadGame(page);
  await expect(page.locator('body')).toHaveAttribute('data-input', 'desktop');
  await expect(page.locator('#intro .cta')).toHaveText('click to explore');

  const hint = await page.locator('#hint').textContent();
  expect(hint).toContain('W A S D');
  expect(hint).toContain('double-tap W');
  expect(hint).toContain('Space');
  expect(hint).toContain('scroll');
  expect(hint).toContain('C');
  expect(hint).not.toContain('left stick');
  expect(hint).not.toContain('drag');
  expect(hint).not.toContain('push far');

  await expect(page.locator('#resume')).toHaveText('click to look around');
  await expect(page.locator('#touch')).toBeHidden();
  await expect(page.locator('#joy')).toBeHidden();
  await expect(page.locator('#btnJump')).toBeHidden();

  await page.locator('#intro').click();
  await expect(page.locator('body')).toHaveClass(/playing/);
  await expect(page.locator('#intro')).toBeHidden();
  await expect(page.locator('#touch')).toBeHidden();
  await expect(page.locator('#hint')).toHaveClass(/show/);
  expect(await page.locator('#hint').textContent()).toContain('W A S D');

  const quality = await page.evaluate(() => ({ dpr: __fi.R.dpr, shadow: __fi.R.shadow.size }));
  expect(quality.dpr).toBeLessThanOrEqual(1.6);
  expect(quality.shadow).toBe(2048);
  await expectClean(page);
});

test('keyboard movement, sprint, jump, double jump and view toggle work', async ({ page }) => {
  await loadGame(page);
  await page.keyboard.press('Enter');
  await expect(page.locator('body')).toHaveClass(/playing/);
  await page.waitForFunction(() => __fi.Player.grounded, null, { timeout: 10_000 });

  const start = await page.evaluate(() => ({ x: __fi.Player.pos.x, z: __fi.Player.pos.z }));
  await page.keyboard.down('KeyW');
  await page.waitForFunction(
    (s) => Math.hypot(__fi.Player.pos.x - s.x, __fi.Player.pos.z - s.z) > 0.15,
    start,
    { timeout: 10_000 }
  );
  await page.keyboard.up('KeyW');

  // Double-tap W while forward: sprint engages. Dispatch the pair in one task
  // so software-rendered slow frames can't stretch it past the 300ms window.
  const sprinted = await page.evaluate(() => {
    const fire = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    fire('keydown', 'KeyW');
    fire('keyup', 'KeyW');
    fire('keydown', 'KeyW');
    const s = __fi.Input.sprint;
    fire('keyup', 'KeyW');
    return s;
  });
  expect(sprinted).toBe(true);

  // Jump, then double jump
  await page.waitForFunction(() => __fi.Player.grounded, null, { timeout: 10_000 });
  await page.keyboard.press('Space');
  await page.waitForFunction(() => __fi.Player.jumpsUsed >= 1 && !__fi.Player.grounded, null, { timeout: 10_000 });
  await page.keyboard.press('Space');
  await page.waitForFunction(() => __fi.Player.jumpsUsed >= 2, null, { timeout: 10_000 });

  // View toggles with C / V
  await page.keyboard.press('KeyC');
  await expect(page.locator('body')).toHaveClass(/fp/);
  expect(await page.evaluate(() => __fi.Player.firstPerson)).toBe(true);
  await page.keyboard.press('KeyV');
  await expect.poll(() => page.evaluate(() => __fi.Player.firstPerson)).toBe(false);
  await expect(page.locator('body')).not.toHaveClass(/fp/);

  await expectClean(page);
});

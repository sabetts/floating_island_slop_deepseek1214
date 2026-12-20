import { test, expect } from '@playwright/test';
import { loadGame, expectClean } from './helpers.js';

test.use({ viewport: { width: 1280, height: 800 } });

test('last-used input switches help copy and control visibility', async ({ page }) => {
  await loadGame(page);
  // Stub pointer lock so we can observe requests without relying on headless lock state
  await page.evaluate(() => {
    window.__lockCalls = 0;
    HTMLCanvasElement.prototype.requestPointerLock = function () {
      window.__lockCalls++;
      return Promise.resolve();
    };
  });

  await expect(page.locator('body')).toHaveAttribute('data-input', 'desktop');
  await expect(page.locator('#intro .cta')).toHaveText('click to explore');

  // A touch press switches to touch help and starts without grabbing pointer lock
  await page.evaluate(() => {
    document.getElementById('intro').dispatchEvent(new PointerEvent('pointerdown', {
      pointerType: 'touch', pointerId: 7, bubbles: true, cancelable: true, clientX: 10, clientY: 10
    }));
  });
  await expect(page.locator('body')).toHaveAttribute('data-input', 'touch');
  await expect(page.locator('body')).toHaveClass(/playing/);
  await expect(page.locator('#intro .cta')).toHaveText('tap to explore');
  const touchHint = await page.locator('#hint').textContent();
  expect(touchHint).toContain('left stick');
  expect(touchHint).not.toContain('W A S D');
  expect(touchHint).not.toContain('scroll');
  await expect(page.locator('#touch')).toBeVisible();
  await expect(page.locator('#resume')).toBeHidden();
  await expect(page.locator('#resume')).not.toHaveClass(/show/);
  expect(await page.evaluate(() => window.__lockCalls)).toBe(0);

  // Clicking the canvas in touch mode still does not request pointer lock
  await page.evaluate(() => {
    document.getElementById('scene').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  expect(await page.evaluate(() => window.__lockCalls)).toBe(0);
  await expect(page.locator('#resume')).not.toHaveClass(/show/);

  // Keyboard input switches back to desktop help/UI
  await page.keyboard.press('KeyA');
  await expect(page.locator('body')).toHaveAttribute('data-input', 'desktop');
  await expect(page.locator('#intro .cta')).toHaveText('click to explore');
  const desktopHint = await page.locator('#hint').textContent();
  expect(desktopHint).toContain('W A S D');
  expect(desktopHint).not.toContain('left stick');
  await expect(page.locator('#touch')).toBeHidden();
  await expect(page.locator('#resume')).toHaveClass(/show/);

  // Canvas click requests pointer lock in desktop mode
  await page.evaluate(() => {
    document.getElementById('scene').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  expect(await page.evaluate(() => window.__lockCalls)).toBe(1);

  // Touch again switches back to touch UI and hides the desktop resume hint
  await page.evaluate(() => {
    document.getElementById('scene').dispatchEvent(new PointerEvent('pointerdown', {
      pointerType: 'touch', pointerId: 9, bubbles: true, cancelable: true, clientX: 400, clientY: 300
    }));
  });
  await expect(page.locator('body')).toHaveAttribute('data-input', 'touch');
  await expect(page.locator('#touch')).toBeVisible();
  await expect(page.locator('#resume')).toBeHidden();
  expect(await page.locator('#hint').textContent()).toContain('left stick');

  await expectClean(page);
});

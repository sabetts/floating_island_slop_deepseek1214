import { expect } from '@playwright/test';

// Load the game and wait for boot to finish. Collects uncaught page errors so
// tests can assert the run was clean via expectClean().
export async function loadGame(page) {
  page._pageErrors = [];
  page.on('pageerror', (e) => page._pageErrors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => !!window.__fi, null, { timeout: 30_000 });
  const fatal = (await page.locator('#fatal').textContent()) || '';
  expect(fatal.trim(), 'fatal boot error').toBe('');
}

export async function expectClean(page) {
  expect(page._pageErrors || [], 'uncaught page errors').toEqual([]);
}

// Drives real touch input through CDP so Chromium synthesizes pointer events
// with pointerType === 'touch' (Playwright's touchscreen API only exposes tap).
export async function openTouch(page) {
  const client = await page.context().newCDPSession(page);
  const active = new Map();

  const flush = async (type) => {
    const touchPoints = [...active.entries()].map(([id, p]) => ({
      x: Math.round(p.x), y: Math.round(p.y), id,
      radiusX: 4, radiusY: 4, force: 1
    }));
    await client.send('Input.dispatchTouchEvent', { type, touchPoints });
  };

  return {
    async start(id, x, y) {
      active.set(id, { x, y });
      await flush('touchStart');
    },
    async move(id, x, y) {
      active.set(id, { x, y });
      await flush('touchMove');
    },
    async end(id) {
      active.delete(id);
      await flush('touchEnd');
    },
    async endAll() {
      active.clear();
      await flush('touchEnd');
    },
    async drag(id, from, to, steps = 6, pause = 15) {
      await this.start(id, from.x, from.y);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        await this.move(id, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
        if (pause) await page.waitForTimeout(pause);
      }
      await this.end(id);
    }
  };
}

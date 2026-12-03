import { readFileSync } from 'node:fs';
import { preview } from 'vite';
import { test, expect } from '@playwright/test';
import { canvas, canvasScale, center, item, loadMap, mount, node } from './fixture.js';

test('demo preview serves the application and creates its JSON panel on demand', async ({ page }) => {
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
  const configFile = scripts.preview.match(/--config\s+(\S+)/)?.[1];
  const server = await preview({ configFile, preview: { host: '127.0.0.1', port: 0 } });
  try {
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
    await expect(page.getByRole('tree')).toBeVisible();
    await expect(page.locator('.app-debug pre')).toHaveCount(0);
    await page.locator('.app-debug summary').click();
    await expect(page.locator('.app-debug pre')).toContainText('中心主题');
  } finally {
    await server.close();
  }
});

test('pinch scales from 100% and the minimum; horizontal wheel and page scroll yield to the host', async ({ page }) => {
  await loadMap(page);
  await mount(page);
  async function pinch() {
    await canvas(page).evaluate(el => {
      const send = (type, pointerId, x) => el.dispatchEvent(new PointerEvent(type, {
        bubbles: true, pointerType: 'touch', pointerId, clientX: x, clientY: 130, button: 0,
      }));
      send('pointerdown', 10, 30);
      send('pointerdown', 11, 130);
      send('pointermove', 11, 230);
      send('pointerup', 11, 230);
      send('pointerup', 10, 30);
    });
  }
  await pinch();
  await expect.poll(() => canvasScale(page)).toBeCloseTo(2);
  const minus = page.getByTitle('缩小');
  while (await minus.isEnabled()) await minus.click();
  await pinch();
  await expect.poll(() => canvasScale(page)).toBeCloseTo(0.25);
  await page.evaluate(() => { map.props.pageScroll = true; });
  const defaults = await canvas(page).evaluate(el => [0, 40].map(deltaY => {
    const event = new WheelEvent('wheel', { deltaX: 20, deltaY, bubbles: true, cancelable: true });
    return el.dispatchEvent(event);
  }));
  expect(defaults).toEqual([true, true]);
  await expect.poll(() => canvasScale(page)).toBeCloseTo(0.25);
  await expect(canvas(page)).toHaveCSS('touch-action', 'pan-y');
});

test('two mounted maps keep independent focus, mode, and observers', async ({ page }) => {
  await loadMap(page);
  await page.evaluate(() => {
    window.observations = { added: 0, removed: 0 };
    const Native = window.ResizeObserver;
    window.ResizeObserver = class extends Native {
      observe(...args) { observations.added++; return super.observe(...args); }
      disconnect() { observations.removed++; return super.disconnect(); }
    };
  });
  await mount(page, node('one'));
  await page.evaluate(() => {
    const host = document.createElement('div');
    host.id = 'second';
    document.body.append(host);
    window.secondApp = Vue.createApp({
render: () => Vue.h(XiaodaoMindmap.MindMap, {
        modelValue: { id: 'two', text: 'two', children: [] }, height: 150,
      })
});
    secondApp.mount(host);
  });
  await page.locator('#second [role=tree]').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Tab');
  await expect(page.locator('#second input')).toBeFocused();
  expect(await page.evaluate(() => map.events.length)).toBe(0);
  await page.evaluate(() => { map.unmount(); secondApp.unmount(); });
  expect(await page.evaluate(() => observations)).toEqual({ added: 2, removed: 2 });
});

test('Chromium touch protocol reparents a subtree and scrolls an embedded host', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Uses the Chromium touch input protocol');
  await loadMap(page);
  await mount(page);
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  async function touch(type, points) {
    await session.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  }
  const from = await center(item(page, 'C').locator('.mm-node-rect'));
  await touch('touchStart', [from]);
  await touch('touchMove', [{ x: from.x + 20, y: from.y }]);
  await expect(page.locator('.mm-drag-ghost')).toBeVisible();
  const target = await center(item(page, 'A').locator('.mm-node-rect'));
  await touch('touchMove', [target]);
  await touch('touchEnd', []);
  expect(await page.evaluate(() => map.model.value.children[0].children.map(n => n.id))).toEqual(['A1', 'C']);

  await page.evaluate(() => { map.props.pageScroll = true; document.body.style.height = '2000px'; });
  await touch('touchStart', [{ x: 80, y: 520 }]);
  for (let y = 500; y >= 240; y -= 20) await touch('touchMove', [{ x: 80, y }]);
  await touch('touchEnd', []);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('Chromium input method composition works with native text input events', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Uses the Chromium input method protocol');
  await loadMap(page);
  await mount(page);
  await item(page, 'B').dblclick();
  const session = await page.context().newCDPSession(page);
  await session.send('Input.imeSetComposition', { text: '中文', selectionStart: 2, selectionEnd: 2 });
  await expect(page.getByRole('textbox')).toBeFocused();
  await session.send('Input.insertText', { text: '中文' });
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => map.model.value.children[1].text)).toBe('中文');
});

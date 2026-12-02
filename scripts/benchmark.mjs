import { chromium } from '@playwright/test';
import { loadMap } from '../tests/fixture.js';

const browser = await chromium.launch({ channel: process.env.MINDMAP_CHROMIUM_CHANNEL || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 850 } });
  await loadMap(page);
  console.log('Browser', browser.version(), 'Vue', await page.evaluate(() => Vue.version));
  const rows = [];
  for (const size of [100, 300, 600, 1000]) {
    const result = await page.evaluate(async count => {
      const samples = { mount: [], pan: [], rename: [], dragBody: [], dragBlank: [] };
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      const pointer = (element, type, x, y) => element.dispatchEvent(new PointerEvent(type, {
        pointerId: 1, pointerType: 'mouse', clientX: x, clientY: y, bubbles: true, button: 0,
      }));
      const rectCenter = element => {
        const rect = element.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      };
      for (let round = 0; round < 3; round++) {
        const nodes = Array.from({ length: count }, (_, i) => ({ id: 'n' + i, text: 'n' + i, children: [] }));
        for (let i = 1; i < count; i++) nodes[Math.floor((i - 1) / 4)].children.push(nodes[i]);
        let start = performance.now();
        map.mount(nodes[0]);
        await Vue.nextTick();
        samples.mount.push(performance.now() - start);
        await frame();
        const surface = document.querySelector('.canvas-container');
        pointer(surface, 'pointerdown', 20, 60);
        for (let i = 1; i <= 3; i++) {
          start = performance.now();
          pointer(window, 'pointermove', 20 + i * 6, 60 + i * 6);
          await Vue.nextTick();
          samples.pan.push(performance.now() - start);
        }
        pointer(window, 'pointerup', 38, 78);
        const leaf = document.querySelector('[data-node-id="n' + (count - 1) + '"]');
        leaf.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        await Vue.nextTick();
        const input = document.querySelector('.mm-edit-input');
        input.value = 'changed';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await Vue.nextTick();
        start = performance.now();
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        await Vue.nextTick();
        samples.rename.push(performance.now() - start);
        const from = rectCenter(leaf.querySelector('rect'));
        pointer(leaf, 'pointerdown', from.x, from.y);
        pointer(window, 'pointermove', from.x + 12, from.y);
        await frame();
        await Vue.nextTick();
        // Recenter the camera so that both the root and an empty patch of the
        // canvas are onscreen for every size and tree depth.
        document.querySelector('[title="重置视图"]').click();
        await Vue.nextTick();
        const root = rectCenter(document.querySelector('[data-node-id=n0] rect'));
        const box = surface.getBoundingClientRect();
        for (let i = 0; i < 3; i++) {
          for (const [name, x, y] of [['dragBody', root.x + i, root.y], ['dragBlank', box.left + 5 + i, box.top + 5]]) {
            start = performance.now();
            pointer(window, 'pointermove', x, y);
            await frame();
            await Vue.nextTick();
            samples[name].push(performance.now() - start);
            const highlighted = document.querySelector('.mm-node--drop-target')?.getAttribute('data-node-id');
            if (name === 'dragBody' ? highlighted !== 'n0' : highlighted != null) throw Error('Wrong drag target');
          }
        }
        pointer(window, 'pointercancel', 0, 0);
        map.unmount();
      }
      return Object.fromEntries(Object.entries(samples).map(([name, values]) => {
        values.sort((a, b) => a - b);
        return [name, Number(values[Math.floor(values.length / 2)].toFixed(1))];
      }));
    }, size);
    rows.push({ nodes: size, ...result });
  }
  console.table(rows);
} finally {
  await browser.close();
}

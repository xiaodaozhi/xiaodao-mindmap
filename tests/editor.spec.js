import { test, expect } from '@playwright/test';
import { loadMap, mount, node, item, canvas, canvasScale, model, center, startDrag, pointAt } from './fixture.js';

test.beforeEach(async ({ page }) => { await loadMap(page); await mount(page); });

for (const rootId of ['another-document', 'root']) {
  test('replacement clears drafts and history, root ' + rootId, async ({ page }) => {
    await item(page, 'A').dblclick();
    await page.getByRole('textbox').fill('first edit');
    await page.keyboard.press('Enter');
    await item(page, 'A').dblclick();
    await page.getByRole('textbox').fill('old draft');
    await page.evaluate(id => { map.model.value = { id, text: 'replacement', children: [{ id: 'A', text: 'fresh', children: [] }] }; }, rootId);
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await canvas(page).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+Shift+z');
    expect((await model(page)).children[0].text).toBe('fresh');
    expect(await page.evaluate(() => map.events.length)).toBe(1);
    await expect(page.getByTitle('撤销')).toBeDisabled();
  });
}

test('normal echo retains history, unchanged edit retains redo, nested host edit invalidates both', async ({ page }) => {
  await item(page, 'B').dblclick();
  await page.getByRole('textbox').fill('renamed');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Control+z');
  await item(page, 'B').dblclick();
  await page.keyboard.press('Enter');
  await expect(page.getByTitle('重做')).toBeEnabled();
  expect(await page.evaluate(() => map.events.length)).toBe(2);
  await page.keyboard.press('Control+y');
  await expect(item(page, 'B')).toHaveAttribute('aria-label', 'renamed');
  await page.evaluate(() => { map.model.value.children[1].text = 'external'; });
  await expect(item(page, 'B')).toHaveAttribute('aria-label', 'external');
  await expect(page.getByTitle('撤销')).toBeDisabled();
});

test('collapse button keeps pointer focus clear and shows keyboard focus on its circle', async ({ page }) => {
  const toggle = item(page, 'root').getByRole('button');
  const circle = toggle.locator('circle');
  await pointAt(page, await center(circle));
  await page.mouse.down();
  await expect(toggle).toHaveCSS('outline-style', 'none');
  await expect(circle).toHaveCSS('stroke-width', '1px');
  await page.mouse.up();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(canvas(page)).toBeFocused();

  await page.keyboard.press('Tab');
  await toggle.focus();
  await expect(circle).toHaveCSS('stroke-width', '2px');
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(canvas(page)).toBeFocused();
});

test('visible selection, collapse, paste, add and undo', async ({ page }) => {
  await item(page, 'C').click();
  await page.keyboard.press('Control+x');
  await item(page, 'A1').click();
  await item(page, 'A').getByRole('button').click();
  await expect(item(page, 'A')).toHaveAttribute('aria-selected', 'true');
  await expect(item(page, 'A1')).toHaveCount(0);
  await canvas(page).focus();
  await page.keyboard.press('ArrowRight');
  await expect(item(page, 'A1')).toBeVisible();
  await expect(item(page, 'A')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('textbox')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Control+z');
  await expect(item(page, 'A')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Control+v');
  expect((await model(page)).children[0].children.map(n => n.text)).toEqual(['A1', 'C']);
  expect((await model(page)).children[0].collapsed).toBe(false);
  await page.keyboard.press('Control+v');
  expect(await page.evaluate(() => map.events.at(-1).children[0].children.at(-1).children.length)).toBe(0);
});

test('form buttons, body shortcuts, keyboard exit and blank selection', async ({ page }) => {
  await page.keyboard.press('Tab');
  await expect(page.locator('#before')).toBeFocused();
  await item(page, 'C').click();
  const zoom = page.getByTitle('放大');
  await zoom.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => canvasScale(page)).toBeCloseTo(1.5);
  await expect(page.locator('.canvas-toolbar')).not.toContainText('%');
  await page.getByTitle('缩小').click();
  await expect.poll(() => canvasScale(page)).toBeCloseTo(1);
  await page.getByTitle('缩小').click();
  await expect.poll(() => canvasScale(page)).toBeCloseTo(0.75);
  await page.getByTitle('重置视图').click();
  await expect.poll(() => canvasScale(page)).toBeCloseTo(1);
  await canvas(page).click({ position: { x: 10, y: 10 } });
  await page.keyboard.press('Delete');
  await page.keyboard.press('Tab');
  await expect(page.locator('#after')).toBeFocused();
  await page.evaluate(() => { map.props.editable = false; });
  await zoom.click();
  expect(await page.evaluate(() => [map.submits, map.events.length])).toEqual([0, 0]);
});

test('body hit takes priority; escape, blank and pointercancel make no edits', async ({ page }) => {
  for (const cancel of ['Escape', 'blank', 'pointercancel', 'drop']) {
    if (cancel === 'pointercancel') {
      await page.evaluate(() => window.addEventListener('pointerdown', event => {
        window.testDragPointer = event.pointerId;
      }, { capture: true, once: true }));
    }
    await startDrag(page, 'C');
    const a = await center(item(page, 'A').locator('.mm-node-rect'));
    await pointAt(page, a);
    await expect(item(page, 'A')).toHaveClass(/mm-node--drop-target/);
    if (cancel === 'Escape') await page.keyboard.press('Escape');
    if (cancel === 'blank') await page.mouse.move(5, 75);
    if (cancel === 'pointercancel') await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: window.testDragPointer })));
    await page.mouse.up();
    await expect(page.locator('.mm-drag-ghost')).toHaveCount(0);
    expect(await page.evaluate(() => map.events.length)).toBe(cancel === 'drop' ? 1 : 0);
  }
  expect((await model(page)).children[0].children.map(n => n.id)).toEqual(['A1', 'C']);
  await canvas(page).focus();
  await page.keyboard.press('Control+z');
  expect((await model(page)).children.map(n => n.id)).toEqual(['A', 'B', 'C']);
});

test('gap insertion and collapsed destination use the preview slot', async ({ page }) => {
  await startDrag(page, 'C');
  const a = await center(item(page, 'A').locator('.mm-node-rect'));
  const b = await center(item(page, 'B').locator('.mm-node-rect'));
  await page.mouse.move(a.x, (a.y + b.y) / 2);
  await expect(item(page, 'root')).toHaveClass(/mm-node--drop-target/);
  await page.mouse.up();
  expect((await model(page)).children.map(n => n.id)).toEqual(['A', 'C', 'B']);
  await item(page, 'A').getByRole('button').click();
  await startDrag(page, 'C');
  await pointAt(page, await center(item(page, 'A').locator('.mm-node-rect')));
  await page.mouse.up();
  expect((await model(page)).children[0].children.map(n => n.id)).toEqual(['A1', 'C']);
  expect((await model(page)).children[0].collapsed).toBe(false);
});

test('composition Enter preserves the candidate, confirmed text commits once', async ({ page }) => {
  await item(page, 'B').dblclick();
  const input = page.getByRole('textbox');
  const prevented = await input.evaluate(el => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    el.value = '中文';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    const enter = new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true });
    el.dispatchEvent(enter);
    return enter.defaultPrevented;
  });
  expect(prevented).toBe(false);
  await expect(input).toBeFocused();
  await input.dispatchEvent('compositionend');
  await page.keyboard.press('Enter');
  expect((await model(page)).children[1].text).toBe('中文');
  expect(await page.evaluate(() => map.events.length)).toBe(1);
});

test('browse collapse stays local; toolbar and full titles remain accessible in a small map', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 500 });
  const long = '跨团队项目评估'.repeat(12);
  await mount(page, node('root', [node('A', [node('A1')], { text: long })]), { editable: false, height: 110, width: 280 });
  await item(page, 'A').getByRole('button').dispatchEvent('click');
  await expect(item(page, 'A1')).toHaveCount(0);
  expect(await page.evaluate(() => map.events.length)).toBe(0);
  await expect(item(page, 'A')).toHaveAccessibleName(long);
  expect(await item(page, 'A').locator('title').textContent()).toBe(long);
  expect(await item(page, 'A').locator('.mm-node-text').evaluate(e => e.scrollWidth > e.clientWidth)).toBe(true);
  expect(await item(page, 'A').locator('.mm-label').evaluate(e => getComputedStyle(e).overflow)).toBe('hidden');
  await page.getByTitle('重置视图').click();
  await page.evaluate(() => { map.props.editable = true; });
  await expect(item(page, 'A1')).toHaveCount(1);
  const word = 'Implementation'.repeat(12);
  await page.evaluate(text => {
    map.model.value.children[0].text = text;
    map.props.locale = 'en-US';
    map.props.style = { '--mm-bg': '#263344' };
  }, word);
  await page.getByTitle('Zoom In').click();
  await expect.poll(() => canvasScale(page)).toBeCloseTo(1.5);
  await expect(page.locator('.mindmap-wrapper')).toHaveCSS('background-color', 'rgb(38, 51, 68)');
  await expect(item(page, 'A')).toHaveAccessibleName(word);
  expect(await item(page, 'A').locator('.mm-node-text').evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
});

test('2000-level chain can load, update, undo and follow keyboard focus', async ({ page }) => {
  await page.evaluate(() => {
    let root = { id: 'last', text: 'end', children: [] };
    for (let i = 1998; i >= 0; i--)root = { id: 'n' + i, text: 'n' + i, children: [root] };
    map.mount(root);
  });
  await expect(page.getByRole('treeitem')).toHaveCount(2000);
  await canvas(page).focus();
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowRight');
  const selected = page.locator('[aria-selected=true] .mm-node-rect');
  const pt = await center(selected);
  const box = await canvas(page).boundingBox();
  expect(pt.x).toBeLessThan(box.x + box.width);
  await page.keyboard.press('F2');
  await page.getByRole('textbox').fill('deep update');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Control+z');
  await expect(page.locator('[aria-selected=true]')).toHaveAttribute('aria-label', 'n9');
});

test('release resolves the final coordinates and changing mode discards a pending drag', async ({ page }) => {
  await startDrag(page, 'C');
  const a = await center(item(page, 'A').locator('.mm-node-rect'));
  const b = await center(item(page, 'B').locator('.mm-node-rect'));
  await pointAt(page, a);
  await expect(item(page, 'A')).toHaveClass(/mm-node--drop-target/);
  await pointAt(page, b);
  await page.mouse.up();
  expect((await model(page)).children[1].children.map(n => n.id)).toEqual(['C']);
  await startDrag(page, 'C');
  await page.evaluate(() => { map.props.editable = false; });
  await page.mouse.up();
  expect(await page.evaluate(() => map.events.length)).toBe(1);
  await expect(page.locator('.mm-drag-ghost')).toHaveCount(0);
});

test('copy creates independent subtree IDs and metadata survives redo', async ({ page }) => {
  await mount(page, node('root', [node('original', [node('leaf')], { meta: { tags: ['project'] } }), node('target')]));
  await item(page, 'original').click();
  await page.keyboard.press('Control+c');
  await item(page, 'target').click();
  await page.keyboard.press('Control+v');
  const copy = (await model(page)).children[1].children[0];
  expect(copy.id).not.toBe('original');
  expect(copy.children[0].id).not.toBe('leaf');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+Shift+z');
  expect((await model(page)).children[1].children[0]).toEqual(copy);
  await page.evaluate(() => { map.model.value.children[1].children[0].meta.tags.push('updated'); });
  await expect(page.getByTitle('撤销')).toBeDisabled();
  expect((await model(page)).children[0].meta.tags).toEqual(['project']);
});

test('layout centers subtrees and keeps vertical gaps after collapsing a branch', async ({ page }) => {
  await mount(page, node('root', [node('left', [node('L1'), node('L2')]), node('right', [node('R')])]));
  const positions = () => page.locator('.mm-node-group').evaluateAll(groups =>
    Object.fromEntries(groups.map(g => {
      const rect = g.querySelector('.mm-node-rect');
      return [g.getAttribute('data-node-id'), [Number(rect.getAttribute('x')), Number(rect.getAttribute('y'))]];
    })));
  const before = await positions();
  expect(before.root).toEqual([0, 0]);
  expect(before.left).toEqual([200, -28]);
  expect(before.L1).toEqual([400, -56]);
  expect(before.L2).toEqual([400, 0]);
  expect(before.R).toEqual([400, 56]);
  await item(page, 'left').getByRole('button').click();
  const after = await positions();
  expect(after.left).toEqual([200, -28]);
  expect(after.right).toEqual([200, 28]);
  expect(after.R).toEqual([400, 28]);
});

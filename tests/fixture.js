import { resolve } from 'node:path';

export async function loadMap(page) {
  await page.setContent('<style>body{margin:0}#mount{width:1000px;height:680px}</style><form id="host"><button type="button" id="before">Before</button><div id="mount"></div><button type="button" id="after">After</button></form>');
  await page.addScriptTag({ path: resolve('node_modules/vue/dist/vue.global.prod.js') });
  await page.addScriptTag({ path: resolve('dist/xiaodao-mindmap.umd.cjs') });
  await page.addStyleTag({ path: resolve('dist/style.css') });
  await page.evaluate(() => {
    let app;
    window.map = {
      mount(root, props = {}) {
        app?.unmount();
        this.model = Vue.ref(root);
        this.props = Vue.reactive(props);
        this.events = [];
        this.submits = 0;
        app = Vue.createApp({
          render: () => Vue.h(XiaodaoMindmap.MindMap, {
            modelValue: this.model.value,
            ...this.props,
            'onUpdate:modelValue': value => { this.events.push(value); this.model.value = value; },
          })
        });
        app.mount('#mount');
      },
      unmount() { app.unmount(); app = null; },
    };
    document.querySelector('form').onsubmit = event => { event.preventDefault(); map.submits++; };
  });
}

export const node = (id, children = [], extra = {}) => ({ id, text: id, children, ...extra });
export const sample = () => node('root', [node('A', [node('A1')]), node('B'), node('C')]);
export async function mount(page, root = sample(), props = {}) {
  await page.evaluate(([tree, options]) => map.mount(tree, options), [root, props]);
}
export const item = (page, id) => page.locator('[data-node-id="' + id + '"]');
export const canvas = page => page.getByRole('tree');
export const canvasScale = page => canvas(page).locator(':scope > svg').evaluate(svg => svg.getScreenCTM().a);
export const model = page => page.evaluate(() => map.model.value);
export async function center(locator) {
  const box = await locator.boundingBox();
  if (!box) throw Error('Expected a visible element');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
export async function pointAt(page, point) {
  await page.mouse.move(point.x, point.y);
}
export async function startDrag(page, id) {
  const from = await center(item(page, id).locator('.mm-node-rect'));
  await pointAt(page, from);
  await page.mouse.down();
  await page.mouse.move(from.x + 12, from.y);
  await page.locator('.mm-drag-ghost').waitFor();
}

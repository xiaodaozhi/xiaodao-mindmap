import assert from 'node:assert/strict';
import { accessSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import MindMap, { MindMap as named } from 'xiaodao-mindmap';

const require = createRequire(import.meta.url);
assert.equal(named, MindMap);
assert.ok(require('xiaodao-mindmap').MindMap);
accessSync(require.resolve('xiaodao-mindmap/style.css'));
const modelValue = { id: 'root', text: 'Consumer root', children: [] };
const html = await renderToString(createSSRApp({ render: () => h(MindMap, { modelValue }) }));
assert.match(html, /role="treeitem"/);
assert.match(html, /Consumer root/);

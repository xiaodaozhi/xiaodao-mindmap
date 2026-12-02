import type { MindMapNode } from '../types';
import { generateUuid } from '../utils/idGenerator';

function cloneFields(node: MindMapNode): MindMapNode {
  const { children, ...fields } = node;
  // Hosts can attach JSON metadata to nodes. Keep it isolated in snapshots.
  for (const [key, value] of Object.entries(fields)) {
    if (value && typeof value === 'object') {
      Object.assign(fields, { [key]: JSON.parse(JSON.stringify(value)) });
    }
  }
  return { ...fields, children: [] };
}

export function deepClone(root: MindMapNode, freshIds = false): MindMapNode {
  const copy = cloneFields(root);
  const stack = [{ source: root, target: copy }];
  while (stack.length) {
    const { source, target } = stack.pop()!;
    if (freshIds) target.id = generateUuid();
    for (const child of source.children) {
      const next = cloneFields(child);
      target.children.push(next);
      stack.push({ source: child, target: next });
    }
  }
  return copy;
}

// Read reactive fields even on an exact v-model echo so later in-place edits
// remain observable without a recursive Vue deep watcher.
export function matchesModel(input: MindMapNode, expected: MindMapNode): boolean {
  const stack = [[input, expected]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const keys = Object.keys(a) as (keyof MindMapNode)[];
    if (keys.length !== Object.keys(b).length || a.children.length !== b.children.length) return false;
    for (const key of keys) {
      if (key === 'children') continue;
      const value = a[key];
      if (value !== b[key] && (typeof value !== 'object' || JSON.stringify(value) !== JSON.stringify(b[key]))) return false;
    }
    for (let i = 0; i < a.children.length; i++) stack.push([a.children[i], b.children[i]]);
  }
  return true;
}

export const generateId = generateUuid;

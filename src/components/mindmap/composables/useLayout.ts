import type { Connection, LayoutNode, MindMapNode } from '../types';

const WIDTH = 120;
const HEIGHT = 36;
const STEP = 200;
const GAP = 20;

export interface PlacedNode extends LayoutNode {
  source: MindMapNode;
  parent?: PlacedNode;
  children: PlacedNode[];
  subtreeHeight: number;
  order: number;
}

export function layoutTree(root: MindMapNode, hiddenId: string | null = null) {
  const nodes: PlacedNode[] = [];
  const byId = new Map<string, PlacedNode>();
  const columns: PlacedNode[][] = [];
  const connections: Connection[] = [];
  const stack: { source: MindMapNode; parent?: PlacedNode }[] = [{ source: root }];
  while (stack.length) {
    const { source, parent } = stack.pop()!;
    const depth = parent ? parent.depth + 1 : 0;
    const node: PlacedNode = {
      ...source, source, parent, depth, order: nodes.length, x: depth * STEP, y: 0,
      width: WIDTH, height: HEIGHT, subtreeHeight: HEIGHT, children: [],
    };
    parent?.children.push(node);
    nodes.push(node);
    byId.set(node.id, node);
    (columns[depth] ??= []).push(node);
    if (!node.collapsed) {
      for (let i = source.children.length - 1; i >= 0; i--) {
        const child = source.children[i]!;
        if (child.id !== hiddenId) stack.push({ source: child, parent: node });
      }
    }
  }

  // Each subtree is centered on its root. Its height suffices to pack the
  // children exactly as their bounding rectangles would, including singletons.
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i]!;
    if (node.children.length) {
      node.subtreeHeight = node.children.reduce((sum, child) => sum + child.subtreeHeight + GAP, -GAP);
    }
  }
  for (const node of nodes) {
    let top = node.y + (HEIGHT - node.subtreeHeight) / 2;
    for (const child of node.children) {
      child.y = top + (child.subtreeHeight - HEIGHT) / 2;
      child.parentX = node.x + WIDTH;
      child.parentY = node.y + HEIGHT / 2;
      connections.push({
        from: { x: child.parentX, y: child.parentY },
        to: { x: child.x, y: child.y + HEIGHT / 2 },
      });
      top += child.subtreeHeight + GAP;
    }
  }
  return { nodes, byId, columns, connections };
}

function firstAfter(nodes: PlacedNode[], before: (node: PlacedNode) => boolean) {
  let low = 0;
  let high = nodes.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (before(nodes[mid]!)) low = mid + 1;
    else high = mid;
  }
  return low;
}

export function findDrop(columns: PlacedNode[][], x: number, y: number) {
  const depth = Math.floor(x / STEP);
  const column = columns[depth] ?? [];
  const body = column[firstAfter(column, n => n.y + HEIGHT < y)];
  let target: PlacedNode | undefined;
  if (body && x <= body.x + WIDTH && y >= body.y) target = body;

  // Check nearby columns from nearest to farthest only after testing the body.
  for (let d = depth; !target && d >= Math.max(0, depth - 2); d--) {
    const candidates = columns[d] ?? [];
    const i = firstAfter(candidates, n => n.y + (HEIGHT + n.subtreeHeight) / 2 + GAP / 2 < y);
    for (const node of candidates.slice(i, i + 2)) {
      if (x <= node.x + WIDTH) continue;
      const first = node.children[0];
      const last = node.children[node.children.length - 1];
      const nearChildren = first && last && x <= first.x + WIDTH + GAP / 2
        && y >= first.y - GAP / 2 && y <= last.y + HEIGHT + GAP / 2;
      const beside = x < node.x + WIDTH + 300 && y >= node.y && y <= node.y + HEIGHT;
      if (nearChildren || beside) { target = node; break; }
    }
  }
  if (!target) return null;
  const children = target.children;
  const index = target === body ? children.length : firstAfter(children, n => n.y + HEIGHT / 2 <= y);
  const next = children[index];
  const prev = children[index - 1];
  let top = target.y;
  if (prev && next) top = (prev.y + next.y) / 2;
  else if (prev) top = prev.y + HEIGHT + GAP;
  else if (next) top = next.y - HEIGHT - GAP;
  return {
    target,
    beforeId: next?.id,
    from: { x: target.x + WIDTH, y: target.y + HEIGHT / 2 },
    placeholder: { x: target.x + STEP, y: top },
  };
}

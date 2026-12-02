import { shallowReactive, computed } from 'vue';
import type { MindMapNode } from '../types';
import { deepClone } from './utils';

export function useUndoRedo(getCurrentNode: () => MindMapNode, onRestore: (node: MindMapNode) => void) {
  const undoStack = shallowReactive<MindMapNode[]>([]);
  const redoStack = shallowReactive<MindMapNode[]>([]);
  const maxStackSize = 50;

  const canUndo = computed(() => undoStack.length > 0);
  const canRedo = computed(() => redoStack.length > 0);

  function pushState() {
    const snapshot = deepClone(getCurrentNode());
    undoStack.push(snapshot);
    if (undoStack.length > maxStackSize) {
      undoStack.shift();
    }
    redoStack.length = 0;
  }

  function undo() {
    if (!canUndo.value) return;
    redoStack.push(deepClone(getCurrentNode()));
    const prev = undoStack.pop()!;
    onRestore(prev);
  }

  function redo() {
    if (!canRedo.value) return;
    undoStack.push(deepClone(getCurrentNode()));
    const next = redoStack.pop()!;
    onRestore(next);
  }

  function clearHistory() {
    undoStack.length = 0;
    redoStack.length = 0;
  }

  return { clearHistory, canUndo, canRedo, pushState, undo, redo };
}

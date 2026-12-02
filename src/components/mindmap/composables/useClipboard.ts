import { shallowRef } from 'vue';
import type { MindMapNode, ClipboardData } from '../types';
import { deepClone } from './utils';

export function useClipboard() {
  const clipboard = shallowRef<ClipboardData | null>(null);

  function copyNode(node: MindMapNode) {
    clipboard.value = {
      node: deepClone(node),
      isCut: false,
    };
  }

  function cutNode(node: MindMapNode) {
    clipboard.value = {
      node: deepClone(node),
      isCut: true,
    };
  }

  function pasteNode(): MindMapNode | null {
    if (!clipboard.value) return null;
    return deepClone(clipboard.value.node, true);
  }

  function consumeCut() {
    if (clipboard.value?.isCut) {
      clipboard.value = null;
    }
  }

  return { consumeCut, clipboard, copyNode, cutNode, pasteNode };
}

import type { ComponentOptionsMixin, DefineComponent } from 'vue';
import MindMapComponent from './components/mindmap/MindMap.vue';
import type {
  MindMapNode,
  MindMapProps,
  LayoutNode,
  Connection,
  ClipboardData,
} from './components/mindmap/types';

// Keep the public declaration within the DefineComponent contract shared by Vue 3.4 and 3.5.
const MindMap: DefineComponent<MindMapProps, {}, {}, {}, {}, ComponentOptionsMixin, ComponentOptionsMixin, {
  'update:modelValue': (value: MindMapNode) => void;
}> = MindMapComponent;

export { MindMap };
export default MindMap;

export type { MindMapProps, MindMapNode, LayoutNode, Connection, ClipboardData };

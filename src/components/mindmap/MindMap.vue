<template>
  <div
    :class="['mindmap-wrapper', `mindmap-theme-${theme}`, { 'mindmap-readonly': !editable }]"
    :style="wrapperStyle"
  >
    <div class="canvas-toolbar">
      <button
        type="button"
        v-if="editable"
        class="canvas-tb-btn"
        :disabled="!canUndo"
        :title="t('toolbar.undo')"
        @click="undo"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        ><path d="M3 10h10a5 5 0 0 1 0 10H9" /><polyline points="7 6 3 10 7 14" /></svg>
      </button>
      <button
        type="button"
        v-if="editable"
        class="canvas-tb-btn"
        :disabled="!canRedo"
        :title="t('toolbar.redo')"
        @click="redo"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        ><path d="M21 10H11a5 5 0 0 0 0 10h4" /><polyline points="17 6 21 10 17 14" /></svg>
      </button>
      <button
        type="button"
        class="canvas-tb-btn"
        :disabled="zoomIndex >= zoomLevels.length - 1"
        :title="t('toolbar.zoomIn')"
        @click="zoomInCenter"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        ><circle
          cx="11"
          cy="11"
          r="8"
        /><line
          x1="21"
          y1="21"
          x2="16.65"
          y2="16.65"
        /><line
          x1="11"
          y1="8"
          x2="11"
          y2="14"
        /><line
          x1="8"
          y1="11"
          x2="14"
          y2="11"
        /></svg>
      </button>
      <span class="mm-zoom-level">{{ zoomLevel }}%</span>
      <button
        type="button"
        class="canvas-tb-btn"
        :disabled="zoomIndex <= 0"
        :title="t('toolbar.zoomOut')"
        @click="zoomOutCenter"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        ><circle
          cx="11"
          cy="11"
          r="8"
        /><line
          x1="21"
          y1="21"
          x2="16.65"
          y2="16.65"
        /><line
          x1="8"
          y1="11"
          x2="14"
          y2="11"
        /></svg>
      </button>
      <button
        type="button"
        class="canvas-tb-btn"
        :title="t('toolbar.resetView')"
        @click="resetView"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        ><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" /></svg>
      </button>
      <button
        type="button"
        v-if="editable && selectedNodeId !== null"
        class="canvas-tb-btn"
        :title="t('toolbar.addChild')"
        @click="addChild"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        ><line
          x1="12"
          y1="5"
          x2="12"
          y2="19"
        /><line
          x1="5"
          y1="12"
          x2="19"
          y2="12"
        /></svg>
      </button>
      <button
        type="button"
        v-if="editable && selectedNodeId !== null"
        class="canvas-tb-btn"
        :title="t('toolbar.edit')"
        @click="editSelectedNode"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        ><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
      </button>
      <button
        type="button"
        v-if="editable && selectedNodeId !== null && selectedNodeId !== innerRoot.id"
        class="canvas-tb-btn"
        :title="t('toolbar.delete')"
        @click="deleteNode"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        ><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg>
      </button>
    </div>

    <div
      ref="containerRef"
      class="canvas-container"
      :class="{ 'canvas-page-scroll': pageScroll }"
      tabindex="0"
      role="tree"
      :aria-label="t('canvas.label')"
      :aria-activedescendant="nodeDomId(selectedNode())"
      @keydown="handleCanvasKey"
      @pointerdown="onPointerDown"
      @wheel="onCanvasWheel"
    >
      <svg
        role="presentation"
        width="100%"
        height="100%"
        :viewBox="`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`"
      >
        <!-- Connections -->
        <g v-if="layout.connections.length > 0" v-memo="[layout.connections]">
          <path
            v-for="(conn, idx) in layout.connections"
            :key="'conn-' + idx"
            :d="getBezierPath(conn.from, conn.to)"
            fill="none"
            :stroke="'var(--mm-line-color)'"
            stroke-width="1.5"
          />
        </g>

        <!-- Nodes -->
        <g
          v-for="ln in layout.nodes"
          :key="ln.id"
          v-memo="[ln, domPrefix, selectedNodeId === ln.id, editingNodeId === ln.id, dropTargetId === ln.id, editable, locale, editingNodeId === ln.id && editText]"
          :class="['mm-node-group', nodeClass(ln), nodeDragClass(ln)]"
          :id="nodeDomId(ln)"
          :data-node-id="ln.id"
          role="treeitem"
          tabindex="-1"
          :aria-label="ln.text"
          :aria-level="ln.depth + 1"
          :aria-selected="selectedNodeId === ln.id"
          :aria-expanded="ln.source.children.length ? !ln.collapsed : undefined"
          @focus.self="selectNode(ln.id, true)"
          @dblclick.stop="editable && startEdit(ln)"
        >
          <title>{{ ln.text }}</title>
          <!-- Node background -->
          <rect
            :x="ln.x"
            :y="ln.y"
            :width="ln.width"
            :height="ln.height"
            :rx="nodeRadius(ln)"
            :ry="nodeRadius(ln)"
            :fill="nodeFill(ln)"
            :stroke="nodeStrokeStyle(ln)"
            :stroke-width="nodeStrokeWidth(ln)"
            class="mm-node-rect"
          />

          <!-- Text or editing input -->
          <foreignObject
            v-if="editable && editingNodeId === ln.id"
            :x="ln.x"
            :y="ln.y"
            :width="ln.width"
            :height="ln.height"
          >
            <input
              ref="editInputRef"
              v-model="editText"
              xmlns="http://www.w3.org/1999/xhtml"
              :class="['mm-edit-input', nodeClass(ln)]"
              @blur="finishEdit"
              :aria-label="t('toolbar.edit')"
              @keydown="onEditKey"
              @mousedown.stop
              @touchstart.stop
              @touchmove.stop
              @touchend.stop
            >
          </foreignObject>

          <foreignObject v-else :x="ln.x + 4" :y="ln.y" :width="ln.width - 8" :height="ln.height"
            class="mm-label" aria-hidden="true"
          >
            <div xmlns="http://www.w3.org/1999/xhtml" class="mm-label-box" :style="{
              color: nodeTextFill(ln), fontSize: nodeFontSize(ln) + 'px', fontWeight: nodeFontWeight(ln),
            }">
              <span dir="auto" class="mm-node-text">{{ ln.text || ' ' }}</span>
            </div>
          </foreignObject>

          <!-- Collapse/expand toggle -->
          <g
            v-if="ln.source.children.length"
            class="mm-collapse-btn"
            role="button"
            tabindex="-1"
            :aria-label="t(ln.collapsed ? 'node.expand' : 'node.collapse')"
            :aria-expanded="!ln.collapsed"
            @pointerdown.stop
            @dblclick.stop
            @click.stop="toggleCollapse(ln)"
            @keydown.enter.stop.prevent="toggleCollapse(ln)"
            @keydown.space.stop.prevent="toggleCollapse(ln)"
          >
            <rect :x="ln.x + ln.width" :y="ln.y" width="24" :height="ln.height" fill="transparent" />
            <circle
              :cx="ln.x + ln.width + 8"
              :cy="ln.y + ln.height / 2"
              r="7"
              :fill="'var(--mm-toolbar-bg)'"
              :stroke="'var(--mm-line-color)'"
              stroke-width="1"
            />
            <!-- collapsed: show + to expand -->
            <template v-if="ln.collapsed">
              <line
                :x1="ln.x + ln.width + 5"
                :y1="ln.y + ln.height / 2"
                :x2="ln.x + ln.width + 11"
                :y2="ln.y + ln.height / 2"
                :stroke="'var(--mm-line-color)'"
                stroke-width="1.5"
                stroke-linecap="round"
              />
              <line
                :x1="ln.x + ln.width + 8"
                :y1="ln.y + ln.height / 2 - 3"
                :x2="ln.x + ln.width + 8"
                :y2="ln.y + ln.height / 2 + 3"
                :stroke="'var(--mm-line-color)'"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </template>
            <!-- expanded: show − to collapse -->
            <line
              v-else
              :x1="ln.x + ln.width + 5"
              :y1="ln.y + ln.height / 2"
              :x2="ln.x + ln.width + 11"
              :y2="ln.y + ln.height / 2"
              :stroke="'var(--mm-line-color)'"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </g>
        </g>

        <!-- Drop indicator (dashed placeholder child + connection) -->
        <g
          v-if="isDragging && drop"
          class="mm-drop-indicator"
        >
          <path
            :d="getBezierPath(drop.from, { x: drop.placeholder.x, y: drop.placeholder.y + 18 })"
            fill="none"
            stroke="#16a34a"
            stroke-width="2"
            stroke-dasharray="6, 3"
          />
          <rect
            :x="drop.placeholder.x"
            :y="drop.placeholder.y"
            width="120"
            height="36"
            rx="4"
            ry="4"
            fill="none"
            stroke="#16a34a"
            stroke-width="2"
            stroke-dasharray="6, 3"
          />
        </g>

        <!-- Drag ghost: follows the cursor -->
        <g
          v-if="isDragging && draggedNodeText"
          class="mm-drag-ghost"
        >
          <rect
            :x="dragMouseSvgPos.x - 60"
            :y="dragMouseSvgPos.y - 18"
            width="120"
            height="36"
            rx="4"
            ry="4"
            fill="var(--mm-node-bg)"
            stroke="var(--mm-selected-border)"
            stroke-width="2"
            stroke-dasharray="5, 3"
            opacity="0.75"
          />
          <foreignObject :x="dragMouseSvgPos.x - 56" :y="dragMouseSvgPos.y - 18"
            width="112" height="36" class="mm-label" aria-hidden="true"
          >
            <div xmlns="http://www.w3.org/1999/xhtml" class="mm-label-box mm-ghost-label">
              <span dir="auto" class="mm-node-text">{{ draggedNodeText }}</span>
            </div>
          </foreignObject>
        </g>
      </svg>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, triggerRef, toRaw, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import type { MindMapNode, MindMapProps, LayoutNode } from './types';
import { useI18n } from './composables/useI18n';
import { useUndoRedo } from './composables/useUndoRedo';
import { useClipboard } from './composables/useClipboard';
import { useKeyboard } from './composables/useKeyboard';
import { layoutTree, findDrop, type PlacedNode } from './composables/useLayout';
import { deepClone, generateId, matchesModel } from './composables/utils';

const props = withDefaults(defineProps<MindMapProps>(), {
  editable: true,
  theme: 'light',
  locale: 'zh-CN',
});

const emit = defineEmits<{
  'update:modelValue': [value: MindMapNode];
}>();

// --- Wrapper style ---
const wrapperStyle = computed(() => {
  const style: Record<string, string> = {
    background: 'var(--mm-bg)',
  };
  if (props.width !== undefined) {
    style.width = typeof props.width === 'number' ? `${props.width}px` : props.width;
  }
  if (props.height !== undefined) {
    style.height = typeof props.height === 'number' ? `${props.height}px` : props.height;
  }
  return style;
});

// --- i18n ---
const localeRef = computed(() => props.locale || 'zh-CN');
const { t } = useI18n(localeRef);

// --- Internal reactive data ---
const innerRoot = shallowRef<MindMapNode>(props.modelValue);
const browseRoot = shallowRef<MindMapNode | null>(null);
let lastEmitted: MindMapNode | undefined;
let expectedEcho: MindMapNode | undefined;

function emitUpdate() {
  triggerRef(innerRoot);
  expectedEcho = innerRoot.value;
  lastEmitted = deepClone(innerRoot.value);
  emit('update:modelValue', lastEmitted);
}

const { canUndo, canRedo, pushState, undo, redo, clearHistory } = useUndoRedo(
  () => innerRoot.value,
  node => {
    let selection = selectedNode();
    cancelEdit();
    resetDragState();
    innerRoot.value = node;
    while (selection && !layout.value.byId.has(selection.id)) selection = selection.parent;
    selectNode(selection?.id ?? null, true);
    emitUpdate();
  },
);
const { clipboard, copyNode, cutNode, pasteNode, consumeCut } = useClipboard();

// --- State ---
const selectedNodeId = ref<string | null>(null);
const editingNodeId = ref<string | null>(null);
const editText = ref('');
const editInputRef = ref<HTMLInputElement[]>();
const isNewNodeEdit = ref(false);

const containerRef = ref<HTMLElement>();
const domPrefix = ref('');
function nodeDomId(node?: PlacedNode) {
  return domPrefix.value && node ? `${domPrefix.value}-${node.order}` : undefined;
}

const isDragging = ref(false);
const dragNodeId = ref<string | null>(null);
const dragStartPos = ref({ x: 0, y: 0 });
const dragMouseSvgPos = ref({ x: 0, y: 0 });
const draggedNodeText = ref('');
const drop = shallowRef<ReturnType<typeof findDrop>>(null);
const dropTargetId = computed(() => drop.value?.target.id);
const layout = computed(() => layoutTree(browseRoot.value ?? innerRoot.value,
  isDragging.value ? dragNodeId.value : null));

function selectedNode() {
  return selectedNodeId.value === null ? undefined : layout.value.byId.get(selectedNodeId.value);
}

watch(() => props.editable, () => {
  browseRoot.value = null;
  cancelEdit();
  selectNode(null);
  resetDragState();
});

// --- ViewBox / Panning / Zoom ---
const zoomLevels = [10, 25, 33, 50, 75, 100, 150, 200, 300, 500, 700, 1000];
const defaultZoomIndex = zoomLevels.indexOf(100);
const zoomIndex = ref(defaultZoomIndex);
const zoomLevel = computed(() => zoomLevels[zoomIndex.value]);

const viewBox = ref({ x: 0, y: 0, w: 1000, h: 700 });
const isPanning = ref(false);
const panViewStart = ref({ x: 0, y: 0 });
const containerRect = ref({ width: 1000, height: 700 });

function updateContainerRect() {
  if (containerRef.value) {
    const rect = containerRef.value.getBoundingClientRect();
    containerRect.value = { width: rect.width, height: rect.height };
  }
}

function applyZoom() {
  const w = containerRect.value.width / ((zoomLevel.value ?? 100) / 100);
  const h = containerRect.value.height / ((zoomLevel.value ?? 100) / 100);
  viewBox.value = { ...viewBox.value, w, h };
}

function zoomAtPoint(clientX: number, clientY: number, newIndex: number) {
  if (!containerRef.value) return;
  const rect = containerRef.value.getBoundingClientRect();
  const mx = (clientX - rect.left) / rect.width;   // 0..1
  const my = (clientY - rect.top) / rect.height;   // 0..1

  const oldW = containerRect.value.width / ((zoomLevel.value ?? 100) / 100);
  const oldH = containerRect.value.height / ((zoomLevel.value ?? 100) / 100);

  const svgX = viewBox.value.x + mx * oldW;
  const svgY = viewBox.value.y + my * oldH;

  zoomIndex.value = newIndex;
  const newScale = (zoomLevel.value ?? 100) / 100;
  const newW = containerRect.value.width / newScale;
  const newH = containerRect.value.height / newScale;

  viewBox.value = {
    x: svgX - mx * newW,
    y: svgY - my * newH,
    w: newW,
    h: newH,
  };
}

function selectNode(id: string | null, reveal = false) {
  selectedNodeId.value = id;
  const node = reveal && selectedNode();
  if (!node || !containerRef.value) return;
  const box = viewBox.value;
  const margin = Math.min(12, box.w / 8, box.h / 8);
  if (node.x < box.x + margin) box.x = node.x - margin;
  else if (node.x + node.width > box.x + box.w - margin) box.x = node.x + node.width - box.w + margin;
  if (node.y < box.y + margin) box.y = node.y - margin;
  else if (node.y + node.height > box.y + box.h - margin) box.y = node.y + node.height - box.h + margin;
}

// --- Add child ---
function addChild() {
  const parent = selectedNode()?.source;
  if (!parent) return false;
  return insertNode(parent, parent.children.length);
}

function addSibling() {
  const node = selectedNode();
  const parent = node?.parent?.source;
  if (!parent || !node) return false;
  return insertNode(parent, parent.children.indexOf(node.source) + 1);
}

function insertNode(parent: MindMapNode, index: number) {
  pushState();
  const node = { id: generateId(), text: t('node.defaultText'), children: [] };
  if (parent.collapsed) parent.collapsed = false;
  parent.children.splice(index, 0, node);
  emitUpdate();
  selectNode(node.id, true);
  startEdit(layout.value.byId.get(node.id)!, true);
}

function deleteNode() {
  const node = selectedNode();
  const parent = node?.parent?.source;
  if (!node || !parent) return false;
  pushState();
  parent.children.splice(parent.children.indexOf(node.source), 1);
  selectNode(null);
  cancelEdit();
  emitUpdate();
}

function startEdit(node: LayoutNode, isNew = false) {
  selectNode(node.id, true);
  editingNodeId.value = node.id;
  editText.value = isNew ? '' : node.text;
  isNewNodeEdit.value = isNew;
  nextTick(focusEditInput);
}

function editSelectedNode() {
  const node = selectedNode();
  if (!node) return false;
  startEdit(node);
}

function focusEditInput() {
  const input = editInputRef.value?.[0];
  input?.focus();
  input?.select();
}

function finishEdit() {
  if (!props.editable || editingNodeId.value === null) return;
  const node = layout.value.byId.get(editingNodeId.value)?.source;
  const text = editText.value.trim() || t('node.defaultText');
  editingNodeId.value = null;
  if (!node || node.text === text || node.text === editText.value) return;
  if (!isNewNodeEdit.value) pushState();
  node.text = text;
  emitUpdate();
}

function cancelEdit() {
  editingNodeId.value = null;
}

function onEditKey(e: KeyboardEvent) {
  if (e.isComposing || e.keyCode === 229 || (e.target as HTMLInputElement & { composing?: boolean }).composing) return;
  if (e.key !== 'Enter' && e.key !== 'Escape') return;
  e.preventDefault();
  e.stopPropagation();
  if (e.key === 'Enter') finishEdit();
  else cancelEdit();
  containerRef.value?.focus({ preventScroll: true });
}

// --- Cut/Copy/Paste ---
function handleCut() {
  const node = selectedNode();
  if (!node?.parent) return false;
  cutNode(node.source);
  return deleteNode();
}

function handleCopy() {
  const node = selectedNode();
  if (!node) return false;
  copyNode(node.source);
}

function handlePaste() {
  const parent = selectedNodeId.value === null ? innerRoot.value : selectedNode()?.source;
  if (!parent) return false;
  const node = pasteNode();
  if (!node) return false;
  pushState();
  if (parent.collapsed) parent.collapsed = false;
  parent.children.push(node);
  consumeCut();
  emitUpdate();
  selectNode(node.id, true);
}

function navigate(key: string) {
  const node = selectedNode();
  if (!node) { selectNode(innerRoot.value.id, true); return; }
  let next: PlacedNode | undefined;
  if (key === 'ArrowLeft') next = node.parent;
  else if (key === 'ArrowRight') {
    if (node.collapsed && node.source.children.length) { toggleCollapse(node); return; }
    next = node.children[0];
  } else if (node.parent) {
    const siblings = node.parent.children;
    next = siblings[siblings.indexOf(node) + (key === 'ArrowUp' ? -1 : 1)];
  }
  if (!next) return false;
  selectNode(next.id, true);
}

const editCommand = (fn: () => void | boolean) => () => props.editable ? fn() : false;
const onCanvasKey = useKeyboard({
  'Mod+z': editCommand(() => canUndo.value ? undo() : false),
  'Mod+Shift+z': editCommand(() => canRedo.value ? redo() : false),
  'Mod+y': editCommand(() => canRedo.value ? redo() : false),
  'Mod+c': editCommand(handleCopy),
  'Mod+x': editCommand(handleCut),
  'Mod+v': editCommand(handlePaste),
  Tab: editCommand(addChild),
  Enter: editCommand(addSibling),
  F2: editCommand(editSelectedNode),
  Delete: editCommand(deleteNode),
  Backspace: editCommand(deleteNode),
  Escape: () => {
    if (dragNodeId.value !== null) { resetDragState(); }
    else if (selectedNodeId.value !== null) selectNode(null);
    else return false;
  },
  ' ': () => {
    const node = selectedNode();
    if (!node?.source.children.length) return false;
    toggleCollapse(node);
  },
  ArrowLeft: () => navigate('ArrowLeft'), ArrowRight: () => navigate('ArrowRight'),
  ArrowUp: () => navigate('ArrowUp'), ArrowDown: () => navigate('ArrowDown'),
});

function handleCanvasKey(event: KeyboardEvent) {
  if (!isDragging.value || event.key === 'Escape') onCanvasKey(event);
}

function toggleCollapse(ln: PlacedNode) {
  containerRef.value?.focus({ preventScroll: true });
  let selected = selectedNode();
  while (selected && selected.id !== ln.id) selected = selected.parent;
  if (selected) selectNode(ln.id);
  if (!props.editable && !browseRoot.value) browseRoot.value = deepClone(innerRoot.value);
  const node = layout.value.byId.get(ln.id)!.source;
  if (props.editable) pushState();
  node.collapsed = !node.collapsed;
  if (props.editable) emitUpdate();
  else triggerRef(browseRoot);
}

// --- Node styling by depth (0=root, 1=level2, 2+=normal) ---
function nodeClass(ln: LayoutNode): string {
  if (ln.depth === 0) return 'mm-node--root';
  if (ln.depth === 1) return 'mm-node--level2';
  return 'mm-node--normal';
}

function nodeFill(ln: LayoutNode): string {
  if (ln.depth === 0) return 'var(--mm-node-root-bg)';
  if (ln.depth === 1) return 'var(--mm-node-level2-bg)';
  return 'var(--mm-node-bg)';
}

function nodeBorder(ln: LayoutNode): string {
  if (ln.depth === 0) return 'var(--mm-node-root-border)';
  if (ln.depth === 1) return 'var(--mm-node-level2-border)';
  return 'var(--mm-node-border)';
}

function nodeTextFill(ln: LayoutNode): string {
  if (ln.depth === 0) return 'var(--mm-node-root-text)';
  if (ln.depth === 1) return 'var(--mm-node-level2-text)';
  return 'var(--mm-node-text)';
}

function nodeFontSize(ln: LayoutNode): number {
  if (ln.depth === 0) return 16;
  if (ln.depth === 1) return 14;
  return 13;
}

function nodeFontWeight(ln: LayoutNode): string {
  if (ln.depth === 0) return 'bold';
  if (ln.depth === 1) return '600';
  return 'normal';
}

function nodeRadius(_ln: LayoutNode): number {
  return 4;
}

function nodeDragClass(ln: LayoutNode): string {
  if (ln.id === dragNodeId.value && isDragging.value) return 'mm-node--dragging';
  if (ln.id === dropTargetId.value && isDragging.value) return 'mm-node--drop-target';
  return '';
}

function nodeStrokeStyle(ln: LayoutNode): string {
  if (ln.id === dropTargetId.value && isDragging.value) return '#16a34a';
  if (selectedNodeId.value === ln.id) return 'var(--mm-selected-border)';
  return nodeBorder(ln);
}

function nodeStrokeWidth(ln: LayoutNode): number {
  if (ln.id === dropTargetId.value && isDragging.value) return 2.5;
  if (ln.id === dragNodeId.value && isDragging.value) return 2;
  if (selectedNodeId.value === ln.id) return 2;
  return 1;
}

// --- Bezier path ---
function getBezierPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
): string {
  const dx = to.x - from.x;
  const cp1x = from.x + dx * 0.4;
  const cp1y = from.y;
  const cp2x = to.x - dx * 0.4;
  const cp2y = to.y;
  return `M ${from.x} ${from.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${to.x} ${to.y}`;
}

// --- Mouse events ---
function clientToSvg(clientX: number, clientY: number): { x: number; y: number } {
  if (!containerRef.value) return { x: 0, y: 0 };
  const rect = containerRef.value.getBoundingClientRect();
  const scale = (zoomLevel.value ?? 100) / 100;
  return {
    x: viewBox.value.x + (clientX - rect.left) / scale,
    y: viewBox.value.y + (clientY - rect.top) / scale,
  };
}

type Point = { x: number; y: number };
const pointers = new Map<number, Point>();
let pressedNode: PlacedNode | undefined;
let moved = false;
let frame = 0;
let pinch: { distance: number; level: number; anchor: Point } | undefined;

function resetDragState() {
  cancelDragFrame();
  isDragging.value = false;
  dragNodeId.value = null;
  pressedNode = undefined;
  drop.value = null;
  isPanning.value = false;
  pinch = undefined;
  pointers.clear();
}

function cancelDragFrame() {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
}

function pinchPoints() {
  const [a, b] = pointers.values();
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
}

function onPointerDown(e: PointerEvent) {
  if (e.button !== 0 || !(e.target instanceof Element) || e.target.closest('input,.mm-collapse-btn')) return;
  const canvas = containerRef.value!;
  const position = { x: e.clientX, y: e.clientY };
  if (e.pointerType !== 'touch') e.preventDefault();
  canvas.focus({ preventScroll: true });
  pointers.set(e.pointerId, position);
  if (pointers.size === 2) {
    cancelDragFrame();
    dragNodeId.value = null;
    isDragging.value = false;
    pressedNode = undefined;
    drop.value = null;
    isPanning.value = false;
    const mid = pinchPoints();
    pinch = { distance: mid.distance, level: zoomLevel.value!, anchor: clientToSvg(mid.x, mid.y) };
    return;
  }
  if (pointers.size !== 1) return;
  const id = e.target.closest('[data-node-id]')?.getAttribute('data-node-id');
  pressedNode = id == null ? undefined : layout.value.byId.get(id);
  moved = false;
  dragStartPos.value = position;
  panViewStart.value = { x: viewBox.value.x, y: viewBox.value.y };
  const pageGesture = props.pageScroll && e.pointerType === 'touch';
  if (pressedNode?.parent && props.editable && !pageGesture) {
    dragNodeId.value = pressedNode.id;
    draggedNodeText.value = pressedNode.text;
  } else {
    isPanning.value = !pageGesture && (!pressedNode || !props.editable);
  }
}

function updateDrop(clientX: number, clientY: number) {
  const rect = containerRef.value!.getBoundingClientRect();
  const scale = zoomLevel.value! / 100;
  const x = viewBox.value.x + (clientX - rect.left) / scale;
  const y = viewBox.value.y + (clientY - rect.top) / scale;
  dragMouseSvgPos.value = { x, y };
  drop.value = clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom
    ? null : findDrop(layout.value.columns, x, y);
}

function onPointerMove(e: PointerEvent) {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pointers.size === 2) {
    const mid = pinchPoints();
    if (!pinch.distance) return;
    const desired = pinch.level * mid.distance / pinch.distance;
    zoomIndex.value = zoomLevels.reduce((best, level, i) =>
      Math.abs(level - desired) < Math.abs(zoomLevels[best]! - desired) ? i : best, 0);
    applyZoom();
    const rect = containerRef.value!.getBoundingClientRect();
    const scale = zoomLevel.value! / 100;
    viewBox.value.x = pinch.anchor.x - (mid.x - rect.left) / scale;
    viewBox.value.y = pinch.anchor.y - (mid.y - rect.top) / scale;
    return;
  }
  if (pointers.size !== 1) return;
  const dx = e.clientX - dragStartPos.value.x;
  const dy = e.clientY - dragStartPos.value.y;
  const threshold = e.pointerType === 'touch' ? 8 : 4;
  if (!moved && Math.max(Math.abs(dx), Math.abs(dy)) <= threshold) return;
  moved = true;
  if (dragNodeId.value !== null) {
    if (!isDragging.value) {
      // The original node disappears during reflow. Capture on the stable canvas.
      const canvas = containerRef.value!;
      if (e.isTrusted) canvas.setPointerCapture(e.pointerId);
      canvas.focus({ preventScroll: true });
      isDragging.value = true;
    }
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      const latest = pointers.get(e.pointerId);
      if (latest) updateDrop(latest.x, latest.y);
    });
  } else if (isPanning.value) {
    const scale = zoomLevel.value! / 100;
    viewBox.value.x = panViewStart.value.x - dx / scale;
    viewBox.value.y = panViewStart.value.y - dy / scale;
  }
}

function commitDrop() {
  const slot = drop.value;
  const node = pressedNode;
  if (!slot || !node?.parent || !props.editable) return;
  const origin = node.parent.source.children;
  const target = slot.target.source;
  const from = origin.indexOf(node.source);
  const before = slot.beforeId == null ? target.children.length : target.children.findIndex(c => c.id === slot.beforeId);
  if (from < 0 || before < 0) return;
  const index = origin === target.children && from < before ? before - 1 : before;
  if (origin === target.children && index === from) return;
  pushState();
  origin.splice(from, 1);
  target.children.splice(index, 0, node.source);
  target.collapsed = false;
  resetDragState();
  emitUpdate();
  selectNode(node.id, true);
}

function onPointerUp(e: PointerEvent) {
  if (!pointers.has(e.pointerId)) return;
  if (!pinch && pointers.size === 1) {
    if (isDragging.value) {
      cancelDragFrame();
      updateDrop(e.clientX, e.clientY);
      commitDrop();
    } else if (!moved) {
      selectNode(props.editable && pressedNode ? pressedNode.id : null);
    }
  }
  resetDragState();
}

function onPointerCancel(e: PointerEvent) {
  if (pointers.has(e.pointerId)) resetDragState();
}

function onCanvasWheel(e: WheelEvent) {
  if (!e.deltaY || (props.pageScroll && !e.ctrlKey && !e.metaKey)) return;
  const next = Math.min(zoomLevels.length - 1, Math.max(0, zoomIndex.value + (e.deltaY < 0 ? 1 : -1)));
  if (next === zoomIndex.value) return;
  e.preventDefault();
  zoomAtPoint(e.clientX, e.clientY, next);
}

function resetView() {
  zoomIndex.value = defaultZoomIndex;
  initView();
}

function zoomInCenter() {
  if (zoomIndex.value >= zoomLevels.length - 1) return;
  if (!containerRef.value) return;
  const rect = containerRef.value.getBoundingClientRect();
  zoomAtPoint(rect.left + rect.width / 2, rect.top + rect.height / 2, zoomIndex.value + 1);
}

function zoomOutCenter() {
  if (zoomIndex.value <= 0) return;
  if (!containerRef.value) return;
  const rect = containerRef.value.getBoundingClientRect();
  zoomAtPoint(rect.left + rect.width / 2, rect.top + rect.height / 2, zoomIndex.value - 1);
}

function initView() {
  updateContainerRect();
  applyZoom();

  // Position: root node centered vertically, shifted left 25% if has children
  const rootNode = layout.value.nodes.find((n) => n.depth === 0);
  if (!rootNode) return;
  const scale = (zoomLevel.value ?? 100) / 100;
  const rx = rootNode.x + rootNode.width / 2;
  const ry = rootNode.y + rootNode.height / 2;
  const hasChildren = rootNode.children.length > 0;
  const centerX = hasChildren ? 0.25 : 0.5;
  viewBox.value.x = rx - containerRect.value.width * centerX / scale;
  viewBox.value.y = ry - containerRect.value.height * 0.5 / scale;
}

watch(() => {
  const input = props.modelValue;
  if (toRaw(input) === lastEmitted && expectedEcho && matchesModel(input, expectedEcho)) return null;
  return deepClone(input);
}, replacement => {
  if (!replacement) return;
  lastEmitted = expectedEcho = undefined;
  cancelEdit();
  resetDragState();
  clearHistory();
  clipboard.value = null;
  selectNode(null);
  browseRoot.value = null;
  const changedRoot = replacement.id !== innerRoot.value.id;
  innerRoot.value = replacement;
  if (changedRoot && containerRef.value) initView();
}, { immediate: true });

let observer: ResizeObserver | undefined;
onMounted(() => {
  domPrefix.value = `mindmap-${generateId()}`;
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  window.addEventListener('blur', resetDragState);
  let initialized = false;
  const resize = () => {
    updateContainerRect();
    if (!containerRect.value.width || !containerRect.value.height) return;
    if (!initialized) { initialized = true; initView(); }
    else applyZoom();
  };
  observer = new ResizeObserver(resize);
  observer.observe(containerRef.value!);
  resize();
});

onBeforeUnmount(() => {
  observer?.disconnect();
  resetDragState();
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerCancel);
  window.removeEventListener('blur', resetDragState);
});
</script>

<style scoped>
/* ---- Theme CSS Variables ---- */
.mindmap-theme-light {
  --mm-bg: #ffffff;
  --mm-node-root-bg: #4A90D9;
  --mm-node-root-border: #3a7bc8;
  --mm-node-root-text: #ffffff;
  --mm-node-level2-bg: #e8f0fe;
  --mm-node-level2-border: #a8c8f0;
  --mm-node-level2-text: #2a5a8a;
  --mm-node-bg: #f5f5f5;
  --mm-node-border: #cccccc;
  --mm-node-text: #333333;
  --mm-line-color: #b0b0b0;
  --mm-selected-border: #4A90D9;
  --mm-toolbar-bg: #ffffff;
  --mm-toolbar-border: #dddddd;
  --mm-toolbar-text: #333333;
  --mm-toolbar-hover: #e8e8e8;
}

.mindmap-theme-dark {
  --mm-bg: #1e1e1e;
  --mm-node-root-bg: #6db3f2;
  --mm-node-root-border: #4a90d9;
  --mm-node-root-text: #1a1a1a;
  --mm-node-level2-bg: #2a3a50;
  --mm-node-level2-border: #4a6a90;
  --mm-node-level2-text: #a0c4e8;
  --mm-node-bg: #2d2d2d;
  --mm-node-border: #555555;
  --mm-node-text: #e0e0e0;
  --mm-line-color: #666666;
  --mm-selected-border: #6db3f2;
  --mm-toolbar-bg: #2d2d2d;
  --mm-toolbar-border: #444444;
  --mm-toolbar-text: #e0e0e0;
  --mm-toolbar-hover: #3d3d3d;
}

/* ---- Wrapper ---- */
.mindmap-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  font-family: Arial, sans-serif;
}

/* ---- Canvas ---- */
.canvas-container {
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: none;
}

.canvas-container:active {
  cursor: grabbing;
}

.canvas-container > svg {
  display: block;
  width: 100%;
  height: 100%;
}

/* ---- Toolbar ---- */
.canvas-toolbar {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: calc(100% - 16px);
  overflow-y: auto;
  z-index: 50;
}

.canvas-tb-btn {
  flex: none;
  width: 28px;
  height: 28px;
  border: 1px solid var(--mm-toolbar-border);
  border-radius: 4px;
  background: var(--mm-toolbar-bg);
  color: var(--mm-toolbar-text);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: background 0.15s, opacity 0.15s;
  opacity: 0.9;
}

.canvas-tb-btn:hover:not(:disabled) {
  background: var(--mm-toolbar-hover);
  opacity: 1;
}

.canvas-tb-btn:disabled {
  opacity: 0.35;
  cursor: default;
}

/* ---- Node hover ---- */
.mm-node-group {
  cursor: pointer;
}

.mindmap-readonly .mm-node-group { cursor: grab; }
.mm-label { overflow: hidden; pointer-events: none; }
.mm-label-box {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  user-select: none;
}
.mm-ghost-label { color: var(--mm-node-text); font-size: 13px; }
.mm-node-text {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.canvas-page-scroll { touch-action: pan-y; }
.canvas-container:focus-visible { outline: 2px solid var(--mm-selected-border); outline-offset: -2px; }
.mm-zoom-level { font-size: 11px; text-align: center; color: var(--mm-toolbar-text); background: var(--mm-toolbar-bg); }
@media (pointer: coarse) {
  .canvas-tb-btn { width: 40px; height: 40px; }
}

.mm-node-rect:hover {
  filter: brightness(0.95);
}

.mindmap-theme-dark .mm-node-rect:hover {
  filter: brightness(1.2);
}

/* ---- Collapse button ---- */
.mm-collapse-btn {
  cursor: pointer;
}

.mm-collapse-btn:focus {
  outline: none;
}

.mm-collapse-btn:focus-visible circle {
  stroke: var(--mm-selected-border);
  stroke-width: 2;
}

.mm-collapse-btn circle:hover {
  fill: var(--mm-toolbar-hover);
}

/* ---- Drag and Drop ---- */
.mm-node--dragging {
  display: none;
}

.mm-node--drop-target .mm-node-rect {
  stroke: #16a34a !important;
  filter: brightness(1.08);
}

.mindmap-theme-dark .mm-node--drop-target .mm-node-rect {
  filter: brightness(1.3);
}

.mm-drag-ghost {
  pointer-events: none;
}

.mm-drop-indicator {
  pointer-events: none;
}

.mm-edit-input {
  width: 100%;
  height: 100%;
  border: 2px solid var(--mm-selected-border);
  border-radius: 4px;
  outline: none;
  padding: 2px 6px;
  font-size: 13px;
  font-family: Arial, sans-serif;
  text-align: center;
  background: var(--mm-bg);
  color: var(--mm-node-text);
  box-sizing: border-box;
}
</style>

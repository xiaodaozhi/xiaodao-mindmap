# xiaodao-mindmap design

[中文](./DOC.ZH.md) · [Component guide and examples](./README.md)

## Model and package contract

`MindMap` supports Vue 3.x starting with 3.4 and has both default and named exports. Its `v-model` is the root node. Each node has a unique string `id`, string `text`, a `children` array and an optional boolean `collapsed`. Leaves have an empty array. Snapshots preserve additional JSON metadata.

The `update:modelValue` event carries an independent copy of the complete updated tree. Returning that object through ordinary `v-model` preserves history. Replacing the input object or mutating the model externally ends the current edit, selection and drag and clears history and the clipboard. Hosts that clone every emitted update create a new external revision on each round trip.

The public TypeScript entry exports `MindMapProps`, `MindMapNode`, `LayoutNode`, `Connection` and `ClipboardData`. The package provides ESM and CommonJS entries and a separate stylesheet at `xiaodao-mindmap/style.css`. Give the component or its parent a height. See the [consumer example](./README.md).

## Edit sessions

The component keeps an independent working tree in a shallow reference. Commands save the previous state before modifying the model, with up to 50 undo entries. Restoring history reconciles the selection with the visible tree and its ancestors. The editor binds to a node in the current session. Enter during composition goes to the input method. Enter after composition or blur commits, and Escape cancels. An unchanged edit preserves redo history.

Adding or pasting expands the parent and reveals the new node. The internal clipboard holds a subtree snapshot. Paste assigns fresh IDs and consumes cut data after insertion. Browse mode keeps a private collapse state, emits no model change, and restores the document's expansion state when editing resumes.

## Geometry and rendering

An explicit stack enumerates visible nodes. A reverse pass measures subtree heights and a forward pass places children centered on their parent. A single child shares its parent's vertical center. Nodes measure 120 by 36 units. Siblings have a vertical gap of 20, and successive levels have a horizontal gap of 80. The layout retains ordered depth columns, an ID index and parent/child references. Tree depth does not consume the JavaScript call stack.

SVG renders node rectangles and Bézier connections. A bounded text viewport clips long labels. The SVG title and accessible name expose the complete text. Tree semantics expose the level, selection and expansion state. Keyboard navigation, insertion and history restoration pan only when the selection leaves the viewport. A ResizeObserver follows the host size and disconnects on unmount.

## Drag and drop

A drag starts after four pixels of mouse movement or eight pixels of touch movement. The preview excludes the picked subtree while laying out the remaining branches. Once per animation frame, the current pointer is converted to map coordinates. A binary search checks node bodies in the current depth column before nearby child insertion areas. A body hit appends to that node, and a gap inserts at the indicated sibling position. Releasing over empty space or outside the canvas cancels.

The preview and commit use the same destination and insertion slot. Release resolves the final coordinates even when an animation frame is pending. A move preserves IDs and creates one undo entry. Escape, pointer cancellation, window blur, switching to browse mode and replacing the document cancel an active drag.

## Canvas, keyboard and touch

Initial and reset zoom are 100%. The toolbar shows the current percentage. Wheel zoom anchors at the pointer and horizontal-only wheel events remain available to the host. A pinch picks the nearest stop to the starting percentage times the distance ratio and tracks the moving midpoint. Set `pageScroll` in scrolling pages to allow one-finger page scrolling, two-finger map gestures, and Ctrl/Cmd with the wheel to zoom.

Tab reaches the canvas. Arrow keys start or move the selection, Space toggles a branch, and F2 opens the selected node for editing. In edit mode with a selection, Tab creates a child, Enter creates a sibling, and Delete removes the visible selection. Shift+Tab exits backward. Escape clears the selection so Tab exits forward. Toolbar buttons retain native keyboard behavior, have explicit button types in forms, and remain reachable by scrolling in short containers.

## Build and verification

Use `npm run build` for the package, `npm run build:demo` for the demo and `npm run preview` to serve the demo output. The demo serializes the model when its disclosure is open. Browser regressions exercise the production component in Chromium, Firefox and WebKit. Package checks compile a consumer against the packed tarball with strict TypeScript settings. The [audit and acceptance record](./docs/audit-2026-12-02.md) includes measurements on balanced four-child trees.

## Extension Points / Roadmap

### Near-term

- [x] Inline node editing
- [x] Add child / sibling / delete
- [x] Drag-and-drop reparenting
- [x] Zoom & pan (cursor-anchored)
- [x] Undo / redo (50 steps)
- [x] Internal clipboard (copy/cut/paste)
- [x] Light / dark theme
- [x] English / Chinese i18n
- [ ] Collapse / expand animations
- [ ] Multi-select (box + shift)

### Mid-term

- [ ] Node colors / icons / badges per node
- [ ] Rich text or Markdown in nodes
- [ ] Import / export (JSON, FreeMind, Markdown outline)
- [ ] Mini-map for large maps
- [ ] Keyboard-first navigation enhancements (jump to text)

### Long-term

- [ ] Collaborative editing (CRDT)
- [ ] Canvas fallback for very large trees (virtualization)
- [ ] Plugin hooks for custom node renderers
- [ ] Export to PNG / SVG file

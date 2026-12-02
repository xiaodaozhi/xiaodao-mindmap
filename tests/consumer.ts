import { h } from 'vue'
import MindMap, { type MindMapNode } from 'xiaodao-mindmap'

const model: MindMapNode = { id: 'root', text: 'Root', children: [] }
h(MindMap, { modelValue: model, pageScroll: true })
type Props = InstanceType<typeof MindMap>['$props']
const props: Props = { modelValue: model, 'onUpdate:modelValue': value => value.children.length }
void props
// @ts-expect-error Consumers must provide a root node.
const missingRoot: Props = {}
// @ts-expect-error Only the documented themes are supported.
const badTheme: Props = { modelValue: model, theme: 'green' }
void [missingRoot, badTheme]

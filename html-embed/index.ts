import type { Block, Config, Field, Plugin } from 'payload'

import { HtmlEmbed } from './block'

/**
 * Walks the Pages collection field tree to find the `layout` blocks field
 * inside the "Content" tab and appends the given block to it.
 */
function injectBlock(fields: Field[], block: Block): Field[] {
  return fields.map((field) => {
    if (field.type !== 'tabs') return field

    return {
      ...field,
      tabs: field.tabs.map((tab) => {
        if (tab.label !== 'Content') return tab

        return {
          ...tab,
          fields: tab.fields.map((tabField) => {
            if (tabField.type !== 'blocks' || !('name' in tabField) || tabField.name !== 'layout') {
              return tabField
            }
            return { ...tabField, blocks: [...(tabField.blocks ?? []), block] }
          }),
        }
      }),
    }
  })
}

/**
 * htmlEmbedPlugin — adds an "HTML Embed" layout block to the Pages collection.
 *
 * Usage in src/plugins/index.ts:
 *   import { htmlEmbedPlugin } from './html-embed'
 *   plugins: [ ..., htmlEmbedPlugin() ]
 *
 * Also register the frontend component in src/blocks/RenderBlocks.tsx:
 *   import { HtmlEmbedBlock } from '@/plugins/html-embed/Component'
 *   const blockComponents = { ..., htmlEmbed: HtmlEmbedBlock }
 */
export const htmlEmbedPlugin = (): Plugin =>
  (incomingConfig: Config): Config => {
    return {
      ...incomingConfig,
      collections: (incomingConfig.collections ?? []).map((collection) => {
        if (collection.slug !== 'pages') return collection
        return { ...collection, fields: injectBlock(collection.fields, HtmlEmbed) }
      }),
    }
  }

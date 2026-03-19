# payload-html-embed-plugin

A [PayloadCMS](https://payloadcms.com) plugin that adds an **HTML Embed** layout block to the Pages collection. Editors can paste raw HTML and `<script>` embed codes from third-party tools directly into a page — no code changes required per integration.

External scripts are loaded in sequence before dependent inline scripts run, so multi-part embed codes (a loader `<script src>` followed by an initializer `<script>`) work correctly out of the box.

---

## Use cases

- **Donation forms** — Blackbaud, Donorbox, Fundraise Up, Stripe Checkout
- **Contact / lead forms** — HubSpot, Typeform, Jotform, Google Forms, Gravity Forms
- **Live chat widgets** — Intercom, Drift, Crisp, Tidio, Zendesk
- **Scheduling tools** — Calendly, Acuity, Cal.com
- **Social embeds** — Instagram feeds, Twitter/X timelines, Facebook page plugins
- **Video players** — Wistia, Vimeo, custom iframes
- **Analytics / pixel snippets** — tracking tags that belong on specific pages rather than globally
- **Any third-party widget** distributed as a `<div>` + `<script>` pair

---

## Files

```
src/plugins/html-embed/
├── block.ts        # Payload Block schema (the admin field definition)
├── Component.tsx   # React client component (renders the embed on the frontend)
├── index.ts        # Plugin factory (injects the block into the Pages collection)
└── README.md       # This file
```

---

## How it works

### Admin side (`block.ts` + `index.ts`)

The plugin is a standard Payload `Plugin` function. When registered, it walks the Pages collection field tree, finds the `layout` blocks field inside the tab labelled `"Content"`, and appends the `HtmlEmbed` block to it. No changes to the collection file are needed.

Editors see a new **"HTML Embed"** option when adding a layout block on any page. They paste their embed code into the textarea and save.

### Frontend side (`Component.tsx`)

The component is a Next.js client component (`'use client'`). On mount it:

1. Parses the stored HTML string with `DOMParser`
2. Strips `<script>` elements out of the parsed tree (browsers do not execute scripts set via `innerHTML`)
3. Writes the remaining markup to the container via `innerHTML`
4. Re-creates each script element and appends them **in order**, awaiting each external (`src`) script's `load` event before appending the next — so an inline initializer script can safely call the API defined by a preceding loader script

On unmount the container is cleared.

---

## Installation into another PayloadCMS app

These instructions assume a project based on the [Payload Website Template](https://github.com/payloadcms/payload/tree/main/templates/website) (Next.js App Router, TypeScript). Adapt paths if your project structure differs.

### Step 1 — Copy the plugin files

Copy the entire `html-embed` directory into your project:

```
src/plugins/html-embed/
├── block.ts
├── Component.tsx
└── index.ts
```

> If your project does not have a `src/plugins/` directory, create one or place the folder anywhere convenient and adjust the import paths in Steps 2 and 3 accordingly.

### Step 2 — Register the Payload plugin

Open the file where your Payload plugins are configured. In the Website Template this is `src/plugins/index.ts`. In a custom project it may be directly inside `payload.config.ts`.

Add the import and call `htmlEmbedPlugin()` in the plugins array:

```ts
// src/plugins/index.ts  (or wherever your plugins array lives)
import { htmlEmbedPlugin } from './html-embed'

export const plugins: Plugin[] = [
  // ...your existing plugins...
  htmlEmbedPlugin(),
]
```

If you are adding it directly in `payload.config.ts`:

```ts
import { htmlEmbedPlugin } from '@/plugins/html-embed'

export default buildConfig({
  // ...
  plugins: [
    // ...your existing plugins...
    htmlEmbedPlugin(),
  ],
})
```

### Step 3 — Register the frontend component

Open `src/blocks/RenderBlocks.tsx` (the component that maps block types to React components). Add the import and the `htmlEmbed` key:

```tsx
// src/blocks/RenderBlocks.tsx
import { HtmlEmbedBlock } from '@/plugins/html-embed/Component'

const blockComponents = {
  // ...your existing block entries...
  htmlEmbed: HtmlEmbedBlock,
}
```

### Step 4 — Regenerate Payload types

Run the type generation command so the new block's interface (`HtmlEmbedBlock`) is added to `payload-types.ts`:

```bash
pnpm payload generate:types
# or
npx payload generate:types
```

### Step 5 — Run a database migration (if applicable)

If your project uses a relational database (PostgreSQL, SQLite with migrations, etc.), generate and run a migration for the new field:

```bash
pnpm payload migrate:create
pnpm payload migrate
# or
npx payload migrate:create
npx payload migrate
```

SQLite projects that use the auto-push adapter (no migration files) can skip this step — the schema will update on next start.

### Step 6 — Start the dev server and verify

```bash
pnpm dev
```

Open the Payload admin, navigate to any Page, go to the **Content** tab, add a layout block, and confirm **HTML Embed** appears as an option. Paste an embed code, save, and preview the page.

---

## Assumptions and customisation

| Assumption | How to change |
|---|---|
| The target collection slug is `pages` | Edit `index.ts` line: `if (collection.slug !== 'pages')` |
| The blocks field is inside a tab labelled `"Content"` | Edit `index.ts` line: `if (tab.label !== 'Content')` |
| The blocks field is named `layout` | Edit `index.ts` line: `tabField.name !== 'layout'` |

If your Pages collection does not use a tab structure and instead has a top-level `layout` blocks field, replace the `injectBlock` function in `index.ts` with a simpler version:

```ts
function injectBlock(fields: Field[], block: Block): Field[] {
  return fields.map((field) => {
    if (field.type !== 'blocks' || !('name' in field) || field.name !== 'layout') return field
    return { ...field, blocks: [...(field.blocks ?? []), block] }
  })
}
```

---

## Security note

This plugin intentionally renders arbitrary HTML and executes arbitrary scripts. It should only be used in collections where all editors are trusted administrators. Do not expose the admin panel to untrusted users if this plugin is active.

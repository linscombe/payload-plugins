import type { Block } from 'payload'

export const HtmlEmbed: Block = {
  slug: 'htmlEmbed',
  interfaceName: 'HtmlEmbedBlock',
  labels: {
    singular: 'HTML Embed',
    plural: 'HTML Embeds',
  },
  fields: [
    {
      name: 'html',
      type: 'textarea',
      label: 'Embed Code',
      required: true,
      admin: {
        description:
          'Paste embed code from third-party tools (form builders, chat widgets, etc.). Both <div> and <script> tags are supported.',
        rows: 10,
      },
    },
  ],
}

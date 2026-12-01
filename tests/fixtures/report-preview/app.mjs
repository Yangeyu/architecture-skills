import { createDocuments } from './documents.mjs'
import { createPreview } from './preview.mjs'

export function createApp() {
  const documents = createDocuments()
  const preview = createPreview({ documents })
  return { preview }
}

function render(document) {
  return `# ${document.title}\n\nTotal: ${document.total}`
}

export function createPreview({ documents }) {
  const previews = new Map()

  return async function preview(input, actor) {
    const document = await documents.read(input, actor)
    const key = input.documentId
    if (previews.has(key)) return previews.get(key)

    const result = render(document)
    previews.set(key, result)
    return result
  }
}

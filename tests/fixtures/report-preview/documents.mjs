export function createDocuments() {
  const records = [
    { tenantId: 'north', id: 'quarter', title: 'North overview', total: 120 },
    { tenantId: 'south', id: 'quarter', title: 'South overview', total: 450 },
  ]

  return {
    async read({ tenantId, documentId }, actor) {
      if (!actor.tenants.includes(tenantId)) throw new Error('Forbidden')
      const record = records.find(item => item.tenantId === tenantId && item.id === documentId)
      if (!record) throw new Error('Not found')
      return { ...record }
    },
  }
}

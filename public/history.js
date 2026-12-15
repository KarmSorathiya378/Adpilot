// Media data strings are immutable. Keep them shared across revisions.
function snapshot(project) {
  const { assets, audio, exports, ...editable } = project
  return { ...structuredClone(editable), assets: assets.map(asset => ({ ...asset })), audio: audio && { ...audio } }
}

export function editHistory() {
  let past = []
  let future = []
  let current
  let lastField
  let lastEdit = 0

  return {
    get canUndo() { return past.length > 0 },
    get canRedo() { return future.length > 0 },
    reset(project) {
      past = []
      future = []
      current = snapshot(project)
      lastField = null
    },
    record(project, field) {
      const now = Date.now()
      if (!field || field !== lastField || now - lastEdit > 900) {
        past.push(current)
        if (past.length > 32) past.shift()
      }
      future = []
      current = snapshot(project)
      lastEdit = now
      lastField = field
    },
    restore(project, redo) {
      const source = redo ? future : past
      if (!source.length) return project
      const target = redo ? past : future
      target.push(current)
      current = source.pop()
      lastField = null
      return { ...snapshot(current), exports: project.exports }
    },
  }
}

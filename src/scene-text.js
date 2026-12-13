const placeholder = name => `{{${name}}}`
const namesById = variables => new Map(variables.map(variable => [variable.id, variable.name]))

export function bindSceneText(text, variables) {
  const idsByName = new Map(variables.map(variable => [variable.name, variable.id]))
  return text.flatMap(part => {
    if (typeof part !== 'string') return [part]

    const parts = []
    let start = 0
    for (const match of part.matchAll(/\{\{\s*([^{}]+?)\s*\}\}/g)) {
      const [original, name] = match
      const variable = idsByName.get(name.trim())
      if (variable === undefined) continue
      if (match.index > start) parts.push(part.slice(start, match.index))
      parts.push({ variable })
      start = match.index + original.length
    }
    if (start < part.length) parts.push(part.slice(start))
    return parts
  })
}

export function formatSceneText(text, displayVariable) {
  return text.map(part => typeof part === 'string' ? part : displayVariable(part.variable)).join('')
}

function editorParts(text, variables) {
  const names = namesById(variables)
  return text.map(part => (
    typeof part === 'string' ? part : placeholder(names.get(part.variable))
  ).replace(/\r\n?/g, '\n'))
}

export function sceneTextForEditor(text, variables) {
  return editorParts(text, variables).join('')
}

function editedRange(previous, value, caret) {
  const shorter = Math.min(previous.length, value.length)
  let start = 0
  while (start < shorter && previous[start] === value[start]) start++

  let oldEnd = previous.length
  let newEnd = value.length
  while (oldEnd > 0 && newEnd > 0 && previous[oldEnd - 1] === value[newEnd - 1]) {
    oldEnd--
    newEnd--
  }

  const earliest = Math.min(oldEnd, newEnd)
  if (earliest < start) {
    // The caret distinguishes identical text on either side of an insertion or deletion.
    const inserted = Math.max(0, value.length - previous.length)
    start = Math.max(earliest, Math.min(start, caret - inserted))
    oldEnd = start + Math.max(0, previous.length - value.length)
  }
  return { start, oldEnd }
}

export function editSceneText(text, value, variables, caret) {
  const displayed = editorParts(text, variables)
  const previous = displayed.join('')
  if (previous === value) return text

  const { start, oldEnd } = editedRange(previous, value, caret)
  const lengthChange = value.length - previous.length
  const parts = []
  let offset = 0
  let copied = 0
  for (const [index, part] of text.entries()) {
    const label = displayed[index]
    const begin = offset
    offset += label.length
    if (typeof part === 'string') continue

    let position = begin
    if (begin >= oldEnd) position += lengthChange
    else if (offset > start) {
      // One input event can change text on both sides of an existing placeholder.
      position = value.indexOf(label, Math.max(copied, start))
      if (position < 0 || position + label.length > oldEnd + lengthChange) continue
    }
    if (position > copied) parts.push(value.slice(copied, position))
    parts.push(part)
    copied = position + label.length
  }
  if (copied < value.length) parts.push(value.slice(copied))
  return bindSceneText(parts, variables)
}

export function unlinkSceneVariable(text, variable) {
  return text.map(part => part?.variable === variable.id ? placeholder(variable.name) : part)
}

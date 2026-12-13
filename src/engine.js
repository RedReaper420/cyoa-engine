import { bindSceneText, unlinkSceneVariable } from './scene-text.js'

export const projectVersion = 2
export const visualEffects = ['none', 'sepia', 'noir', 'cool', 'dark']
export const animations = ['none', 'fade', 'float', 'slide']
export const variableTypes = ['number', 'boolean', 'string']
export const builtInVariableIcons = ['bag', 'heart', 'coins', 'key', 'flame', 'flag', 'diamond', 'lantern']
export const comparisons = {
  number: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'],
  boolean: ['eq', 'ne'],
  string: ['eq', 'ne', 'contains'],
}
export const operations = {
  number: ['set', 'add', 'subtract'],
  boolean: ['set', 'toggle'],
  string: ['set', 'append'],
}
// Asset URLs are rendered as image sources, including SVG.
export const supportedImage = /^data:image\/(?:png|jpeg|webp|gif|avif|svg\+xml);base64,[a-z0-9+/]+={0,2}$/i
export const id = () => crypto.randomUUID()
export const initialValue = type => ({ number: 0, boolean: false, string: '' })[type]
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

export function variableIconText(value) {
  const text = value.trim()
  let count = 0
  for (const _ of graphemes.segment(text)) {
    if (++count > 3) return ''
  }
  return text
}

export const makeScene = title => ({
  id: id(), title, text: [], background: '', effect: 'none', sprites: [], rules: [], choices: [],
})
export const makeProject = (title, firstScene) => {
  const scene = makeScene(firstScene)
  return {
    format: 'cyoa-engine', version: projectVersion, title, start: scene.id, assets: [], variables: [], nodes: [scene],
  }
}

function assert(condition, location) {
  if (!condition) throw new Error(location)
}

function records(items, location) {
  assert(Array.isArray(items), location)
  const ids = new Set()
  for (const item of items) {
    assert(item && typeof item.id === 'string' && item.id.length && !ids.has(item.id), location)
    ids.add(item.id)
  }
  return items
}

function typed(value, type) {
  return typeof value === type && (type !== 'number' || Number.isFinite(value))
}

function validateLogic(items, variables, kinds, location) {
  for (const item of records(items, location)) {
    const variable = variables.get(item.variable)
    assert(variable && kinds[variable.type].includes(item.op) && typed(item.value, variable.type), location)
  }
}

function validVariableIcon(icon, assets) {
  if (icon === undefined) return true
  switch (icon?.kind) {
    case 'none': return true
    case 'builtin': return builtInVariableIcons.includes(icon.name)
    case 'asset': return assets.has(icon.asset)
    case 'text': return typeof icon.text === 'string' && Boolean(variableIconText(icon.text))
    default: return false
  }
}

export function validateProject(project) {
  assert(project?.format === 'cyoa-engine' && [1, projectVersion].includes(project.version), 'format/version')
  const legacy = project.version === 1
  assert(typeof project.title === 'string', 'title')

  const assets = new Set()
  for (const asset of records(project.assets, 'assets')) {
    assert(typeof asset.name === 'string' && typeof asset.src === 'string' && supportedImage.test(asset.src), 'assets')
    assets.add(asset.id)
  }

  const variables = new Map()
  for (const variable of records(project.variables, 'variables')) {
    assert(typeof variable.name === 'string' && variableTypes.includes(variable.type)
      && typed(variable.initial, variable.type) && typeof variable.visible === 'boolean', 'variables')
    assert(validVariableIcon(variable.icon, assets), 'variables.icon')
    variables.set(variable.id, variable)
  }

  const nodes = records(project.nodes, 'nodes')
  const nodeIds = new Set(nodes.map(node => node.id))
  assert(nodeIds.has(project.start), 'start')
  for (const node of nodes) {
    assert(typeof node.title === 'string', 'nodes.title')
    assert(legacy ? typeof node.text === 'string' : Array.isArray(node.text) && node.text.every(part => (
      typeof part === 'string' || (part && typeof part === 'object' && variables.has(part.variable))
    )), 'nodes.text')
    assert((node.background === '' || assets.has(node.background)) && visualEffects.includes(node.effect), 'background')
    for (const sprite of records(node.sprites, 'sprites')) {
      assert(assets.has(sprite.asset) && visualEffects.includes(sprite.effect) && animations.includes(sprite.animation), 'sprites')
      assert(Number.isFinite(sprite.x) && sprite.x >= 0 && sprite.x <= 100
        && Number.isFinite(sprite.size) && sprite.size >= 5 && sprite.size <= 100, 'sprites')
    }
    for (const rule of records(node.rules, 'rules')) {
      validateLogic(rule.conditions, variables, comparisons, 'rules.conditions')
      validateLogic(rule.effects, variables, operations, 'rules.effects')
    }
    for (const choice of records(node.choices, 'choices')) {
      assert(typeof choice.label === 'string' && nodeIds.has(choice.target), 'choices')
      validateLogic(choice.conditions, variables, comparisons, 'choices.conditions')
      validateLogic(choice.effects, variables, operations, 'choices.effects')
    }
  }
  if (!legacy) return project
  return {
    ...project,
    version: projectVersion,
    nodes: nodes.map(node => ({ ...node, text: bindSceneText([node.text], project.variables) })),
  }
}

const compare = {
  eq: (left, right) => left === right,
  ne: (left, right) => left !== right,
  gt: (left, right) => left > right,
  gte: (left, right) => left >= right,
  lt: (left, right) => left < right,
  lte: (left, right) => left <= right,
  contains: (left, right) => left.includes(right),
}
const effects = {
  set: (_, value) => value,
  add: (left, value) => left + value,
  subtract: (left, value) => left - value,
  toggle: left => !left,
  append: (left, value) => left + value,
}

export function matches(conditions, values) {
  return conditions.every(({ variable, op, value }) => compare[op](values[variable], value))
}

function applyEffects(state, changes) {
  for (const { variable, op, value } of changes) {
    const result = effects[op](state[variable], value)
    if (typeof result === 'number' && !Number.isFinite(result)) throw new RangeError('Variable value')
    state[variable] = result
  }
}

function enter(node, previous, choice) {
  const values = { __proto__: null, ...previous }
  if (choice) applyEffects(values, choice.effects)
  for (const rule of node.rules) {
    if (matches(rule.conditions, values)) applyEffects(values, rule.effects)
  }
  return values
}

export function begin(project) {
  const node = project.nodes.find(item => item.id === project.start)
  const initial = Object.fromEntries(project.variables.map(variable => [variable.id, variable.initial]))
  const visit = { id: id(), node: node.id, parent: null, choice: '', values: enter(node, initial) }
  return { current: visit.id, visits: [visit] }
}

export const currentVisit = run => run.visits.find(visit => visit.id === run.current)

export function choose(project, run, choiceId) {
  const current = currentVisit(run)
  const source = project.nodes.find(node => node.id === current.node)
  const choice = source.choices.find(item => item.id === choiceId)
  if (!choice || !matches(choice.conditions, current.values)) return run

  const target = project.nodes.find(node => node.id === choice.target)
  const visit = {
    id: id(), node: target.id, parent: current.id, choice: choice.label, values: enter(target, current.values, choice),
  }
  return { current: visit.id, visits: [...run.visits, visit] }
}

export function rewind(run, visitId) {
  return run.visits.some(visit => visit.id === visitId) ? { ...run, current: visitId } : run
}

export function removeScene(project, sceneId) {
  if (project.nodes.length < 2) return
  project.nodes = project.nodes.filter(node => node.id !== sceneId)
  if (project.start === sceneId) project.start = project.nodes[0].id
  for (const node of project.nodes) node.choices = node.choices.filter(choice => choice.target !== sceneId)
}

export function removeAsset(project, assetId) {
  project.assets = project.assets.filter(asset => asset.id !== assetId)
  for (const variable of project.variables) {
    if (variable.icon?.kind === 'asset' && variable.icon.asset === assetId) delete variable.icon
  }
  for (const node of project.nodes) {
    if (node.background === assetId) node.background = ''
    node.sprites = node.sprites.filter(sprite => sprite.asset !== assetId)
  }
}

export function removeVariable(project, variableId) {
  const variable = project.variables.find(item => item.id === variableId)
  if (!variable) return
  project.variables = project.variables.filter(variable => variable.id !== variableId)
  for (const node of project.nodes) {
    node.text = unlinkSceneVariable(node.text, variable)
    for (const item of [...node.rules, ...node.choices]) {
      item.conditions = item.conditions.filter(condition => condition.variable !== variableId)
      item.effects = item.effects.filter(effect => effect.variable !== variableId)
    }
  }
}

export function historyRows(run) {
  const children = new Map()
  for (const visit of run.visits) {
    if (!children.has(visit.parent)) children.set(visit.parent, [])
    children.get(visit.parent).push(visit)
  }
  const rows = []
  const pending = [{ visit: run.visits[0], depth: 0 }]
  while (pending.length) {
    const row = pending.pop()
    rows.push(row)
    const branch = children.get(row.visit.id) ?? []
    for (let index = branch.length - 1; index >= 0; index--) {
      pending.push({ visit: branch[index], depth: row.depth + 1 })
    }
  }
  return rows
}

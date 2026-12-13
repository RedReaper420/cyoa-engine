import { refreshVariableIcons } from '../assets/variable-icons/catalog.js'
import { fileAsDataURL, makeDemo } from './demo.js'
import { editor } from './editor.js'
import {
  begin, choose, comparisons, id, initialValue, makeProject, makeScene, operations,
  removeAsset, removeScene, removeVariable, rewind, supportedImage, validateProject,
} from './engine.js'
import { translate } from './i18n.js'
import { icon } from './icons.js'
import { player } from './player.js'
import { bindSceneText, editSceneText } from './scene-text.js'
import { openStorage } from './storage.js'
import { escape, header } from './ui.js'
import { bindVariableIconEditor, variablePreview } from './variable-icon-editor.js'

const app = document.querySelector('#app')
const projectFile = document.querySelector('#project-file')
const imageFiles = document.querySelector('#image-files')
const status = document.querySelector('#status')
const state = {
  lang: 'en', mode: 'play', view: 'scenes', historyOpen: false, scene: '', folds: new Set(),
  project: null, run: null, modified: false,
}
const t = (key, values) => translate(state.lang, key, values)
let storage
let saveTimer
let storageStatus = ''
let toastTimer

function toast(key) {
  status.textContent = t(key)
  status.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { status.hidden = true }, 4000)
}

function showSaveStatus() {
  const element = document.querySelector('#autosave')
  if (element) element.innerHTML = storageStatus ? icon(storageStatus === 'saveState' ? 'check' : 'save', 15) + escape(t(storageStatus)) : ''
}

async function saveSession() {
  clearTimeout(saveTimer)
  saveTimer = undefined
  try {
    if (!storage) throw new Error('Storage unavailable')
    const { folds, historyOpen, ...snapshot } = state
    await storage.write(snapshot)
    storageStatus = 'saveState'
  } catch {
    storageStatus = 'saveFailed'
  }
  showSaveStatus()
}

function changed({ resetRun = true } = {}) {
  state.modified = true
  if (resetRun) state.run = null
  clearTimeout(saveTimer)
  saveTimer = setTimeout(saveSession, 200)
}

function render(focus = '', preserveScroll = true) {
  const editorPane = `.editor-workspace[data-view="${state.view}"]`
  const scrollPositions = new Map()
  if (preserveScroll) {
    state.historyOpen = app.querySelector('#history')?.open ?? state.historyOpen
    for (const selector of [editorPane, '.character-state', '.sidebar', '.history-list']) {
      scrollPositions.set(selector, app.querySelector(selector)?.scrollTop ?? 0)
    }
  }
  document.documentElement.lang = state.lang
  document.title = (state.project.title || t('untitled')) + ' · CYOA Engine'
  app.innerHTML = header(state, t) + (state.mode === 'play' ? player(state, t) : editor(state, t))
  showSaveStatus()
  for (const [selector, scrollTop] of scrollPositions) {
    const pane = app.querySelector(selector)
    if (pane) pane.scrollTop = scrollTop
  }
  const active = app.querySelector('.visit.active')
  if (active && state.historyOpen) {
    const list = active.closest('.history-list')
    const view = list.getBoundingClientRect()
    const button = active.getBoundingClientRect()
    if (button.bottom > view.bottom) list.scrollTop += button.bottom - view.bottom
    else if (button.top < view.top) list.scrollTop += button.top - view.top
  }
  if (focus) {
    const element = app.querySelector(focus)
    element?.focus({ preventScroll: !element.closest('.editor-workspace') })
  }
}

function play() {
  if (state.run) return
  try {
    state.run = begin(state.project)
  } catch {
    toast('valueError')
  }
}

function install(project, mode, modified) {
  state.project = project
  state.mode = mode
  state.view = 'scenes'
  state.scene = project.start
  state.folds.clear()
  state.run = null
  state.historyOpen = false
  state.modified = modified
  if (mode === 'play') play()
  render('', false)
  void saveSession()
}

function confirmAction(title, text, action) {
  if (document.querySelector('dialog')) return Promise.resolve(false)
  const dialog = document.createElement('dialog')
  dialog.setAttribute('aria-labelledby', 'dialog-title')
  dialog.innerHTML = `<h2 id="dialog-title">${t(title)}</h2><p>${t(text)}</p>
    <form method="dialog"><button class="button" value="cancel" autofocus>${t('cancel')}</button>
      <button class="button primary" value="ok">${t(action)}</button></form>`
  document.body.append(dialog)
  dialog.showModal()
  return new Promise(resolve => {
    dialog.addEventListener('close', () => {
      const accepted = dialog.returnValue === 'ok'
      dialog.remove()
      resolve(accepted)
    }, { once: true })
  })
}

const allowReplace = () => !state.modified || confirmAction('replaceTitle', 'replaceText', 'replace')

function exportProject() {
  const { project } = state
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = (project.title.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').slice(0, 100) || 'story') + '.cyoa'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  state.modified = false
  void saveSession()
  toast('exported')
}

function get(path) {
  return path.split('.').reduce((value, key) => value[key], state.project)
}

function property(path) {
  const index = path.lastIndexOf('.')
  return index < 0 ? [state.project, path] : [get(path.slice(0, index)), path.slice(index + 1)]
}

function bindPendingSceneText() {
  const { nodes, variables } = state.project
  for (const scene of nodes) scene.text = bindSceneText(scene.text, variables)
}

function updateBinding(control) {
  const path = control.dataset.bind
  const [object, key] = property(path)
  const old = object[key]
  let value = control.value
  if (key === 'text') value = editSceneText(old, value, state.project.variables, control.selectionEnd)
  else if (control.type === 'checkbox') value = control.checked
  else if (typeof old === 'number') {
    if (!control.validity.valid || !Number.isFinite(control.valueAsNumber)) return false
    value = control.valueAsNumber
  } else if (typeof old === 'boolean') value = value === 'true'
  if (value === old) return false

  object[key] = value
  if (key === 'variable') {
    const variable = state.project.variables.find(item => item.id === value)
    object.op = (path.includes('.conditions.') ? comparisons : operations)[variable.type][0]
    object.value = initialValue(variable.type)
  }
  if (key === 'type') {
    object.initial = initialValue(value)
    for (const scene of state.project.nodes) {
      for (const item of [...scene.rules, ...scene.choices]) {
        for (const [kind, operators] of [['conditions', comparisons], ['effects', operations]]) {
          for (const operation of item[kind].filter(entry => entry.variable === object.id)) {
            if (!operators[value].includes(operation.op)) operation.op = operators[value][0]
            operation.value = initialValue(value)
          }
        }
      }
    }
  }
  const preview = control.closest('.variable-card')?.querySelector('[data-variable-preview]')
  if (preview) preview.innerHTML = variablePreview(object, state.project.assets, t)
  changed()
  return true
}

async function deleteItem(kind, itemId) {
  const itemName = kind.slice(0, 1).toUpperCase() + kind.slice(1)
  if (!await confirmAction('remove' + itemName, 'remove' + itemName + 'Text', 'delete')) return
  const project = state.project
  if (kind === 'scene') {
    removeScene(project, itemId)
    if (state.scene === itemId) state.scene = project.start
  } else if (kind === 'asset') removeAsset(project, itemId)
  else removeVariable(project, itemId)
  state.folds.clear()
  changed()
  render()
}

function addNested(path, kind) {
  const list = get(path + '.' + kind)
  const item = { id: id() }
  if (kind === 'sprites') {
    Object.assign(item, { asset: state.project.assets[0].id, x: 72, size: 75, effect: 'none', animation: 'none' })
  } else {
    Object.assign(item, { conditions: [], effects: [] })
    if (kind === 'choices') {
      const next = state.project.nodes.find(scene => scene.id !== state.scene)
      Object.assign(item, { label: t('newChoice'), target: next?.id ?? state.scene })
    }
    state.folds.add(`${path}.${kind}.${list.length}`)
  }
  list.push(item)
  changed()
  render()
}

const actions = {
  play() {
    state.mode = 'play'
    play()
    render('[data-action="play"]')
    void saveSession()
  },
  editor() {
    state.mode = 'editor'
    render('[data-action="editor"]')
    void saveSession()
  },
  restart() {
    state.run = null
    play()
    render('#current-scene')
    void saveSession()
  },
  choose(choiceId) {
    try {
      const next = choose(state.project, state.run, choiceId)
      if (next === state.run) return
      state.run = next
      render('#current-scene')
      void saveSession()
    } catch {
      toast('valueError')
    }
  },
  rewind(visitId) {
    state.run = rewind(state.run, visitId)
    render('#current-scene')
    void saveSession()
  },
  async new() {
    if (await allowReplace()) install(makeProject(t('untitled'), t('first')), 'editor', true)
  },
  open() { projectFile.click() },
  save: exportProject,
  async demo() {
    try {
      const project = await makeDemo()
      if (await allowReplace()) install(project, 'play', false)
    } catch {
      toast('demoUnavailable')
    }
  },
  view(view) {
    state.view = view
    render(`[data-action="view"][data-id="${view}"]`)
    void saveSession()
  },
  'select-scene'(scene) {
    state.scene = scene
    state.view = 'scenes'
    render('.editor-content input')
    void saveSession()
  },
  'add-scene'() {
    const scene = makeScene(t('newScene'))
    state.project.nodes.push(scene)
    state.scene = scene.id
    changed()
    render('.editor-content input')
  },
  'set-start'(scene) {
    state.project.start = scene
    changed()
    render()
  },
  'delete-scene': scene => deleteItem('scene', scene),
  'delete-asset': asset => deleteItem('asset', asset),
  'delete-variable': variable => deleteItem('variable', variable),
  'add-rule': path => addNested(path, 'rules'),
  'add-choice': path => addNested(path, 'choices'),
  'add-sprite': path => addNested(path, 'sprites'),
  'add-logic'(path) {
    const variable = state.project.variables[0]
    const operators = path.endsWith('.conditions') ? comparisons : operations
    get(path).push({ id: id(), variable: variable.id, op: operators[variable.type][0], value: initialValue(variable.type) })
    changed()
    render()
  },
  'remove-item'(path) {
    const [list, key] = property(path)
    list.splice(Number(key), 1)
    state.folds.delete(path)
    changed()
    render()
  },
  'add-variable'() {
    const index = state.project.variables.length
    state.project.variables.push({ id: id(), name: t('newVariable'), type: 'number', initial: 0, visible: true })
    bindPendingSceneText()
    changed()
    render(`[data-bind="variables.${index}.name"]`)
  },
  'upload-images'() { imageFiles.click() },
}

document.addEventListener('click', event => {
  const history = app.querySelector('#history[open]')
  if (history && !history.contains(event.target)) history.open = false
}, true)

app.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]')
  if (button && !button.disabled) void actions[button.dataset.action](button.dataset.id)
})

app.addEventListener('input', ({ target }) => {
  if (target.dataset.bind && target.matches('textarea, input:not([type="checkbox"])')) updateBinding(target)
})

app.addEventListener('change', ({ target }) => {
  if (target.id === 'language') {
    state.lang = target.value
    render('#language')
    void saveSession()
  } else if (target.matches('select[data-bind], input[type="checkbox"][data-bind]')) {
    if (updateBinding(target)) render(`[data-bind="${target.dataset.bind}"]`)
  } else if (target.dataset.bind) {
    const path = target.dataset.bind
    if (target.type === 'number' && (!target.validity.valid || !Number.isFinite(target.valueAsNumber))) target.value = get(path)
    if (path.startsWith('variables.') && path.endsWith('.name')) {
      bindPendingSceneText()
      changed()
    }
    if (/^nodes\.\d+\.title$/.test(path)) {
      const scene = state.project.nodes.find(item => item.id === state.scene)
      app.querySelector('.editor-list .active span').textContent = scene.title || t('scene')
      for (const option of app.querySelectorAll('select[data-bind$=".target"] option')) {
        if (option.value === scene.id) option.textContent = scene.title || t('scene')
      }
    }
    if (path.endsWith('.label')) {
      const summary = target.closest('details').querySelector('summary')
      summary.lastChild.textContent = target.value || t('choice')
    }
  }
})

app.addEventListener('toggle', ({ target }) => {
  if (!target.isConnected) return
  if (target.dataset.fold) {
    if (target.open) state.folds.add(target.dataset.fold)
    else state.folds.delete(target.dataset.fold)
  }
}, true)

document.addEventListener('keydown', event => {
  if (state.mode !== 'play' || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.repeat
    || document.querySelector('dialog')) return
  if (event.key === 'Escape') {
    const history = app.querySelector('#history[open]')
    if (!history) return
    event.preventDefault()
    const restoreFocus = history.contains(document.activeElement)
    history.open = false
    if (restoreFocus) history.querySelector('summary').focus({ preventScroll: true })
    return
  }
  if (!/^[1-9]$/.test(event.key) || event.target.matches?.('input, textarea, select')) return
  const choice = app.querySelector(`.choice[aria-keyshortcuts="${event.key}"]`)
  if (choice) {
    event.preventDefault()
    choice.click()
  }
})

projectFile.addEventListener('change', async () => {
  const file = projectFile.files[0]
  projectFile.value = ''
  if (!file) return
  let project
  try {
    project = validateProject(JSON.parse((await file.text()).replace(/^\uFEFF/, '')))
  } catch {
    toast('invalidFile')
    return
  }
  if (await allowReplace()) {
    install(project, 'play', false)
    toast('imported')
  }
})

imageFiles.addEventListener('change', async () => {
  const files = Array.from(imageFiles.files)
  imageFiles.value = ''
  const project = state.project
  const results = await Promise.allSettled(files.map(async file => {
    const imageFile = /\.svg$/i.test(file.name) && file.type !== 'image/svg+xml'
      ? file.slice(0, file.size, 'image/svg+xml') : file
    const src = await fileAsDataURL(imageFile)
    if (!supportedImage.test(src)) throw new Error('Image format')
    const image = new Image()
    image.src = src
    await image.decode()
    return { id: id(), name: file.name, src }
  }))
  if (state.project !== project) return
  for (const result of results) {
    if (result.status === 'fulfilled') project.assets.push(result.value)
  }
  if (results.some(result => result.status === 'rejected')) toast('invalidImages')
  if (results.some(result => result.status === 'fulfilled')) {
    changed()
    if (state.mode === 'play') play()
    render()
  }
})

window.addEventListener('pagehide', () => { if (saveTimer) void saveSession() })

bindVariableIconEditor(app, () => state.project, t, () => changed({ resetRun: false }))

async function init() {
  await refreshVariableIcons()
  try {
    storage = await openStorage()
    const previous = await storage.read()
    if (previous) {
      const project = validateProject(previous.project)
      state.project = project
      state.run = previous.run
      state.lang = previous.lang === 'ru' ? 'ru' : 'en'
      state.mode = previous.mode === 'editor' ? 'editor' : 'play'
      if (['scenes', 'graph', 'assets', 'variables'].includes(previous.view)) state.view = previous.view
      state.scene = project.nodes.some(scene => scene.id === previous.scene) ? previous.scene : project.start
      state.modified = previous.modified === true
      storageStatus = 'saveState'
      if (state.mode === 'play') play()
      render()
      if (project !== previous.project) void saveSession()
      return
    }
  } catch {
    storageStatus = 'saveFailed'
  }
  try {
    install(await makeDemo(), 'play', false)
  } catch {
    install(makeProject(t('untitled'), t('first')), 'editor', false)
    toast('demoUnavailable')
  }
}

void init()

import { animations, comparisons, operations, variableTypes, visualEffects } from './engine.js'
import { icon } from './icons.js'
import { sceneTextForEditor } from './scene-text.js'
import { button, escape, field, input, select } from './ui.js'
import { variableIconEditor } from './variable-icon-editor.js'

const translated = (keys, t) => keys.map(key => [key, t(key)])
const named = (items, fallback) => items.map(item => [item.id, item.name || item.title || fallback])

function card(title, body, buttons = '') {
  return `<section class="panel"><div class="card-header"><h2>${escape(title)}</h2>${buttons}</div>${body}</section>`
}

function body(content, kind = '') {
  return `<div class="card-body ${kind}">${content}</div>`
}

function fold(path, title, inside, state) {
  return `<details class="mini-card" data-fold="${path}" ${state.folds.has(path) ? 'open' : ''}>
    <summary>${icon('chevron', 15)}${escape(title)}</summary>
    <div class="mini-card-body">${inside}</div>
  </details>`
}

function remove(path, action, t) {
  return button(action, '', 'trash', { data: path, title: t('delete'), kind: 'ghost danger' })
}

function valueInput(path, value, type, t) {
  if (type === 'boolean') return select(path, value, [['true', t('yes')], ['false', t('no')]])
  return input(path, value, type === 'number' ? 'number' : 'text', type === 'number' ? 'step="any"' : '')
}

function logicBlock(list, path, kind, variables, t) {
  const isCondition = kind === 'conditions'
  const note = !variables.length ? t('addVariablesFirst') : isCondition ? t('allConditions') : ''
  return `<section class="logic-block stack">
    <div class="logic-header"><strong>${t(kind)}</strong>
      ${button('add-logic', t(isCondition ? 'addCondition' : 'addEffect'), 'plus', { data: path, disabled: !variables.length })}
    </div>
    ${list.map((item, index) => {
      const base = `${path}.${index}`
      const variable = variables.find(candidate => candidate.id === item.variable)
      const operators = (isCondition ? comparisons : operations)[variable.type]
      return `<div class="row-with-delete"><div class="fields">
        ${field(t('variable'), select(base + '.variable', item.variable, named(variables, t('variable'))))}
        ${field(t('operation'), select(base + '.op', item.op, translated(operators, t)))}
        ${item.op === 'toggle' ? '' : field(t('value'), valueInput(base + '.value', item.value, variable.type, t))}
      </div>${remove(base, 'remove-item', t)}</div>`
    }).join('')}
    ${note ? `<p class="muted-copy">${note}</p>` : ''}
  </section>`
}

function logicPanels(item, path, variables, t) {
  return ['conditions', 'effects'].map(kind => logicBlock(item[kind], path + '.' + kind, kind, variables, t)).join('')
}

function appearance(scene, path, state, t) {
  const assets = named(state.project.assets, t('asset'))
  const effects = translated(visualEffects, t)
  const motions = translated(animations, t)
  return card(t('appearance'), body(`
    <div class="fields">
      ${field(t('background'), select(path + '.background', scene.background, [['', t('noImage')], ...assets]))}
      ${field(t('effect'), select(path + '.effect', scene.effect, effects))}
    </div>
    <div class="logic-header"><strong>${t('sprites')}</strong>
      ${button('add-sprite', t('addSprite'), 'plus', { data: path, disabled: !assets.length })}
    </div>
    ${assets.length ? '' : `<p class="muted-copy">${t('addAssetsFirst')}</p>`}
    ${scene.sprites.map((sprite, index) => {
      const base = `${path}.sprites.${index}`
      return `<div class="mini-card mini-card-body row-with-delete"><div class="fields">
        ${field(t('sprite'), select(base + '.asset', sprite.asset, assets))}
        ${field(t('position') + ' (%)', input(base + '.x', sprite.x, 'number', 'min="0" max="100" step="any"'))}
        ${field(t('size') + ' (%)', input(base + '.size', sprite.size, 'number', 'min="5" max="100" step="any"'))}
        ${field(t('effect'), select(base + '.effect', sprite.effect, effects))}
        ${field(t('animation'), select(base + '.animation', sprite.animation, motions))}
      </div>${remove(base, 'remove-item', t)}</div>`
    }).join('')}
  `, 'stack'))
}

function sceneForm(scene, path, state, t) {
  const { project } = state
  const start = project.start === scene.id
  const refs = named(project.nodes, t('scene'))
  const ruleForms = scene.rules.map((rule, index) => {
    const base = `${path}.rules.${index}`
    return fold(base, t('rule') + ' ' + (index + 1), logicPanels(rule, base, project.variables, t)
      + `<div>${remove(base, 'remove-item', t)}</div>`, state)
  }).join('')
  const choiceForms = scene.choices.map((choice, index) => {
    const base = `${path}.choices.${index}`
    return fold(base, choice.label || t('choice'), `<div class="row-with-delete"><div class="fields">
      ${field(t('choiceText'), input(base + '.label', choice.label))}
      ${field(t('target'), select(base + '.target', choice.target, refs))}
    </div>${remove(base, 'remove-item', t)}</div>` + logicPanels(choice, base, project.variables, t), state)
  }).join('')
  return [
    card(t('scene'), body(`
      ${field(t('sceneTitle'), input(path + '.title', scene.title))}
      ${field(t('description'), `<textarea data-bind="${path}.text">\n${escape(sceneTextForEditor(scene.text, project.variables))}</textarea>`, t('descriptionHint'))}
    `, 'stack'), `<div class="card-buttons">
      ${start ? `<span class="tag">${t('start')}</span>` : button('set-start', t('startScene'), 'flag', { data: scene.id })}
      ${project.nodes.length > 1 ? remove(scene.id, 'delete-scene', t) : ''}
    </div>`),
    appearance(scene, path, state, t),
    card(t('nodeLogic'), ruleForms ? body(ruleForms, 'stack') : '', button('add-rule', t('addRule'), 'plus', { data: path })),
    card(t('sceneChoices'), body(choiceForms || `<p class="muted-copy">${t('missingChoices')}</p>`, 'stack'),
      button('add-choice', t('addChoice'), 'plus', { data: path })),
  ].join('')
}

function sceneEditor(state, t) {
  const { project } = state
  const index = project.nodes.findIndex(scene => scene.id === state.scene)
  const list = card(`${t('scenes')} (${project.nodes.length})`, `<div class="editor-list">
    ${project.nodes.map(scene => `<button type="button" class="button ghost${scene.id === state.scene ? ' active' : ''}"
      data-action="select-scene" data-id="${escape(scene.id)}" ${scene.id === state.scene ? 'aria-current="true"' : ''}>
      ${icon('layers', 15)}<span>${escape(scene.title || t('scene'))}</span>
      ${scene.id === project.start ? `<span class="tag">${t('start')}</span>` : ''}
    </button>`).join('')}
  </div>`, button('add-scene', t('add'), 'plus'))
  return `<div class="editor-grid">${list}<div class="editor-content">${sceneForm(project.nodes[index], 'nodes.' + index, state, t)}</div></div>`
}

function assetEditor(project, t) {
  return card(t('assetTitle'), body(`
    ${project.assets.length ? `<div class="resource-grid">${project.assets.map((asset, index) => `<article class="mini-card">
      <img src="${escape(asset.src)}" alt="" loading="lazy">
      <div class="mini-card-body row-with-delete">
        ${field(t('name'), input(`assets.${index}.name`, asset.name))}
        ${remove(asset.id, 'delete-asset', t)}
      </div>
    </article>`).join('')}</div>` : `<p class="muted-copy">${t('assetsEmpty')}</p>`}
    <p class="muted-copy">${t('fileFormats')}</p>
  `, 'stack'), button('upload-images', t('upload'), 'plus'))
}

function variableEditor(state, t) {
  const { project } = state
  return card(t('variableTitle'), body(project.variables.length ? project.variables.map((variable, index) => {
    const base = 'variables.' + index
    return `<div class="mini-card mini-card-body variable-card">
      <div class="row-with-delete"><div class="fields">
        ${field(t('name'), input(base + '.name', variable.name))}
        ${field(t('type'), select(base + '.type', variable.type, translated(variableTypes, t)))}
        ${field(t('initial'), valueInput(base + '.initial', variable.initial, variable.type, t))}
        <label class="checkbox"><input type="checkbox" data-bind="${base}.visible" ${variable.visible ? 'checked' : ''}>${t('visible')}</label>
      </div>${remove(variable.id, 'delete-variable', t)}</div>
      ${variableIconEditor(variable, index, state, t)}
    </div>`
  }).join('') : `<p class="muted-copy">${t('variablesEmpty')}</p>`, 'stack'), button('add-variable', t('addVariable'), 'plus'))
}

function graphEditor(project, t) {
  const scenes = new Map(project.nodes.map(scene => [scene.id, scene]))
  const ranks = new Map([[project.start, 0]])
  const queue = [project.start]
  for (const id of queue) {
    for (const choice of scenes.get(id).choices) {
      if (ranks.has(choice.target)) continue
      ranks.set(choice.target, ranks.get(id) + 1)
      queue.push(choice.target)
    }
  }
  const rows = new Map()
  const positions = new Map()
  const baseFontSize = 16
  const nodeWidth = 178
  let width = 590
  let height = 180
  for (const scene of project.nodes) {
    const rank = ranks.get(scene.id) ?? 0
    const row = rows.get(rank) ?? 0
    const x = 38 + rank * 250
    const y = 30 + row * 108
    rows.set(rank, row + 1)
    positions.set(scene.id, { x, y })
    width = Math.max(width, x + 215)
    height = Math.max(height, y + 112)
  }
  const edges = project.nodes.flatMap(scene => scene.choices.map(choice => {
    return { from: scene.id, to: choice.target, label: choice.label, conditional: choice.conditions.length > 0 }
  }))
  const curves = edges.map(({ from, to, conditional }) => {
    const source = positions.get(from)
    const target = positions.get(to)
    const x = source.x + nodeWidth
    const y = source.y + 32
    const endY = target.y + 32
    const path = from === to
      ? `M${x},${y} C${x + 38},${y} ${x + 32},${y - 60} ${x - 30},${y - 33}`
      : target.x > source.x
        ? `M${x},${y} C${x + 50},${y} ${target.x - 50},${endY} ${target.x},${endY}`
        : `M${x},${y} C${x + 32},${y - 74} ${target.x - 35},${endY - 74} ${target.x},${endY}`
    return `<path d="${path}" fill="none" stroke="currentColor" stroke-width="1.5" ${conditional ? 'stroke-dasharray="5 4"' : ''} marker-end="url(#edge-tip)"/>`
  }).join('')
  return card(t('graphTitle'), `<div class="graph-scroll"><div class="graph-canvas"
    style="width:${width / baseFontSize}em;height:${height / baseFontSize}em;--node-width:${nodeWidth / baseFontSize}em">
    <svg aria-hidden="true" viewBox="0 0 ${width} ${height}">
      <defs><marker id="edge-tip" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path fill="currentColor" d="M0 0L8 4 0 8Z"/></marker></defs>
      ${curves}
    </svg>
    ${project.nodes.map(scene => {
      const { x, y } = positions.get(scene.id)
      const start = scene.id === project.start
      return `<button class="graph-node${start ? ' start' : ''}" type="button" style="left:${x / baseFontSize}em;top:${y / baseFontSize}em"
        data-action="select-scene" data-id="${escape(scene.id)}" title="${escape(scene.title || t('scene'))}">
        <strong>${escape(scene.title || t('scene'))}</strong><small>${start ? t('start') : scene.choices.length ? '' : t('noExit')}</small>
      </button>`
    }).join('')}
  </div></div><div class="graph-hint"><p class="muted-copy">${t('graphHint')}</p></div>
  ${edges.length ? `<details class="mini-card"><summary>${icon('chevron', 15)}${t('sceneChoices')}</summary>
    <div class="mini-card-body"><ul class="graph-edges">${edges.map(edge => `<li>
      ${escape(scenes.get(edge.from).title || t('scene'))} → ${escape(scenes.get(edge.to).title || t('scene'))}
      <span>· ${escape(edge.label || t('choice'))}</span>
    </li>`).join('')}</ul></div></details>` : ''}`)
}

export function editor(state, t) {
  const views = { scenes: 'layers', graph: 'graph', assets: 'image', variables: 'sliders' }
  const content = {
    scenes: () => sceneEditor(state, t),
    graph: () => graphEditor(state.project, t),
    assets: () => assetEditor(state.project, t),
    variables: () => variableEditor(state, t),
  }
  return `<main class="workspace editor-workspace" data-view="${state.view}">
    <div class="editor-heading">
      <label><span class="kicker">${t('projectTitle')}</span>${input('title', state.project.title)}</label>
      ${button('play', t('play'), 'play', { kind: 'primary' })}
    </div>
    <nav class="editor-nav" aria-label="${t('editor')}">
      ${Object.entries(views).map(([view, glyph]) => button('view', t(view), glyph,
        { data: view, kind: state.view === view ? 'active' : '', active: state.view === view })).join('')}
    </nav>
    ${content[state.view]()}
    <footer class="workspace-footer">
      <span class="foot-info" id="autosave"></span>
      ${button('demo', t('openDemo'), 'trail', { kind: 'ghost' })}
    </footer>
  </main>`
}

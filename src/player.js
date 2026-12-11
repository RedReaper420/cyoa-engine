import { currentVisit, historyRows, matches } from './engine.js'
import { icon } from './icons.js'
import { button, escape } from './ui.js'

const displayValue = (value, t) => typeof value === 'boolean' ? t(value ? 'on' : 'off') : String(value)

function description(node, variables, values, t) {
  const byName = new Map(variables.map(variable => [variable.name, values[variable.id]]))
  return node.text.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (original, name) => (
    byName.has(name.trim()) ? displayValue(byName.get(name.trim()), t) : original
  ))
}

function sceneCard(scene, assets, variables, values, t) {
  const background = assets.get(scene.background)
  return `<article class="panel scene-card">
    ${background ? `<img class="backdrop fx-${scene.effect}" src="${escape(background.src)}" alt="">` : ''}
    ${scene.sprites.map(sprite => `<div class="sprite" style="left:${sprite.x}%;height:${sprite.size}%">
      <img class="fx-${sprite.effect} motion-${sprite.animation}" src="${escape(assets.get(sprite.asset).src)}" alt="">
    </div>`).join('')}
    <span class="scene-chip">${icon('layers', 14)}${t('storyScene')}</span>
    <div class="scene-copy">
      <h2 tabindex="-1" id="current-scene">${escape(scene.title || t('scene'))}</h2>
      <p>${escape(description(scene, variables, values, t) || t('sceneEmpty'))}</p>
    </div>
  </article>`
}

function actions(choices, ending, visit, t) {
  return `<section class="panel actions" aria-labelledby="actions-title">
    <h2 class="section-label" id="actions-title">${t(choices.length ? 'choices' : ending ? 'ending' : 'noChoices')}</h2>
    ${choices.length ? `<div class="choices">
      ${choices.map((choice, index) => `<button type="button" class="choice" data-action="choose" data-id="${escape(choice.id)}"
        ${index < 9 ? `aria-keyshortcuts="${index + 1}"` : ''}>
        <span class="key" aria-hidden="true">${index < 9 ? index + 1 : '·'}</span>
        <span>${escape(choice.label || t('choice'))}</span>${icon('chevron', 17)}
      </button>`).join('')}
    </div>` : `<p class="choice-empty">${t('endHint')}</p>
      ${visit.parent ? button('rewind', t('back'), 'back', { data: visit.parent }) : button('restart', t('restart'), 'restart')}`}
  </section>`
}

function characterState(variables, values, t) {
  const variableIcons = { number: 'diamond', boolean: 'lantern', string: 'flag' }
  return `<section class="panel" aria-labelledby="state-title">
    <div class="panel-header">${icon('state')}<h2 id="state-title">${t('state')}</h2></div>
    ${variables.length ? `<ul class="variables">${variables.map(variable => {
      const value = values[variable.id]
      const glyph = variable.id === 'supplies' ? 'bag' : variableIcons[variable.type]
      return `<li class="variable"><span class="variable-symbol">${icon(glyph, 16)}</span>
        <span class="variable-name">${escape(variable.name || t('variable'))}</span>
        <span class="variable-value${value === false ? ' muted' : ''}">${escape(displayValue(value, t) || t('emptyValue'))}</span>
      </li>`
    }).join('')}</ul>` : `<p class="panel-note">${t('stateEmpty')}</p>`}
  </section>`
}

function history(run, scenes, open, t) {
  return `<details class="panel history" id="history" ${open ? 'open' : ''}>
    <summary class="panel-header">${icon('history')}<span class="panel-title">${t('history')}</span>
      <span class="history-count">${t('visited', { count: run.visits.length })}</span><span class="chevron">${icon('down', 14)}</span>
    </summary>
    <div class="history-body">
      <p>${t('rewindHint')}</p>
      <ol class="history-list">
        ${historyRows(run).map(({ visit, depth }) => `<li style="--indent:${Math.min(depth, 9)}">
          <button type="button" class="visit${visit.id === run.current ? ' active' : ''}" data-action="rewind" data-id="${escape(visit.id)}"
            ${visit.id === run.current ? 'aria-current="step"' : ''}>
            <span class="visit-dot"></span><strong>${escape(scenes.get(visit.node).title || t('scene'))}</strong>
            <small>${escape(visit.parent ? visit.choice || t('choice') : t('startingPoint'))}</small>
          </button>
        </li>`).join('')}
      </ol>
    </div>
  </details>`
}

export function player(state, t) {
  const { project, run } = state
  const title = escape(project.title || t('untitled'))
  if (!run) return `<main class="workspace"><div class="heading"><h1>${title}</h1></div>
    <p class="panel-note">${t('valueError')}</p>${button('editor', t('editProject'), 'editor')}</main>`

  const visit = currentVisit(run)
  const scenes = new Map(project.nodes.map(scene => [scene.id, scene]))
  const scene = scenes.get(visit.node)
  const assets = new Map(project.assets.map(asset => [asset.id, asset]))
  const choices = scene.choices.filter(choice => matches(choice.conditions, visit.values))
  return `<main class="workspace">
    <div class="heading player-heading">
      <h1>${title}</h1>
      ${button('restart', t('restart'), 'restart')}
    </div>
    <div class="player-layout">
      <div class="story-column">
        ${sceneCard(scene, assets, project.variables, visit.values, t)}
        ${actions(choices, !scene.choices.length, visit, t)}
      </div>
      <aside class="sidebar">
        ${characterState(project.variables.filter(variable => variable.visible), visit.values, t)}
        ${history(run, scenes, state.historyOpen, t)}
        ${visit.parent ? `<div class="sidebar-actions">${button('rewind', t('back'), 'back', { data: visit.parent, kind: 'ghost' })}</div>` : ''}
      </aside>
    </div>
    <footer class="workspace-footer">
      <span class="foot-info">${icon('trail', 15)}${t('sceneTotal', { count: project.nodes.length })}</span>
      ${button('editor', t('editProject'), 'editor', { kind: 'ghost' })}
    </footer>
  </main>`
}

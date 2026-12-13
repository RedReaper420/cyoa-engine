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
    ${characterState(variables.filter(variable => variable.visible), values, t)}
    <div class="scene-copy">
      <h2 tabindex="-1" id="current-scene">${escape(scene.title || t('scene'))}</h2>
      <p>${escape(description(scene, variables, values, t) || t('sceneEmpty'))}</p>
    </div>
  </article>`
}

function actions(choices, ending, visit, t) {
  return `<section class="panel actions" aria-labelledby="actions-title">
    <div class="actions-heading">
      <h2 class="section-label" id="actions-title">${t(choices.length ? 'choices' : ending ? 'ending' : 'noChoices')}</h2>
      ${choices.length || visit.parent ? button('restart', '', 'restart', { title: t('restart'), kind: 'ghost' }) : ''}
    </div>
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
  return `<section class="panel character-state" aria-label="${t('variables')}">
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
  return `<details class="history" id="history" ${open ? 'open' : ''}>
    <summary class="button" aria-label="${t('history')}" title="${t('history')}">
      ${icon('history')}<span class="history-title">${t('history')}</span><span class="chevron">${icon('down', 14)}</span>
    </summary>
    <div class="panel history-body">
      <p>${t('visited', { count: run.visits.length })}</p>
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
  if (!run) return `<main class="workspace player-workspace"><p class="panel-note">${t('valueError')}</p></main>`

  const visit = currentVisit(run)
  const scenes = new Map(project.nodes.map(scene => [scene.id, scene]))
  const scene = scenes.get(visit.node)
  const assets = new Map(project.assets.map(asset => [asset.id, asset]))
  const choices = scene.choices.filter(choice => matches(choice.conditions, visit.values))
  return `<main class="workspace player-workspace">
    <div class="player-layout">
      ${sceneCard(scene, assets, project.variables, visit.values, t)}
      ${history(run, scenes, state.historyOpen, t)}
      <aside class="sidebar">
        ${actions(choices, !scene.choices.length, visit, t)}
        ${visit.parent ? `<div class="sidebar-actions">${button('rewind', t('back'), 'back', { data: visit.parent, kind: 'ghost' })}</div>` : ''}
      </aside>
    </div>
  </main>`
}

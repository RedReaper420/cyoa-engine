import { builtInVariableIcons, variableIconText } from './engine.js'
import { icon } from './icons.js'
import { defaultVariableGlyph, escape, variableContents } from './ui.js'

function iconChoice(setting) {
  return setting?.kind === 'builtin' ? setting.name : setting?.kind ?? 'default'
}

function iconLabel(setting, asset, t) {
  switch (setting?.kind) {
    case 'builtin': return t(`glyph_${setting.name}`)
    case 'asset': return asset?.name || t('asset')
    case 'text': return setting.text.trim()
    case 'none': return t('iconNone')
    default: return t('iconDefault')
  }
}

export function variablePreview(variable, assets, t) {
  const asset = assets.find(item => item.id === variable.icon?.asset)
  return variableContents(variable, variable.initial, asset, t)
}

export function variableIconEditor(variable, index, state, t) {
  const settings = variable.icon
  const selected = iconChoice(settings)
  const asset = state.project.assets.find(item => item.id === settings?.asset)
  const fold = `variables.${index}.icon`
  const textId = `variable-icon-text-${index}`
  const assetId = `variable-icon-asset-${index}`
  const option = (key, label, glyph, panel = '') => `<button type="button" class="button" data-icon-choice="${key}"
    aria-pressed="${key === selected}" ${panel ? `aria-controls="${panel}"` : ''}>
    ${icon(glyph, 16)}<span>${escape(label)}</span>
  </button>`

  return `<div class="variable-appearance">
    <div class="variable-preview">
      <span class="muted-copy">${t('iconPreview')}</span>
      <div class="variable" data-variable-preview aria-live="polite">${variableContents(variable, variable.initial, asset, t)}</div>
    </div>
    <details class="mini-card variable-icon-picker" name="variable-icon-picker" data-variable-icon="${index}"
      data-fold="${fold}" ${state.folds.has(fold) ? 'open' : ''}>
      <summary>${icon('chevron', 15)}<span>${t('variableIcon')}</span>
        <bdi class="icon-selection" data-icon-selection>${escape(iconLabel(settings, asset, t))}</bdi>
      </summary>
      <div class="mini-card-body">
        <div class="icon-options" role="group" aria-label="${t('iconOptions')}">
          ${option('default', t('iconDefault'), defaultVariableGlyph(variable))}
          ${option('asset', t('asset'), 'image', assetId)}
          ${option('text', t('string'), 'text', textId)}
          ${option('none', t('iconNone'), 'minus')}
        </div>
        <div id="${assetId}" class="stack" data-icon-asset-panel ${selected === 'asset' ? '' : 'hidden'}>
          <p class="muted-copy">${t('assetTitle')}</p><div data-icon-assets></div>
        </div>
        <div id="${textId}" class="icon-text-panel" data-icon-text-panel ${selected === 'text' ? '' : 'hidden'}>
          <label class="field" for="${textId}-input"><span>${t('iconTextLabel')}</span>
            <input id="${textId}-input" type="text" data-icon-text value="${escape(settings?.kind === 'text' ? settings.text.trim() : '')}"
              autocomplete="off" spellcheck="false" dir="auto" placeholder="✦, HP" aria-describedby="${textId}-hint ${textId}-error">
            <small id="${textId}-hint">${t('iconTextHint')}</small>
          </label>
          <p class="icon-text-error" id="${textId}-error" data-icon-text-error role="alert" hidden>${t('iconTextError')}</p>
        </div>
        <div class="icon-options builtin-options" role="group" aria-label="${t('iconBuiltins')}">
          ${builtInVariableIcons.map(glyph => option(glyph, t(`glyph_${glyph}`), glyph)).join('')}
        </div>
      </div>
    </details>
  </div>`
}

function assetOptions(picker, variable, assets, t) {
  const list = picker.querySelector('[data-icon-assets]')
  if (list.hasChildNodes()) return
  // Populate on demand so each variable card doesn't copy the story's embedded images.
  if (!assets.length) {
    list.innerHTML = `<p class="muted-copy">${t('addAssetsFirst')}</p>`
    return
  }
  list.innerHTML = `<div class="icon-options" role="group" aria-label="${t('assetTitle')}">${assets.map(asset => `
    <button type="button" class="button" data-icon-asset="${escape(asset.id)}"
      aria-pressed="${variable.icon?.kind === 'asset' && asset.id === variable.icon.asset}">
      <img src="${escape(asset.src)}" alt="" loading="lazy"><span>${escape(asset.name || t('asset'))}</span>
    </button>`).join('')}</div>`
}

function activateOption(picker, choice) {
  for (const button of picker.querySelectorAll('[data-icon-choice]')) {
    button.setAttribute('aria-pressed', String(button.dataset.iconChoice === choice))
  }
  picker.querySelector('[data-icon-asset-panel]').hidden = choice !== 'asset'
  picker.querySelector('[data-icon-text-panel]').hidden = choice !== 'text'
  if (choice !== 'asset') picker.querySelector('[data-icon-assets]').replaceChildren()
}

export function bindVariableIconEditor(root, getProject, t, onChange) {
  function apply(picker, variable, setting, asset) {
    if (setting) variable.icon = setting
    else delete variable.icon
    picker.querySelector('[data-icon-selection]').textContent = iconLabel(setting, asset, t)
    picker.parentElement.querySelector('[data-variable-preview]').innerHTML = variableContents(variable, variable.initial, asset, t)
    onChange()
  }

  root.addEventListener('click', ({ target }) => {
    const button = target.closest('button[data-icon-choice], button[data-icon-asset]')
    if (!button) return
    const picker = button.closest('[data-variable-icon]')
    const { assets, variables } = getProject()
    const variable = variables[picker.dataset.variableIcon]
    const choice = button.dataset.iconChoice
    if (choice) activateOption(picker, choice)

    if (choice === 'asset') {
      assetOptions(picker, variable, assets, t)
    } else if (choice === 'text') {
      const input = picker.querySelector('[data-icon-text]')
      input.value = variable.icon?.kind === 'text' ? variable.icon.text.trim() : ''
      input.removeAttribute('aria-invalid')
      picker.querySelector('[data-icon-text-error]').hidden = true
      input.focus()
    } else if (choice) {
      if (iconChoice(variable.icon) === choice) return
      if (choice === 'default') apply(picker, variable)
      else if (choice === 'none') apply(picker, variable, { kind: 'none' })
      else apply(picker, variable, { kind: 'builtin', name: choice })
    } else {
      const asset = assets.find(item => item.id === button.dataset.iconAsset)
      if (!asset || (variable.icon?.kind === 'asset' && variable.icon.asset === asset.id)) return
      for (const option of picker.querySelectorAll('[data-icon-asset]')) {
        option.setAttribute('aria-pressed', String(option === button))
      }
      apply(picker, variable, { kind: 'asset', asset: asset.id }, asset)
    }
  })

  function handleText({ target, isComposing }) {
    if (isComposing || !target.matches('[data-icon-text]')) return
    const picker = target.closest('[data-variable-icon]')
    const text = variableIconText(target.value)
    const invalid = Boolean(target.value.trim() && !text)
    target.setAttribute('aria-invalid', String(invalid))
    picker.querySelector('[data-icon-text-error]').hidden = !invalid
    const variable = getProject().variables[picker.dataset.variableIcon]
    if (text && (variable.icon?.kind !== 'text' || variable.icon.text.trim() !== text)) {
      apply(picker, variable, { kind: 'text', text })
    }
  }

  root.addEventListener('input', handleText)
  root.addEventListener('compositionend', handleText)
  root.addEventListener('toggle', ({ target }) => {
    if (!target.isConnected || !target.matches('[data-variable-icon]')) return
    if (!target.open) {
      target.querySelector('[data-icon-assets]').replaceChildren()
    } else if (!target.querySelector('[data-icon-asset-panel]').hidden) {
      const { variables, assets } = getProject()
      assetOptions(target, variables[target.dataset.variableIcon], assets, t)
    }
  }, true)
}

import { refreshVariableIcons, variableIconFiles } from '../assets/variable-icons/catalog.js'
import { variableIconText } from './engine.js'
import { icon, variableGlyph } from './icons.js'
import { defaultVariableGlyph, escape, variableContents } from './ui.js'

const builtinPrefix = 'builtin:'

function iconChoice(setting) {
  if (setting?.kind === 'builtin') return variableIconFiles.has(setting.name) ? builtinPrefix + setting.name : 'default'
  return setting?.kind ?? 'default'
}

function iconLabel(setting, asset, t) {
  switch (setting?.kind) {
    case 'builtin': return t(variableIconFiles.has(setting.name) ? `glyph_${setting.name}` : 'iconDefault')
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

function iconOption(key, label, graphic, selected, panel = '') {
  return `<button type="button" class="button" data-icon-choice="${escape(key)}"
    aria-pressed="${key === selected}" ${panel ? `aria-controls="${panel}"` : ''}>
    ${graphic}<span>${escape(label)}</span>
  </button>`
}

function builtInOptions(selected, t) {
  return [...variableIconFiles.keys()].map(name => (
    iconOption(builtinPrefix + name, t(`glyph_${name}`), variableGlyph(name), selected)
  )).join('')
}

const iconCatalog = t => JSON.stringify([...variableIconFiles].map(([name, file]) => [file, t(`glyph_${name}`)]))

export function variableIconEditor(variable, index, state, t) {
  const settings = variable.icon
  const selected = iconChoice(settings)
  const asset = state.project.assets.find(item => item.id === settings?.asset)
  const fold = `variables.${index}.icon`
  const textId = `variable-icon-text-${index}`
  const assetId = `variable-icon-asset-${index}`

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
          ${iconOption('default', t('iconDefault'), variableGlyph(defaultVariableGlyph(variable)), selected)}
          ${iconOption('asset', t('asset'), icon('image', 16), selected, assetId)}
          ${iconOption('text', t('string'), icon('text', 16), selected, textId)}
          ${iconOption('none', t('iconNone'), icon('minus', 16), selected)}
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
        <div class="icon-options builtin-options" role="group" aria-label="${t('iconBuiltins')}" data-icon-catalog="${escape(iconCatalog(t))}">
          ${builtInOptions(selected, t)}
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
  function showSelection(picker, variable, asset) {
    picker.querySelector('[data-icon-selection]').textContent = iconLabel(variable.icon, asset, t)
    picker.parentElement.querySelector('[data-variable-preview]').innerHTML = variableContents(variable, variable.initial, asset, t)
  }

  function apply(picker, variable, setting, asset) {
    if (setting) variable.icon = setting
    else delete variable.icon
    showSelection(picker, variable, asset)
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
    } else if (choice === 'default') {
      if (variable.icon) apply(picker, variable)
    } else if (choice) {
      if (iconChoice(variable.icon) === choice) return
      if (choice === 'none') apply(picker, variable, { kind: 'none' })
      else apply(picker, variable, { kind: 'builtin', name: choice.slice(builtinPrefix.length) })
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
  root.addEventListener('toggle', async ({ target }) => {
    if (!target.isConnected || !target.matches('[data-variable-icon]')) return
    if (!target.open) {
      target.querySelector('[data-icon-assets]').replaceChildren()
      return
    }
    if (!target.querySelector('[data-icon-asset-panel]').hidden) {
      const { variables, assets } = getProject()
      assetOptions(target, variables[target.dataset.variableIcon], assets, t)
    }
    await refreshVariableIcons()
    if (!target.isConnected || !target.open) return

    const { variables, assets } = getProject()
    const variable = variables[target.dataset.variableIcon]
    const grid = target.querySelector('.builtin-options')
    const catalog = iconCatalog(t)
    if (grid.dataset.iconCatalog === catalog) return
    grid.dataset.iconCatalog = catalog
    const focused = grid.contains(document.activeElement) ? document.activeElement.dataset.iconChoice : ''
    const active = target.querySelector('[data-icon-choice][aria-pressed="true"]')?.dataset.iconChoice
    const selected = active === 'asset' || active === 'text' ? active : iconChoice(variable.icon)
    grid.innerHTML = builtInOptions(selected, t)
    const defaultOption = target.querySelector('[data-icon-choice="default"]')
    defaultOption.setAttribute('aria-pressed', String(selected === 'default'))
    defaultOption.querySelector('.variable-glyph')?.remove()
    defaultOption.insertAdjacentHTML('afterbegin', variableGlyph(defaultVariableGlyph(variable)))
    showSelection(target, variable, assets.find(item => item.id === variable.icon?.asset))
    if (focused) {
      const button = [...grid.children].find(option => option.dataset.iconChoice === focused) ?? target.querySelector('summary')
      button.focus({ preventScroll: true })
    }
  }, true)
}

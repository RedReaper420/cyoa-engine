import { variableIconFiles } from '../assets/variable-icons/catalog.js'
import manifest from '../package.json' with { type: 'json' }
import { icon, variableGlyph } from './icons.js'

export function escape(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character])
}

export const displayValue = (value, t) => typeof value === 'boolean' ? t(value ? 'on' : 'off') : String(value)

export function defaultVariableGlyph(variable) {
  const icons = { number: 'diamond', boolean: 'lantern', string: 'flag' }
  return variable.id === 'supplies' ? 'bag' : icons[variable.type]
}

export function variableContents(variable, value, asset, t) {
  const setting = variable.icon
  let symbol = ''
  if (setting?.kind === 'text') {
    symbol = `<span class="variable-symbol text-symbol" aria-hidden="true"><bdi>${escape(setting.text.trim())}</bdi></span>`
  } else if (setting?.kind === 'asset' && asset) {
    symbol = `<span class="variable-symbol"><img src="${escape(asset.src)}" alt=""></span>`
  } else if (setting?.kind !== 'none') {
    const glyph = setting?.kind === 'builtin' && variableIconFiles.has(setting.name) ? setting.name : defaultVariableGlyph(variable)
    const drawing = variableGlyph(glyph)
    if (drawing) symbol = `<span class="variable-symbol">${drawing}</span>`
  }
  return `${symbol}<span class="variable-name">${escape(variable.name || t('variable'))}</span>
    <span class="variable-value${value === false ? ' muted' : ''}">${escape(displayValue(value, t) || t('emptyValue'))}</span>`
}

export function button(action, label, glyph, options = {}) {
  const { kind = '', title = label, data = '', disabled = false, active } = options
  const iconOnly = !label
  return `<button type="button" class="${iconOnly ? 'icon-button' : 'button'} ${kind}" data-action="${action}"
    ${data ? `data-id="${escape(data)}"` : ''} ${title ? `title="${escape(title)}" aria-label="${escape(title)}"` : ''}
    ${disabled ? 'disabled' : ''} ${active === undefined ? '' : `aria-pressed="${active}"`}>
    ${glyph ? icon(glyph, 16) : ''}${label ? `<span>${escape(label)}</span>` : ''}
  </button>`
}

export function select(path, value, choices, disabled = false) {
  return `<select data-bind="${path}" ${disabled ? 'disabled' : ''}>
    ${choices.map(([key, label]) => `<option value="${escape(key)}" ${String(value) === String(key) ? 'selected' : ''}>${escape(label)}</option>`).join('')}
  </select>`
}

export const field = (label, control, hint = '') => `<label class="field"><span>${escape(label)}</span>${control}
  ${hint ? `<small>${escape(hint)}</small>` : ''}</label>`

export const input = (path, value, type = 'text', limits = '') => (
  `<input type="${type}" data-bind="${path}" value="${escape(value)}" ${limits}>`
)

export function header(state, t) {
  const title = escape(state.project.title || t('untitled'))
  return `<header class="topbar"><div class="topbar-inner${state.mode === 'play' ? ' with-story' : ''}">
    <div class="brand"><span class="brand-mark">${icon('brand', 22)}</span>
      <span class="brand-text"><span>CYOA <span class="brand-engine">Engine</span></span>
        <span class="brand-version">v${escape(manifest.version)}</span></span>
    </div>
    ${state.mode === 'play' ? `<h1 class="story-title" title="${title}">${title}</h1>` : ''}
    <nav class="mode" aria-label="CYOA Engine">
      ${['play', 'editor'].map(mode => button(mode, t(mode), mode, { kind: 'ghost' + (state.mode === mode ? ' active' : ''), active: state.mode === mode })).join('')}
    </nav>
    <div class="tools">
      ${button('new', t('newProject'), 'plus', { kind: 'ghost' })}
      ${button('open', t('open'), 'open', { kind: 'ghost' })}
      ${button('save', t('save'), 'save', { kind: 'primary' })}
      <label class="language">${icon('globe', 16)}
        <select id="language" aria-label="${t('language')}">
          <option value="en" lang="en" ${state.lang === 'en' ? 'selected' : ''}>EN</option>
          <option value="ru" lang="ru" ${state.lang === 'ru' ? 'selected' : ''}>RU</option>
        </select>
        <span class="language-chevron">${icon('down', 12)}</span>
      </label>
    </div>
  </div></header>`
}

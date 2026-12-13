// Optional labels for the original icons. The folder determines which files are available.
export const variableIcons = new Map([
  ['bag', { en: 'Backpack', ru: 'Рюкзак' }],
  ['heart', { en: 'Heart', ru: 'Сердце' }],
  ['coins', { en: 'Coins', ru: 'Монеты' }],
  ['key', { en: 'Key', ru: 'Ключ' }],
  ['flame', { en: 'Flame', ru: 'Огонь' }],
  ['flag', { en: 'Flag', ru: 'Флаг' }],
  ['diamond', { en: 'Diamond', ru: 'Ромб' }],
  ['lantern', { en: 'Lantern', ru: 'Фонарь' }],
])

export const variableIconFiles = new Map([...variableIcons.keys()].map(name => [name, `${name}.svg`]))
const svgTitles = new Map()
const svgNamespace = 'http://www.w3.org/2000/svg'

export function isVariableIconName(name) {
  return typeof name === 'string' && name.trim() !== '' && name !== '.' && name !== '..'
    && !/[\u0000-\u001f\u007f/\\]/u.test(name)
}

export function variableIconLabel(name, language) {
  const labels = variableIcons.get(name)
  return labels?.[language] ?? labels?.en ?? svgTitles.get(name) ?? (name.replace(/[-_]+/g, ' ').trim() || name)
}

function readSvgTitle(file) {
  return new Promise(resolve => {
    const request = new XMLHttpRequest()
    request.open('GET', new URL(encodeURIComponent(file), import.meta.url))
    request.responseType = 'document'
    request.timeout = 5000
    request.onloadend = () => {
      const svg = request.response?.documentElement
      if (request.status !== 200 || svg?.localName !== 'svg' || svg.namespaceURI !== svgNamespace) {
        resolve('')
        return
      }
      for (const child of svg.children) {
        if (child.localName !== 'title' || child.namespaceURI !== svgNamespace) continue
        const title = child.textContent.replace(/\s+/gu, ' ').trim()
        if (title) {
          resolve(title)
          return
        }
      }
      resolve('')
    }
    request.send()
  })
}

let iconRequest

async function discoverIcons() {
  try {
    const response = await fetch(new URL('./catalog.json', import.meta.url), { cache: 'no-store' })
    if (!response.ok) return
    const files = await response.json()
    if (!Array.isArray(files)) return

    const discovered = new Map()
    for (const file of files) {
      if (typeof file !== 'string' || !/\.svg$/i.test(file)) continue
      const name = file.slice(0, -4)
      if (isVariableIconName(name) && (!discovered.has(name) || file.endsWith('.svg'))) discovered.set(name, file)
    }

    const titles = await Promise.allSettled([...discovered].filter(([name]) => !variableIcons.has(name))
      .map(async ([name, file]) => [name, await readSvgTitle(file)]))
    svgTitles.clear()
    for (const result of titles) {
      if (result.status === 'fulfilled') {
        const [name, title] = result.value
        if (title) svgTitles.set(name, title)
      }
    }

    variableIconFiles.clear()
    for (const name of new Set([...variableIcons.keys(), ...discovered.keys()])) {
      if (discovered.has(name)) variableIconFiles.set(name, discovered.get(name))
    }
  } catch {
    // Static hosts can still use the original catalog, and a failed refresh keeps the last list.
  }
}

export function refreshVariableIcons() {
  iconRequest ??= discoverIcons().finally(() => { iconRequest = undefined })
  return iconRequest
}

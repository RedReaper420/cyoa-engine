const paths = {
  brand: '<path d="M5 5.5v13m0-7h4a5 5 0 0 0 5-5v-1m-5 6a5 5 0 0 1 5 5v2"/><circle cx="5" cy="4" r="1.5"/><circle cx="5" cy="20" r="1.5"/><circle cx="14" cy="4" r="1.5"/><circle cx="14" cy="20" r="1.5"/>',
  play: '<path d="m8 5 11 7-11 7z"/>',
  editor: '<path d="m13.5 6.5 4 4M5 19l4.4-1 10-10a2.8 2.8 0 0 0-4-4l-10 10L5 19Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  open: '<path d="M3 19V6a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v2m-17 9h15a1 1 0 0 0 1-.7l2-7.3H6l-3 8Z"/>',
  save: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2 2.4 3 5.2 3 8.5s-1 6.1-3 8.5c-2-2.4-3-5.2-3-8.5s1-6.1 3-8.5Z"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  restart: '<path d="M3.5 10a8.6 8.6 0 1 1 1.8 7.6M3.5 4v6h6"/>',
  back: '<path d="m10 5-7 7 7 7m-7-7h17"/>',
  history: '<path d="M12 7v5l3 2M4 6v5h5m-5-.2a8.4 8.4 0 1 1 1 6.7"/>',
  layers: '<path d="m12 4 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  diamond: '<path d="m12 4 8 8-8 8-8-8 8-8Z"/>',
  bag: '<rect x="5" y="7" width="14" height="13" rx="3"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-6 8h6"/>',
  lantern: '<path d="M9 7V5a3 3 0 0 1 6 0v2M7 8h10l2 10H5L7 8Zm-2 13h14m-7-10v4"/>',
  graph: '<path d="M5 6v12m2-6h5a5 5 0 0 0 5-5m-5 5a5 5 0 0 1 5 5"/><circle cx="5" cy="4" r="2"/><circle cx="5" cy="20" r="2"/><circle cx="17" cy="5" r="2"/><circle cx="17" cy="19" r="2"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m3 17 5-4 3 2 4-5 6 7"/>',
  sliders: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>',
  trash: '<path d="M4 7h16m-11 0V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  flag: '<path d="M5 21V4m0 1c5-4 8 4 14 0v9c-6 4-9-4-14 0"/>',
  heart: '<path d="M20 12c4-4-2-10-6-6l-2 2-2-2C6 2 0 8 4 12l8 8Z"/>',
  coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v8c0 1.7 2.7 3 6 3m-6-7c0 1.7 2.7 3 6 3m6-7v4"/><ellipse cx="16" cy="14" rx="5" ry="2.5"/><path d="M11 14v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4"/>',
  key: '<circle cx="8" cy="9" r="4.5"/><path d="m11.5 12.5 7 7 2-2m-4 0 2-2"/>',
  flame: '<path d="M12 3c1 4-4 5.5-2 9 1.5-.5 3-1.6 3.5-3.5C17 11 19 13 19 16a7 7 0 0 1-14 0c0-5.5 4-8.5 7-13Z"/>',
  text: '<path d="M5 7V5h14v2m-7-2v14m-3 0h6"/>',
  minus: '<path d="M5 12h14"/>',
  trail: '<circle cx="5" cy="17" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 17h6a3 3 0 0 0 0-6h-2a2.5 2.5 0 0 1 0-5h6"/>',
}

export function icon(name, size = 18) {
  const length = `${size / 16}rem`
  return `<svg width="${length}" height="${length}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? ''}</svg>`
}

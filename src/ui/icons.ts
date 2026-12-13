const paths: Record<string, string> = {
  play: '<path fill="currentColor" stroke="none" d="M5 2l16 10L5 22z"/>',
  cpu: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M12 3v3M1 11v5m22-5v5M8 11v2m8-2v2m-6 3h4"/>',
  local:
    '<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2M16 4a4 4 0 1 1 0 7m2 3c3 1 4 3 4 7"/>',
  arcade:
    '<path d="M6 3h12v5a6 6 0 0 1-12 0zM6 5H2v2a5 5 0 0 0 5 5m11-7h4v2a5 5 0 0 1-5 5m-5 2v6m-5 1h10"/>',
  survival: '<path d="M12 2c2 7-5 7-2 12 3-2 5-4 6-8 8 9 3 16-4 16S1 15 6 9c0 3 1 3 1 3 0-4 4-6 5-10z"/>',
  train:
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
  gear: '<path d="M9 5l1-3h4l1 3 2 1 3-.4 2 4-2 2v2l2 2-2 4-3-.8-2 1L14 23h-4l-1-3-2-1-3 .7-2-4 2-2v-2l-2-2 2-4L7 6z" transform="translate(1 0) scale(.91)"/><circle cx="12" cy="11.5" r="3.2"/>',
  volume: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q6 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  screen: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  close: '<path d="M5 5l14 14M5 19L19 5"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  keyboard:
    '<rect x="1.5" y="5" width="21" height="14" rx="2"/><path d="M5 9h.5M9 9h.5M13 9h.5M17 9h.5M5 12h.5M9 12h.5M13 12h.5M17 12h.5M8 15.5h8"/>',
  stats: '<path d="M4 21v-8h3v8zm7 0V4h3v17zm7 0V9h3v12z"/>',
  arrow: '<path d="M9 5l7 7-7 7"/>',
  next: '<path stroke-width="3" d="M4 5l6 7-6 7m9-14 6 7-6 7"/>',
  pause: '<path stroke-width="5" d="M8 4v16m8-16v16"/>',
  dice: '<path d="M4 3h16v17H4zM8 7h.1M16 16h.1M12 12h.1M8 16h.1M16 7h.1" stroke-width="2.5"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  reset: '<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
  down: '<path d="M12 2v13m-6-6 6 6 6-6M3 16v5h18v-5"/>',
}
export const icon = (i: string) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">' +
  paths[i] +
  '</svg>'

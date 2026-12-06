const paths = {
  bluetooth: '<path d="m7 7 10 10-5 5V2l5 5L7 17"/><path d="m7 7 10 10M7 17 17 7"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 21h16"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  gauge: '<path d="M4 19a9 9 0 1 1 16 0M12 12l4-4M7 19h10"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  alert: '<path d="m12 3 10 18H2L12 3zM12 9v5m0 3h.01"/>',
  trip: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.8z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  fuel: '<path d="M4 21V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v17M3 21h14M16 8h2l3 3v7a2 2 0 0 1-4 0v-5"/><path d="M7 6h6v5H7z"/>',
  thermo: '<path d="M14 14.8V5a3 3 0 0 0-6 0v9.8a5 5 0 1 0 6 0z"/><path d="M11 11v7"/>',
  bolt: '<path d="m13 2-3 9h7l-6 11 2-9H6z"/>',
  car: '<path d="m5 11 2-5h10l2 5M3 11h18l1 3v5h-3v-2H5v2H2v-5zM6 14h.01M18 14h.01"/>',
  route: '<path d="M4 19c0-3 5-3 5-6s-5-3-5-6 5-3 5-6m6 18c0-3 5-3 5-6s-5-3-5-6 5-3 5-6"/>'
};
export function icon(name, size = 22) { return `<svg class="ui-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.gauge}</svg>`; }

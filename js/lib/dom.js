// Kleine DOM-Helfer. Alle Werte aus den Daten gehen über esc(), nie roh ins HTML.
export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Tagged Template: html`<b>${name}</b>` escaped alle eingesetzten Werte.
// Bereits gebautes HTML wird mit raw() markiert und nicht erneut escaped.
const RAW = Symbol('raw');
export const raw = (s) => ({ [RAW]: true, s: String(s) });
export const html = (strings, ...vals) =>
  raw(strings.reduce((out, str, i) => {
    if (i === 0) return str;
    const v = vals[i - 1];
    const part = Array.isArray(v) ? v.map((x) => (x?.[RAW] ? x.s : esc(x))).join('') : v?.[RAW] ? v.s : esc(v);
    return out + part + str;
  }, ''));

export const render = (el, tpl) => { el.innerHTML = tpl?.[RAW] ? tpl.s : esc(tpl); };

/**
 * Look B (core/look.ts): the browser window frame drawn over doc and demo pages: a dark tab strip
 * (40 px) and a toolbar (47 px + 1 px line) = 88 px, in a shadow root on <html> so the page's own
 * CSS never touches it. Simple shapes drawn for this recorder; no product artwork copied.
 *
 * The active tab and the URL follow the real page: the active tab is the docs tab on any page that
 * is not the demo origin, and the demo ("localhost:<port>") tab on the demo origin; its title is
 * the page's own document.title, the URL its own location (host bright, path grey, no scheme). The
 * inactive tabs' titles come from the previous pages (carried by look-b.ts before each navigation).
 *
 * Page JS only (a string): runs from the look-B init script on every navigation.
 */

/** Ids inside the frame's shadow root, for clicks from Node (look-b.ts clickFrameTab). */
export const FRAME_HOST_ID = 'ar-browser-frame';
export const FRAME_TAB_IDS = { docs: 'tab-docs', demo: 'tab-demo' } as const;

const ICON = {
  docsFav:
    '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="3.5" fill="#6f6cf4"/><path d="M5 11.2 8.2 4.6l2.9 6.6-3-1.5z" fill="#fff"/></svg>',
  globe:
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#9aa0a6" stroke-width="1.2"><circle cx="8" cy="8" r="6.2"/><path d="M1.8 8h12.4M8 1.8c2 2 2 10.4 0 12.4M8 1.8c-2 2-2 10.4 0 12.4"/></svg>',
  bookFav:
    '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="3.5" fill="#6f6cf4"/><path d="M5 11.2 8.2 4.6l2.9 6.6-3-1.5z" fill="#fff"/></svg>',
  close:
    '<svg width="16" height="16" viewBox="0 0 16 16" stroke="#c4c7c5" stroke-width="1.3" stroke-linecap="round"><path d="m5 5 6 6M11 5l-6 6"/></svg>',
  plus:
    '<svg width="16" height="16" viewBox="0 0 16 16" stroke="#c4c7c5" stroke-width="1.4" stroke-linecap="round"><path d="M8 3v10M3 8h10"/></svg>',
  chevron:
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#c4c7c5" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 6.5 3.5 3.5 3.5-3.5"/></svg>',
  back:
    '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#e3e3e3" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 10H4.5M9.5 5l-5 5 5 5"/></svg>',
  fwd:
    '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#7c7f83" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h11.5M10.5 5l5 5-5 5"/></svg>',
  reload:
    '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#e3e3e3" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15.4 8.2A5.8 5.8 0 1 0 15.6 12"/><path d="M15.8 3.8v4.6h-4.6"/></svg>',
  tune:
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#e3e3e3" stroke-width="1.3" stroke-linecap="round"><path d="M2.5 5h6.5M12 5h1.5M2.5 11h1.5M7 11h6.5"/><circle cx="10.5" cy="5" r="1.5"/><circle cx="5.5" cy="11" r="1.5"/></svg>',
  info:
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#e3e3e3" stroke-width="1.3"><circle cx="8" cy="8" r="6"/><path d="M8 7.2v4M8 4.9v.2" stroke-linecap="round"/></svg>',
  star:
    '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="#e3e3e3" stroke-width="1.4" stroke-linejoin="round"><path d="m10 2.8 2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5L2.8 8l5-.6z"/></svg>',
  puzzle:
    '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="#e3e3e3" stroke-width="1.4" stroke-linejoin="round"><path d="M4 7h3V5.5a1.6 1.6 0 1 1 3.2 0V7h3v3h-1.4a1.6 1.6 0 1 0 0 3.2H13V16H4v-3h1.5a1.6 1.6 0 1 0 0-3.2H4z"/></svg>',
  dots:
    '<svg width="18" height="18" viewBox="0 0 20 20" fill="#e3e3e3"><circle cx="10" cy="4.5" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="10" cy="15.5" r="1.5"/></svg>',
  min: '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M0 5.5h10" stroke="#e3e3e3"/></svg>',
  max: '<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="#e3e3e3"><rect x="2.5" y=".5" width="7" height="7"/><path d="M.5 2.5v7h7"/></svg>',
  x: '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M.5.5l9 9M9.5.5l-9 9" stroke="#e3e3e3"/></svg>',
};

export interface FrameStatic {
  /** Demo origin, e.g. http://localhost:3040: pages on it are the demo tab. */
  demoOrigin: string;
  /** Titles of the two background docs tabs (other CopilotKit docs pages). */
  bgTitles: [string, string];
  /** One letter in the profile circle, and its colour. */
  avatar: { letter: string; color: string };
}

/** Page JS that defines `window.__arFrame(on)` (build/repaint). `S` is fixed per take. */
export function frameBuilderJs(S: FrameStatic): string {
  const css = [
    ':host{all:initial}',
    '.f{position:fixed;left:0;top:0;width:100vw;height:88px;background:#202124;font-family:"AR Selawik","Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;color:#e3e3e3;user-select:none;-webkit-font-smoothing:antialiased;box-sizing:border-box;overflow:hidden}',
    '.strip{position:absolute;left:0;top:0;right:0;height:40px;display:flex;align-items:flex-end}',
    '.ts{width:28px;height:28px;margin:0 6px 6px 8px;border-radius:6px;display:flex;align-items:center;justify-content:center;background:#2e2f32;flex:none}',
    '.tabs{display:flex;align-items:flex-end;height:34px}',
    '.tab{position:relative;width:236px;height:34px;display:flex;align-items:center;gap:8px;padding:0 8px 0 12px;box-sizing:border-box;font-size:12px;color:#c4c7c5;border-radius:8px 8px 0 0;flex:none}',
    '.tab .t{flex:1;white-space:nowrap;overflow:hidden;text-overflow:clip;-webkit-mask-image:linear-gradient(90deg,#000 85%,transparent)}',
    '.tab .fv{width:16px;height:16px;display:flex;flex:none}',
    '.tab .cx{width:18px;height:18px;display:flex;align-items:center;justify-content:center;border-radius:50%;flex:none}',
    '.tab.on{background:#35363a;color:#e3e3e3}',
    '.tab.on::before,.tab.on::after{content:"";position:absolute;bottom:0;width:8px;height:8px;background:transparent}',
    '.tab.on::before{left:-8px;border-bottom-right-radius:8px;box-shadow:4px 4px 0 4px #35363a}',
    '.tab.on::after{right:-8px;border-bottom-left-radius:8px;box-shadow:-4px 4px 0 4px #35363a}',
    '.sep{width:1px;height:20px;background:#5f6368;margin-bottom:7px;flex:none}',
    '.sep.h{visibility:hidden}',
    '.nt{width:28px;height:28px;margin:0 0 3px 6px;display:flex;align-items:center;justify-content:center;border-radius:50%}',
    '.wc{position:absolute;right:0;top:0;height:40px;display:flex}',
    '.wc span{width:46px;height:40px;display:flex;align-items:center;justify-content:center}',
    '.bar{position:absolute;left:0;right:0;top:40px;height:47px;background:#35363a;display:flex;align-items:center;padding:0 8px;box-sizing:border-box;gap:4px;border-bottom:1px solid #1b1b1d}',
    '.ib{width:34px;height:34px;display:flex;align-items:center;justify-content:center;border-radius:50%;flex:none}',
    '.om{flex:1;height:34px;margin:0 8px 0 6px;border-radius:17px;background:#202124;display:flex;align-items:center;padding:0 6px 0 6px;gap:8px;font-size:14px;letter-spacing:.1px;min-width:0}',
    '.om .si{width:26px;height:26px;border-radius:50%;background:#35363a;display:flex;align-items:center;justify-content:center;flex:none}',
    '.om .u{flex:1;white-space:nowrap;overflow:hidden}',
    '.om .h{color:#e3e3e3}.om .p{color:#9aa0a6}',
    '.av{width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;color:#fff;margin:0 6px}',
  ].join('');
  const tab = (id: string, fav: string, title: string): string =>
    `<div class="tab" id="${id}"><span class="fv">${fav}</span><span class="t">${title}</span><span class="cx">${ICON.close}</span></div>`;
  const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const html =
    `<style>${css}</style><div class="f"><div class="strip"><span class="ts">${ICON.chevron}</span><div class="tabs">` +
    tab('tab-docs', ICON.docsFav, '') +
    '<span class="sep" id="s1"></span>' +
    tab('tab-bg1', ICON.bookFav, esc(S.bgTitles[0])) +
    '<span class="sep" id="s2"></span>' +
    tab('tab-demo', ICON.globe, '') +
    '<span class="sep" id="s3"></span>' +
    tab('tab-bg2', ICON.bookFav, esc(S.bgTitles[1])) +
    '<span class="sep" id="s4"></span>' +
    tab('tab-new', '', 'New Tab') +
    `</div><span class="nt">${ICON.plus}</span>` +
    `<div class="wc"><span>${ICON.min}</span><span>${ICON.max}</span><span>${ICON.x}</span></div></div>` +
    `<div class="bar"><span class="ib">${ICON.back}</span><span class="ib">${ICON.fwd}</span><span class="ib">${ICON.reload}</span>` +
    `<div class="om"><span class="si" id="si"></span><span class="u"><span class="h" id="uh"></span><span class="p" id="up"></span></span><span class="ib" style="width:28px;height:28px">${ICON.star}</span></div>` +
    `<span class="ib">${ICON.puzzle}</span><span class="av" style="background:${S.avatar.color}">${esc(S.avatar.letter)}</span><span class="ib">${ICON.dots}</span></div></div>`;

  return `
  window.__arFrame = function (on) {
    var root = document.documentElement;
    if (!root || window.top !== window) return null;
    var host = document.getElementById('${FRAME_HOST_ID}') || window.__arFrameHost;
    if (!on) { if (host) host.remove(); return null; }
    if (!host) {
      host = document.createElement('div');
      host.id = '${FRAME_HOST_ID}';
      host.style.cssText = 'position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:88px!important;z-index:2147483644!important;pointer-events:auto!important;display:block!important;';
      var sr = host.attachShadow({ mode: 'open' });
      sr.innerHTML = ${JSON.stringify(html)};
      var swallow = function (e) { if (e.stopPropagation) e.stopPropagation(); if (e.preventDefault) e.preventDefault(); };
      host.addEventListener('mousedown', swallow, true);
      host.addEventListener('mouseup', swallow, true);
      host.addEventListener('click', swallow, true);
      host.addEventListener('wheel', swallow, { capture: true, passive: false });
      window.__arFrameHost = host;
    }
    if (!host.isConnected) root.appendChild(host);
    window.__arFramePaint();
    return host;
  };
  window.__arFramePaint = function (force) {
    var host = window.__arFrameHost;
    if (!host || !host.shadowRoot) return;
    var sr = host.shadowRoot;
    var carry = window.__arFrameCarry || {};
    var demoOrigin = ${JSON.stringify(S.demoOrigin)};
    var demoHost = demoOrigin.replace(/^https?:\\/\\//, '');
    var isDemo = location.origin === demoOrigin;
    var active = window.__arFrameActive || (isDemo ? 'demo' : 'docs');
    var title = (document.title || '').trim();
    var key = location.href + '|' + title + '|' + active;
    if (!force && host.__arKey === key) return;
    host.__arKey = key;
    var docsT = isDemo ? (carry.docTitle || 'CopilotKit Docs') : (title || location.host);
    var demoT = isDemo ? (title || demoHost) : (carry.demoTitle || demoHost);
    var set = function (id, txt) { var t = sr.getElementById(id); if (t) { var s = t.querySelector('.t'); if (s) s.textContent = txt; } };
    set('tab-docs', docsT);
    set('tab-demo', demoT);
    var ids = ['tab-docs', 'tab-bg1', 'tab-demo', 'tab-bg2', 'tab-new'];
    var on = active === 'demo' ? 'tab-demo' : 'tab-docs';
    for (var i = 0; i < ids.length; i++) {
      var el = sr.getElementById(ids[i]);
      if (!el) continue;
      el.classList.toggle('on', ids[i] === on);
    }
    // Separators next to the active tab are hidden, as the strip draws them.
    var idx = ids.indexOf(on);
    for (var s = 1; s <= 4; s++) {
      var sp = sr.getElementById('s' + s);
      if (sp) sp.classList.toggle('h', s === idx || s === idx + 1);
    }
    var url = location.href.replace(/^https?:\\/\\//, '');
    var cut = url.indexOf('/');
    var hostPart = cut < 0 ? url : url.slice(0, cut);
    var pathPart = cut < 0 ? '' : url.slice(cut);
    if (pathPart === '/') pathPart = '';
    var uh = sr.getElementById('uh'); if (uh) uh.textContent = hostPart;
    var up = sr.getElementById('up'); if (up) up.textContent = pathPart;
    var si = sr.getElementById('si');
    if (si) si.innerHTML = location.protocol === 'https:' ? ${JSON.stringify(ICON.tune)} : ${JSON.stringify(ICON.info)};
  };
  `;
}

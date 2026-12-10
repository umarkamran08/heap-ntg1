import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type BrowserContext, type Page } from 'playwright';
import { FRAME_HEIGHT, isLookB } from '../look';
import { logAction } from '../timeline';
import { humanClick, humanGlide, sleep } from './cursor';
import { between } from './human';
import { FRAME_HOST_ID, FRAME_TAB_IDS, frameBuilderJs } from './browser-frame';

/**
 * Look B (core/look.ts), the desktop style of a take: a second context init script, added only for a
 * look-B take (the default overlay script in taskbar.ts is untouched). On every navigation it
 *  - restyles the taskbar (same element and tile ids, so clickTaskbarApp / TASKBAR_APPS still work)
 *    and the drawn cursor (a little smaller, lighter shadow; same hotspot);
 *  - on browser pages (doc, demo, dead link: anything not served at /__autorecord*), draws the
 *    window frame (overlays/browser-frame.ts) over the top 88 px and lays the page out in the band
 *    below it: `body { zoom; transform }` from an adopted stylesheet (not in the DOM, so React never
 *    sees it). The zoom (944/1080, like a browser zoomed to ~87%) keeps a `100vh` app whole between
 *    the frame and the taskbar; the transform puts it under the frame. Coordinates stay viewport
 *    true (getBoundingClientRect, elementFromPoint and the mouse agree), so no caller changes maths.
 *    The root scrollbar is hidden there (a viewport scrollbar paints over fixed elements, so it ran
 *    through the frame); the page still scrolls as before.
 *    Known cost: the app under test is shown at ~87% and its fixed elements are positioned inside
 *    <body>; a library that mixes zoomed and unzoomed coordinates could misplace a popover.
 * The IDE and terminal windows get neither the frame nor the zoom.
 */

const HERE = dirname(fileURLToPath(import.meta.url));

/** Page band under the frame and above the taskbar: 944 px of the 1080 viewport. */
const ZOOM = (1080 - FRAME_HEIGHT - 48) / 1080;

const CONDITIONS = ['Partly sunny', 'Mostly cloudy', 'Sunny', 'Cloudy', 'Light rain', 'Haze', 'Mostly sunny'];
const DOC_TITLES = ['Quickstart', 'Introduction', 'Frontend Tools', 'Shared State', 'Interrupts', 'Generative UI', 'Agentic Chat UI'];
const AVATAR = { letter: 'D', color: '#1a73e8' };

/** FNV-1a of a calendar date, for the per-day weather. */
function dayHash(day: string): number {
  let x = 2166136261;
  for (const ch of `weather|${day}`) {
    x ^= ch.charCodeAt(0);
    x = Math.imul(x, 16777619);
  }
  return x >>> 0;
}

function fontB64(file: string): string {
  try {
    return readFileSync(join(HERE, '..', 'assets', file)).toString('base64');
  } catch {
    return '';
  }
}

/* Taskbar icons, look B: simple shapes drawn for this recorder, no product artwork copied. */
const I = {
  start:
    '<svg width="22" height="22" viewBox="0 0 24 24"><g fill="#3aa0f2"><rect x="2.5" y="2.5" width="9" height="9" rx=".8"/><rect x="12.5" y="2.5" width="9" height="9" rx=".8"/><rect x="2.5" y="12.5" width="9" height="9" rx=".8"/><rect x="12.5" y="12.5" width="9" height="9" rx=".8"/></g></svg>',
  search:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e8e8e8" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/></svg>',
  folder:
    '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M2.5 6A1.5 1.5 0 0 1 4 4.5h5l2 2h9A1.5 1.5 0 0 1 21.5 8v1h-19z" fill="#d79a1d"/><path d="M2.5 9h19v9.5A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5z" fill="#f6c343"/><rect x="2.5" y="15" width="19" height="2" fill="#2f7fd6"/></svg>',
  browser:
    '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#e9473b"/><path d="M12 12 3.4 17A10 10 0 0 0 13 22z" fill="#2e9e4f"/><path d="M12 12h9.6A10 10 0 0 1 13 22z" fill="#f6b80e"/><circle cx="12" cy="12" r="4.6" fill="#fff"/><circle cx="12" cy="12" r="3.5" fill="#3b7ded"/></svg>',
  code:
    '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M17 2.5 21.5 4.6v14.8L17 21.5 7.6 13l-3.4 2.6-2-1V9.4l2-1L7.6 11z" fill="#1f88d8"/><path d="M17 7.3 11.4 12l5.6 4.7z" fill="#0b5ea3"/></svg>',
  term:
    '<svg width="24" height="24" viewBox="0 0 24 24"><rect x="2.5" y="4" width="19" height="16" rx="2.6" fill="#2b2b2b" stroke="#5a5a5a" stroke-width="1"/><path d="m6.5 9.5 3 2.5-3 2.5" stroke="#f0f0f0" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.5 15.5h5" stroke="#bdbdbd" stroke-width="1.7" stroke-linecap="round"/></svg>',
  pad:
    '<svg width="24" height="24" viewBox="0 0 24 24"><rect x="4.5" y="3.5" width="15" height="17.5" rx="2" fill="#3fa3e8"/><rect x="6" y="6.5" width="12" height="13" rx="1" fill="#f4fbff"/><path d="M8 10h8M8 12.8h8M8 15.6h5" stroke="#5aa9db" stroke-width="1.1" stroke-linecap="round"/></svg>',
  mail:
    '<svg width="24" height="24" viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="2" fill="#2a7bd6"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5" stroke="#cfe6ff" stroke-width="1.4" fill="none"/></svg>',
  chat:
    '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" fill="#2fb556"/><path d="M8 10h8M8 13.5h5.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>',
  media:
    '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#f08a24"/><path d="M10 8.2v7.6l6-3.8z" fill="#fff"/></svg>',
  gear:
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#c9c9c9" stroke-width="1.6"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/></svg>',
  up: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#e0e0e0" stroke-width="2.4" stroke-linecap="round"><path d="m6 15 6-6 6 6"/></svg>',
  mic: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f0f0f0" stroke-width="1.9" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
  wifi: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f0f0f0" stroke-width="2" stroke-linecap="round"><path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/></svg>',
  vol: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f0f0f0" stroke-width="2" stroke-linecap="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',
  bat: '<svg width="20" height="16" viewBox="0 0 28 20" fill="none" stroke="#f0f0f0" stroke-width="1.6"><rect x="2" y="4" width="21" height="12" rx="2.5"/><path d="M25.5 8.5v3" stroke-linecap="round"/><rect x="4.2" y="6.2" width="13" height="7.6" rx="1" fill="#f0f0f0" stroke="none"/></svg>',
  bell: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#e8e8e8" stroke-width="1.9" stroke-linecap="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
  sun: '<svg width="26" height="26" viewBox="0 0 26 26"><circle cx="10" cy="10" r="5" fill="#f7b731"/><path d="M8.5 21h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.5A3.3 3.3 0 0 0 8.5 21z" fill="#dfe6ee"/></svg>',
  rain: '<svg width="26" height="26" viewBox="0 0 26 26"><path d="M7.5 16h12a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.5A3.3 3.3 0 0 0 7.5 16z" fill="#c9d3de"/><path d="M10 19l-1 3M14 19l-1 3M18 19l-1 3" stroke="#5aa7f0" stroke-width="1.6" stroke-linecap="round"/></svg>',
  cloud: '<svg width="26" height="26" viewBox="0 0 26 26"><path d="M7 19h13a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.5 1.6A3.7 3.7 0 0 0 7 19z" fill="#d5dce4"/></svg>',
  clear: '<svg width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="5.5" fill="#f7b731"/><path d="M13 3.5v2.5M13 20v2.5M3.5 13H6M20 13h2.5M6.3 6.3l1.8 1.8M17.9 17.9l1.8 1.8M6.3 19.7l1.8-1.8M17.9 8.1l1.8-1.8" stroke="#f7c948" stroke-width="1.7" stroke-linecap="round"/></svg>',
};

/** The drawn cursor, look B: ~15% smaller around the same hotspot (4,2), lighter shadow. */
const CURSOR_SVG =
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" style="filter:drop-shadow(0 1px 0.6px rgba(0,0,0,0.16));"><g transform="translate(4 2) scale(.85) translate(-4 -2)"><path d="M4 2 L4 19.1 L8.4 15.1 L11.2 21.2 L14 19.9 L11.3 14.1 L17.2 14.1 Z" fill="#ffffff" stroke="#2b2b2b" stroke-width="1.05" stroke-linejoin="round"/></g></svg>';

interface TaskbarB {
  temp: number;
  condition: string;
}

function taskbarHtml(w: TaskbarB): string {
  const ind = (id: string, run = false): string =>
    id
      ? `<div id="${id}" style="position:absolute;bottom:2px;width:6px;height:3px;background:rgba(255,255,255,0.45);border-radius:2px;transition:width .2s ease,background .2s ease;"></div>`
      : run
        ? '<div style="position:absolute;bottom:2px;width:6px;height:3px;background:rgba(255,255,255,0.45);border-radius:2px;"></div>'
        : '';
  const tile = (id: string, icon: string, indId = '', run = false, badge = ''): string =>
    `<div ${id ? `id="${id}" ` : ''}style="width:40px;height:40px;display:flex;align-items:center;justify-content:center;position:relative;border-radius:4px;">${icon}${ind(indId, run)}` +
    (badge
      ? `<span style="position:absolute;top:3px;right:3px;min-width:14px;height:14px;border-radius:7px;background:#3d9ff0;color:#fff;font-size:9px;font-weight:600;display:flex;align-items:center;justify-content:center;padding:0 3px;box-sizing:border-box;line-height:1;">${badge}</span>`
      : '') +
    '</div>';
  const wIcon = /rain/i.test(w.condition) ? I.rain : /cloud|haze/i.test(w.condition) ? I.cloud : /^sunny/i.test(w.condition) ? I.clear : I.sun;
  return [
    `<div style="display:flex;align-items:center;gap:8px;padding:0 10px;height:40px;">${wIcon}<div style="display:flex;flex-direction:column;line-height:1.2;"><span style="font-size:12px;color:#f3f3f3;">${w.temp}°C</span><span style="font-size:12px;color:#b9b9b9;">${w.condition}</span></div></div>`,
    '<div id="win11-taskbar-center-icons" style="display:flex;align-items:center;gap:2px;position:absolute;left:50%;transform:translateX(-50%);">',
    tile('win11-taskbar-start', I.start),
    `<div style="width:200px;height:32px;margin:0 6px;border-radius:16px;background:#2b2b2b;border:1px solid #3a3a3a;box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:0 14px;color:#cfcfcf;font-size:14px;">${I.search}<span>Search</span></div>`,
    tile('win11-taskbar-explorer', I.folder, '', true),
    tile('win11-taskbar-chrome', I.browser, 'win11-chrome-indicator'),
    tile('win11-taskbar-vscode', I.code, 'win11-vscode-indicator'),
    tile('win11-taskbar-terminal', I.term, 'win11-terminal-indicator'),
    tile('', I.mail),
    tile('', I.chat, '', true, '3'),
    tile('win11-taskbar-notepad', I.pad, 'win11-notepad-indicator'),
    tile('', I.media),
    tile('', I.gear),
    '</div>',
    '<div style="display:flex;align-items:center;gap:2px;font-size:12px;color:#f3f3f3;height:40px;">',
    `<div style="width:26px;height:40px;display:flex;align-items:center;justify-content:center;">${I.up}</div>`,
    `<div style="display:flex;align-items:center;gap:13px;padding:0 9px;height:40px;">${I.mic}${I.wifi}${I.vol}${I.bat}</div>`,
    '<div style="display:flex;flex-direction:column;align-items:flex-end;line-height:1.25;padding:0 6px 0 4px;">',
    '<span id="ar-b-time" style="font-size:12px;color:#f3f3f3;"></span><span id="ar-b-date" style="font-size:12px;color:#f3f3f3;"></span></div>',
    `<div style="width:32px;height:40px;display:flex;align-items:center;justify-content:center;">${I.bell}</div>`,
    '</div>',
  ].join('');
}

/** The look-B init script for one take. */
export function lookBInitScript(opts: { demoOrigin: string }): string {
  // One desk for every clip of a day (owner, 2026-12-10): the weather follows the local (UTC+5) date,
  // the profile circle is a constant.
  const day = new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);
  const h = dayHash(day);
  const w: TaskbarB = { condition: CONDITIONS[h % CONDITIONS.length], temp: 9 + ((h >>> 8) % 16) };
  const t = dayHash(`${day}|tabs`); // the same open tabs all day too
  const i1 = t % DOC_TITLES.length;
  const i2 = (i1 + 1 + ((t >>> 8) % (DOC_TITLES.length - 1))) % DOC_TITLES.length;
  const frame = frameBuilderJs({
    demoOrigin: opts.demoOrigin,
    bgTitles: [DOC_TITLES[i1], DOC_TITLES[i2]],
    avatar: AVATAR,
  });
  const r400 = fontB64('Selawik-Regular.woff2');
  const r600 = fontB64('Selawik-Semibold.woff2');
  const barCss =
    'position:fixed!important;bottom:0!important;left:0!important;width:100vw!important;height:48px!important;background:#1c1c1c!important;border-top:1px solid #2a2a2a!important;box-shadow:none!important;z-index:2147483645!important;display:flex!important;align-items:center!important;justify-content:space-between!important;padding:0 4px 0 6px!important;box-sizing:border-box!important;font-family:"AR Selawik","Segoe UI Variable Small","Segoe UI",system-ui,sans-serif!important;user-select:none!important;pointer-events:auto!important;';
  return `(function () {
    try {
      if (window.top !== window) return;
      if (!window.__arLookBFonts && window.FontFace && document.fonts) {
        window.__arLookBFonts = true;
        try {
          ${r400 ? `document.fonts.add(new FontFace('AR Selawik', 'url(data:font/woff2;base64,${r400})', { weight: '400' }));` : ''}
          ${r600 ? `document.fonts.add(new FontFace('AR Selawik', 'url(data:font/woff2;base64,${r600})', { weight: '600' }));` : ''}
        } catch (e) {}
      }
      ${frame}
      var path = location.pathname || '';
      var browserPage = /^https?:$/.test(location.protocol) && path.indexOf('/__autorecord') !== 0;
      window.__arTopInset = browserPage ? ${FRAME_HEIGHT} : 0;
      var app = path.indexOf('/__autorecord_ide__') === 0 ? 'vscode' : path.indexOf('/__autorecord_terminal__') === 0 ? 'terminal' : 'chrome';
      if (browserPage && document.adoptedStyleSheets !== undefined && window.CSSStyleSheet) {
        try {
          var sh = new CSSStyleSheet();
          sh.replaceSync('body{zoom:${ZOOM.toFixed(5)}!important;transform:translateY(${(FRAME_HEIGHT / ZOOM).toFixed(3)}px)!important;transform-origin:0 0!important}html{scrollbar-width:none!important}');
          document.adoptedStyleSheets = document.adoptedStyleSheets.concat([sh]);
        } catch (e) {}
      }
      var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
      var tick = function () {
        // Local desk time: a fixed +5 h from UTC, applied here only (the page's own Date is untouched).
        var d = new Date(Date.now() + 5 * 3600 * 1000);
        var hh = d.getUTCHours();
        var te = document.getElementById('ar-b-time');
        var de = document.getElementById('ar-b-date');
        if (te) te.textContent = ((hh % 12) || 12) + ':' + pad2(d.getUTCMinutes()) + ' ' + (hh < 12 ? 'am' : 'pm');
        if (de) de.textContent = pad2(d.getUTCDate()) + '/' + pad2(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear();
      };
      var skin = function () {
        var bar = document.getElementById('win11-taskbar-overlay') || window.__autorecordBar;
        if (bar && bar.getAttribute('data-ar-look') !== 'b') {
          bar.setAttribute('data-ar-look', 'b');
          bar.style.cssText = ${JSON.stringify(barCss)};
          bar.innerHTML = ${JSON.stringify(taskbarHtml(w))};
          if (window.__arPaintActive) window.__arPaintActive(app);
          tick();
        }
        var c = document.getElementById('playwright-virtual-mouse') || window.__autorecordCursor;
        if (c && c.getAttribute('data-ar-look') !== 'b') {
          c.setAttribute('data-ar-look', 'b');
          c.innerHTML = ${JSON.stringify(CURSOR_SVG)};
        }
        if (browserPage) window.__arFrame(true);
      };
      window.__arLookBSkin = skin;
      document.addEventListener('DOMContentLoaded', skin);
      setInterval(function () { skin(); tick(); if (browserPage && window.__arFramePaint) window.__arFramePaint(); }, 500);
      // Re-skin / re-attach as soon as anything (the default overlay script, a React render) changes
      // <html>'s children. <html> may not exist yet when this runs: watch the document until it does.
      var watched = null;
      var watch = function () {
        var root = document.documentElement;
        if (!root || root === watched || !window.MutationObserver) return;
        watched = root;
        new MutationObserver(function () { skin(); }).observe(root, { childList: true });
      };
      if (window.MutationObserver) new MutationObserver(function () { watch(); skin(); }).observe(document, { childList: true });
      watch();
      try { skin(); } catch (e) {}
    } catch (e) {}
  })();`;
}

const installed = new WeakSet<BrowserContext>();
let navSeq = 0;
const carry: { docTitle?: string; demoTitle?: string } = {};
let demoOrigin = '';

/** Engine (openStage): the look-B init script on a recording context, once. Resets the carried tab titles. */
export async function installLookB(context: BrowserContext, opts: { demoOrigin: string }): Promise<void> {
  if (!isLookB() || installed.has(context)) return;
  installed.add(context);
  carry.docTitle = undefined;
  carry.demoTitle = undefined;
  try {
    demoOrigin = new URL(opts.demoOrigin).origin;
  } catch {
    demoOrigin = opts.demoOrigin;
  }
  await context.addInitScript({ content: lookBInitScript({ demoOrigin }) });
}

/**
 * Before a navigation (called from taskbar.ts carryCursorToNextPage): remembers the title of the page
 * being left (docs tab or demo tab) and hands both to the next document, so the background tab keeps
 * its title. No-op outside look B.
 */
export async function carryLookBState(page: Page): Promise<void> {
  if (!isLookB()) return;
  const cur = (await page
    .evaluate(() => ({ origin: location.origin, path: location.pathname, title: document.title }))
    .catch(() => null)) as { origin: string; path: string; title: string } | null;
  if (cur && /^https?:/.test(cur.origin) && !cur.path.startsWith('/__autorecord') && cur.title.trim()) {
    if (cur.origin === demoOrigin) carry.demoTitle = cur.title.trim();
    else carry.docTitle = cur.title.trim();
  }
  const seq = ++navSeq;
  await page
    .addInitScript({
      content: `(function(){var c=window.__arFrameCarry;if(c&&c.seq>${seq})return;window.__arFrameCarry=${JSON.stringify({ ...carry, seq })};})();`,
    })
    .catch(() => {});
}

/** Whether the page on screen shows the look-B frame (a browser page). */
export async function frameShown(page: Page): Promise<boolean> {
  if (!isLookB()) return false;
  return page.evaluate((id) => !!document.getElementById(id)?.shadowRoot, FRAME_HOST_ID).catch(() => false);
}

/**
 * Look B: the hand clicks a tab in the frame's strip (`demo` = "localhost:<port>", `docs` = the docs
 * tab), the tab lights up, then `navigate` loads it in the same page. Without a frame on screen (IDE,
 * terminal) it just navigates. Returns whether the tab was clicked.
 */
export async function clickFrameTab(page: Page, which: 'docs' | 'demo', navigate?: () => Promise<unknown>): Promise<boolean> {
  const box = isLookB()
    ? ((await page
        .evaluate(
          ([hostId, tabId]) => {
            const el = document.getElementById(hostId)?.shadowRoot?.getElementById(tabId);
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { x: r.left, y: r.top, w: r.width, h: r.height };
          },
          [FRAME_HOST_ID, FRAME_TAB_IDS[which]] as const,
        )
        .catch(() => null)) as { x: number; y: number; w: number; h: number } | null)
    : null;
  if (box) {
    await humanGlide(page, box.x + box.w * (0.3 + between(0, 0.3)), box.y + box.h / 2 + between(-4, 4));
    await humanClick(page, { hoverMs: [60, 140], log: false });
    await page
      .evaluate((w) => {
        (window as any).__arFrameActive = w;
        (window as any).__arFramePaint?.(true);
      }, which)
      .catch(() => {});
    logAction('click', `frame-tab:${which}`);
    await sleep(between(60, 140));
  }
  if (navigate) await navigate();
  return !!box;
}

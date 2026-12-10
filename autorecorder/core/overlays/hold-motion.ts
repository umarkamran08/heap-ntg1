import { type Page } from 'playwright';
import { isLookB } from '../look';
import { getGlobalCursorPos, humanGlide, sleep } from './cursor';
import { idleRand } from './human';

/**
 * Look B (core/look.ts): what the hand does while a selection is held for its voice line (doc
 * `evidence`, IDE `added` / `versions`). Instead of the default tiny +-15 px nudges: now and then a
 * slow sweep ~10 px under the selected text, or a small 30-60 px loop near it, as a person points at
 * what they are talking about. Draws only from the idle stream (human.ts idleRand), so the seeded
 * pacing of the take's real actions does not depend on how long a hold lasts; every gesture is
 * planned to end before `until`. Never moves the selection (no button is pressed).
 */

type Rect = { left: number; right: number; top: number; bottom: number };

/** The held selection on screen: the doc's text selection, else the IDE's highlighted lines. */
async function selectionRect(page: Page): Promise<Rect | null> {
  return page
    .evaluate(() => {
      const sel = window.getSelection();
      if (sel && sel.rangeCount && sel.toString().trim()) {
        const r = sel.getRangeAt(0).getBoundingClientRect();
        if (r.width > 4 && r.height > 4) return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      }
      const views = Array.from(document.querySelectorAll('.editor-body-view')) as HTMLElement[];
      const view = views.find((v) => v.style.display !== 'none');
      if (!view) return null;
      const spans = Array.from(view.querySelectorAll('.line-content.highlighted > span')) as HTMLElement[];
      let box: { left: number; right: number; top: number; bottom: number } | null = null;
      const vp = view.querySelector('.code-viewport')?.getBoundingClientRect();
      for (const s of spans) {
        const r = s.getBoundingClientRect();
        if (r.width < 2 || (vp && (r.bottom < vp.top || r.top > vp.bottom))) continue;
        box = box
          ? { left: Math.min(box.left, r.left), right: Math.max(box.right, r.right), top: Math.min(box.top, r.top), bottom: Math.max(box.bottom, r.bottom) }
          : { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      }
      return box;
    })
    .catch(() => null);
}

const clampX = (x: number): number => Math.min(1880, Math.max(30, x));
const clampY = (y: number): number => Math.min(1010, Math.max(100, y));

/** One slow sweep under the selection, left to right or back (~1-1.8 s). */
async function sweep(page: Page, r: Rect, budgetMs: number, deadline: number): Promise<void> {
  const y = clampY(r.bottom + 8 + idleRand() * 5);
  const w = Math.max(40, r.right - r.left);
  const a = r.left + w * (0.02 + idleRand() * 0.15);
  const b = r.right - w * (idleRand() * 0.15);
  const [x0, x1] = idleRand() < 0.7 ? [a, b] : [b, a];
  const slow = Math.min(4, Math.max(1.6, budgetMs / 700));
  await humanGlide(page, clampX(x0), y, undefined, { idle: true, deadline });
  if (Date.now() >= deadline) return;
  await sleep(Math.min(120 + idleRand() * 200, Math.max(0, deadline - Date.now())));
  await humanGlide(page, clampX(x1), y + (idleRand() - 0.5) * 4, undefined, { idle: true, slow, deadline });
}

/** A small loop (30-60 px across) near the end of the selection. */
async function loop(page: Page, r: Rect, deadline: number): Promise<void> {
  const rad = 15 + idleRand() * 15;
  const cx = clampX(r.right - Math.min(80, (r.right - r.left) / 3) + (idleRand() - 0.5) * 30);
  const cy = clampY(r.bottom + rad + 4);
  const dir = idleRand() < 0.5 ? 1 : -1;
  const a0 = idleRand() * Math.PI * 2;
  for (let k = 0; k <= 6; k++) {
    if (Date.now() >= deadline) return;
    const a = a0 + dir * (k / 6) * Math.PI * 2;
    await humanGlide(page, clampX(cx + Math.cos(a) * rad), clampY(cy + Math.sin(a) * rad * 0.8), undefined, { idle: true, slow: 1.3, deadline });
  }
}

/**
 * Hold until `until` (Date.now() ms), with look-B hand gestures near the selection. Outside look B it
 * only sleeps (callers keep their own default path). Never throws.
 */
export async function holdWithMotion(page: Page, until: number): Promise<void> {
  try {
    while (Date.now() < until) {
      const left = until - Date.now();
      const rest = Math.min(left, 350 + idleRand() * 650);
      await sleep(rest);
      const budget = until - Date.now();
      if (!isLookB() || budget < 1500) continue;
      const r = await selectionRect(page);
      if (!r) continue;
      // Every gesture stops ~250 ms before the hold ends, whatever the machine's painting speed.
      const deadline = until - 250;
      if (idleRand() < 0.62) await sweep(page, r, Math.min(budget - 400, 1800), deadline);
      else if (budget > 2200) await loop(page, r, deadline);
    }
  } catch {
    /* a gesture failing never breaks the hold */
  }
}

/**
 * Look-B idle hand during an agent wait (called from cursor.ts idleDrift when look B): a move of
 * 40-80 px every 0.8-2 s, now and then a glance at the newest message. Idle stream only.
 */
let nextAt = 0;
export function resetLookBIdle(): void {
  nextAt = 0;
}
export async function lookBIdleDrift(page: Page, driftY = 0): Promise<void> {
  const now = Date.now();
  if (now < nextAt) return;
  nextAt = now + 800 + idleRand() * 1200;
  const { x, y } = getGlobalCursorPos();
  if (idleRand() < 0.18) {
    const m = (await page
      .evaluate(() => {
        const els = Array.from(document.querySelectorAll('.copilotKitAssistantMessage, [data-message-role="assistant"]')) as HTMLElement[];
        const el = els[els.length - 1];
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return r.width > 10 && r.height > 6 ? { x: r.left + Math.min(r.width * 0.4, 160), y: r.top + Math.min(r.height / 2, 40) } : null;
      })
      .catch(() => null)) as { x: number; y: number } | null;
    if (m) {
      await humanGlide(page, clampX(m.x + (idleRand() - 0.5) * 40), clampY(m.y + (idleRand() - 0.5) * 20), undefined, { idle: true });
      return;
    }
  }
  const ang = idleRand() * Math.PI * 2;
  const d = 40 + idleRand() * 40;
  await humanGlide(page, clampX(x + Math.cos(ang) * d), clampY(y + Math.sin(ang) * d * 0.7 + driftY), undefined, { idle: true });
}

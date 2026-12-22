import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium, type Browser, type Page } from 'playwright';
import { expectUiFor } from '../core/ui-log';

// Markup written out from @copilotkit/react-core 1.93.1: CopilotChatReasoningMessage.Header and
// CopilotChatSuggestionPill (Tailwind class lists shortened, attributes as they are).
const card = (label: string, open: boolean): string =>
  `<div class="cpk:my-1" data-message-id="m1"><button type="button" class="cpk:inline-flex cpk:items-center cpk:text-sm cpk:text-muted-foreground cpk:select-none cpk:cursor-pointer" aria-expanded="${open}"><span class="cpk:font-medium">${label}</span><svg class="cpk:size-3.5"></svg></button></div>`;
const PILL =
  '<button data-copilotkit="true" data-testid="copilot-suggestion" data-slot="suggestion-pill" class="group cpk:inline-flex cpk:rounded-full" type="button"><span class="cpk:whitespace-nowrap cpk:font-medium">Show reasoning</span></button>';
const WORK =
  '<button type="button" data-copilotkit="true" data-testid="copilot-work-summary" data-state="done" aria-expanded="false"><span>Worked for 9s</span></button>';
const REPLY = '<div data-testid="copilot-assistant-message"><p>17 × 23 = 391.</p></div>';

let browser: Browser | undefined;
let page: Page;
before(async () => {
  browser = await chromium.launch().catch(() => undefined);
  if (browser) page = await browser.newPage();
});
after(async () => browser?.close());

async function hits(html: string): Promise<number> {
  await page.setContent(html);
  const [item] = expectUiFor('reasoning');
  return page.locator(item.selector as string).filter({ hasText: item.text }).count();
}

test("CopilotKit's own reasoning card is found, while thinking and once done", async (t) => {
  if (!browser) return t.skip('no Chromium installed');
  assert.equal(await hits(card('Thinking…', true) + PILL), 1);
  assert.equal(await hits(card('Thought for a few seconds', false) + REPLY + PILL), 1);
  assert.equal(await hits(card('Thought for 12 seconds', false) + REPLY), 1);
  assert.equal(await hits(card('Reasoning', false)), 1);
});

test('the "Show reasoning" pill and other expandable buttons are not a reasoning card', async (t) => {
  if (!browser) return t.skip('no Chromium installed');
  assert.equal(await hits(REPLY + PILL), 0);
  assert.equal(await hits(REPLY + WORK + PILL), 0);
});

test("the Reasoning page's own block is found by its test id", async (t) => {
  if (!browser) return t.skip('no Chromium installed');
  assert.ok((await hits('<div data-testid="reasoning-block"><span>Reasoning</span><span>Agent reasoning</span></div>' + PILL)) >= 1);
});

test('the selector is plain CSS: hold-motion passes it to document.querySelector', async (t) => {
  if (!browser) return t.skip('no Chromium installed');
  await page.setContent(card('Thinking…', true));
  const [item] = expectUiFor('reasoning');
  assert.equal(await page.evaluate((s) => document.querySelector(s)?.tagName, item.selector as string), 'BUTTON');
});

import { type Page } from 'playwright';
import { type PageActionHandler, type PageRecordConfig, type ActionContext } from '../core/types';
import { sendPrompt, waitForAgentResponseCompletion, AgentSilentError } from '../core/actions';
import { humanClick, humanGlide, sleep, smoothWheelBurst } from '../core/overlays/cursor';
import { attachFile, renderFixture } from '../core/attach-file';
import { carryCursorToNextPage, ensureOverlays } from '../core/overlays/taskbar';
import { glideClick, glideTo } from '../core/glide-click';
import { runStandardAction } from '../core/actions';
import { checkpoint, mark, probeText, timelineMarks } from '../core/timeline';
import { highlightDocEvidenceV2, registerDocEvidence } from '../core/doc-evidence';
import { loadFindings } from '../core/findings';
import { closeNotepad, openNotepad, typeInNotepad } from '../core/overlays/notepad';
import { humanizeNote } from '../core/overlays/note-style';
import { voiceGate, voiceTail } from '../core/voice';
import { beforeNotepad } from '../core/finding-flow';
import { waitForUiOrRunEnd } from '../core/run-watch';

/**
 * Finding clips: back to the doc, drag-select each cited text like a person, then the finding
 * typed into Notepad in casual words (REPOS.md Rule 6). No boxes or labels drawn on the page.
 * Notes, doc evidence and level-2 pages live on each page's `finding` in assignment.json.
 */
export const { FINDING_NOTES, FINDING_EVIDENCE, KNOWN_ISSUE } = loadFindings();

// Doc step highlight (core/doc-evidence): runs before the IDE, not after the demo.
registerDocEvidence(FINDING_EVIDENCE, { skip: KNOWN_ISSUE });

const TYPING = { charDelayMs: 34, jitter: 0.65, thinkChance: 0.05 };

/** Paste the page's finding into Notepad and hold it until the Notepad voice-over ends. */
async function writeFindingNote(page: Page, note: string, fileName: string): Promise<void> {
  await beforeNotepad(page); // v2 finding flow only (AUTORECORDER §2c): a server's error terminal before the note
  await voiceGate('notepad');
  mark('notepad');
  await openNotepad(page, fileName);
  await typeInNotepad(page, humanizeNote(note), TYPING);
  await closeNotepad(page, 4000);
  mark('notepad-closed');
}

/** Type a page's finding into Notepad at the end of its take, after showing it on the doc. */
export async function writeFinding(page: Page, id: string, config?: PageRecordConfig): Promise<void> {
  if (!FINDING_NOTES[id] || !config) return;
  if (KNOWN_ISSUE.has(id)) return;
  await writeFindingNote(page, FINDING_NOTES[id], `finding-${config.id}.txt`);
}

/** The standard prompt-and-reply take, then the finding in Notepad. */
export const runStandardWithFinding: PageActionHandler = async (page, config, root, ctx) => {
  try {
    await runStandardAction(page, config, root, ctx);
  } finally {
    // A failed take still gets its explanation.
    await writeFinding(page, config.id, config);
  }
};

/**
 * Page actions for Google Antigravity + React. Each one drives the feature its doc page
 * teaches and checks the effect the page promises. A missing effect calls ctx.fail, so a
 * broken page records as a failing clip instead of a quiet pass.
 */

async function settle(page: Page, msgCount: number, ctx: ActionContext): Promise<void> {
  try {
    await waitForAgentResponseCompletion(page, 2500, msgCount);
  } catch (e) {
    ctx.warn(`Reply did not complete cleanly: ${String(e).slice(0, 160)}`);
  }
}

/** Frontend Tools: the agent calls change_background and the page background changes. */
export const runFrontendToolsAction: PageActionHandler = async (page, config, _root, ctx) => {
  const bg = page.locator('[data-testid="frontend-tools-background"]');
  const before = await bg.getAttribute('data-background-value').catch(() => null);
  const msgCount = await sendPrompt(page, config.prompt, { timeoutMs: 15000 });
  const changed = await page
    .waitForFunction(
      (prev) => document.querySelector('[data-testid="frontend-tools-background"]')?.getAttribute('data-background-value') !== prev,
      before,
      { timeout: 60000 },
    )
    .then(() => true)
    .catch(() => false);
  if (!changed) ctx.fail('change_background never ran: the background did not change.');
  await settle(page, msgCount, ctx);
  await sleep(2500);
};

/** Multimodal attachments: attach a chart with the chat's own + button, ask about it; the reply has to read it. */
export const runAttachmentsAction: PageActionHandler = async (page, config, root, ctx) => {
  const shown = await attachFile(page, {
    file: await renderFixture(page, root),
    rootPath: root,
    folder: ['Pictures'],
    addButton: page.locator('[data-testid="copilot-add-menu-button"]').first(),
    menuItem: page.getByRole('menuitem', { name: /add attachments/i }).first(),
    preview: page.locator('[data-testid="copilot-attachment-queue"] img').first(),
  });
  void checkpoint('attach', 'attachment preview above the input', async () => (shown ? 'preview shown' : null));
  if (!shown) ctx.fail('The attached chart never showed above the input.');
  await sleep(2500);
  const msgCount = await sendPrompt(page, config.prompt, { timeoutMs: 15000 });
  await settle(page, msgCount, ctx);
  const reply = (await page.locator('[data-testid="copilot-assistant-message"]').last().textContent().catch(() => null)) ?? '';
  if (!/q4|fourth/i.test(reply) || !/300/.test(reply)) ctx.fail(`The agent did not read the attached chart: "${reply.slice(0, 160)}"`);
  await sleep(3000);
};

/** Topic the last picker card showed (read before the slot is clicked; the card then collapses). */
let lastTopic: string | null = null;

/** HITL and useInterrupt: a picker appears in the chat, the user picks a slot, the run resumes. */
function pickSlotAction(slotLabel: string): PageActionHandler {
  return async (page: Page, config: PageRecordConfig, _root, ctx) => {
    const msgCount = await sendPrompt(page, config.prompt, { timeoutMs: 15000 });
    const slot = page.getByRole('button', { name: slotLabel }).first();
    const appeared = await slot.waitFor({ state: 'visible', timeout: 90000 }).then(() => true).catch(() => false);
    if (!appeared) {
      ctx.fail(`The time picker never appeared (no "${slotLabel}" button).`);
      return;
    }
    // Show the card's header first: on the useInterrupt page it reads "a call" (payload lost, FINDINGS.md #20).
    await glideTo(page, page.getByText('Book a call', { exact: false }).first(), 2500);
    lastTopic = (await page.locator('[data-testid="time-picker-card"] h3').first().textContent().catch(() => null))?.trim() ?? null;
    await glideClick(page, slot);
    await sleep(1500);
    await settle(page, msgCount, ctx);
    await sleep(3000);
  };
}

/** Headless interrupts: the hook should surface the pending interrupt. It never does on Antigravity. */
export const runHeadlessInterruptAction: PageActionHandler = async (page, config, _root, ctx) => {
  await sendPrompt(page, config.prompt, { timeoutMs: 15000 });
  const surfaced = await page
    .getByRole('button', { name: 'Tomorrow 2:00 PM' })
    .waitFor({ state: 'visible', timeout: 20000 })
    .then(() => true)
    .catch(() => false);
  if (!surfaced) mark('error');
  await glideTo(page, page.locator('[data-testid="app-surface"]'), 3000);
  await writeFinding(page, config.id, config);
  if (!surfaced) ctx.fail('Headless hook never received the interrupt: "no pending interrupt" (FINDINGS.md #31).');
};

/** Shared State: the UI writes a name into state, the agent reads it and writes a note back. */
export const runSharedStateAction: PageActionHandler = async (page, config, _root, ctx) => {
  const name = page.locator('[data-testid="pref-name"]');
  await glideClick(page, name);
  await name.pressSequentially('Zara', { delay: 120 });
  await name.blur();
  await sleep(1200);
  const msgCount = await sendPrompt(page, config.prompt, { timeoutMs: 15000 });
  const noted = await page
    .locator('[data-testid="notes-list"] li')
    .first()
    .waitFor({ state: 'visible', timeout: 90000 })
    .then(() => true)
    .catch(() => false);
  if (!noted) ctx.fail('set_notes never updated the notes panel.');
  await settle(page, msgCount, ctx);
  await glideTo(page, page.locator('[data-testid="notes-list"]'), 2500);
};

/** Inspector: run one turn, open the launcher, walk the panes the doc names. */
export const runInspectorAction: PageActionHandler = async (page, config, _root, ctx) => {
  const msgCount = await sendPrompt(page, config.prompt, { timeoutMs: 15000 });
  await settle(page, msgCount, ctx);
  const inspector = page.locator('cpk-web-inspector');
  if ((await inspector.count()) === 0) {
    ctx.fail('No <cpk-web-inspector> on the page.');
    return;
  }
  await glideClick(page, inspector.locator('button').first());
  await sleep(2500);
  for (const pane of ['Agent', 'AG-UI Events', 'Frontend Tools', 'Rich Threads']) {
    const link = inspector.getByText(pane, { exact: true }).first();
    if (await link.isVisible().catch(() => false)) {
      await glideClick(page, link);
      await sleep(3500);
    } else if (pane !== 'Frontend Tools') {
      ctx.warn(`Inspector pane "${pane}" not found.`);
    }
  }
};

export const runHitlAction = pickSlotAction('Tomorrow 2:00 PM');
const pickSlot = pickSlotAction('Tomorrow 2:00 PM');
/**
 * useInterrupt (level 2, ❌): runs only on harness wiring (the page's backend is LangGraph, #19, and
 * `gen-ui-interrupt` is never registered, #22). Even then the card reads "a call": the doc's
 * frontend reads `event.value`, empty for an Antigravity interrupt (#20).
 */
export const runUseInterruptAction: PageActionHandler = async (page, config, root, ctx) => {
  lastTopic = null;
  await pickSlot(page, config, root, ctx);
  if (lastTopic === 'a call') {
    mark('error', 'card header reads "a call": interrupt payload lost (event.value)');
    ctx.fail('The card shows "a call" instead of the topic: event.value is empty for Antigravity (FINDINGS.md #20). Backend on the page is LangGraph (#19).');
  }
  await writeFinding(page, config.id, config);
};

/** State Rendering: set_steps streams the plan into agent state; the steps panel re-renders mid-run. */
export const runStateRenderingAction: PageActionHandler = async (page, config, _root, ctx) => {
  await sendPrompt(page, config.prompt, { timeoutMs: 15000 });
  const firstStep = page.locator('[data-testid="step-item"]').first();
  const appeared = await firstStep.waitFor({ state: 'visible', timeout: 120000 }).then(() => true).catch(() => false);
  if (!appeared) {
    mark('error');
    ctx.fail('set_steps never rendered: the steps panel stayed empty.');
    return;
  }
  mark('action', 'steps rendered from agent state');
  await glideTo(page, page.locator('[data-testid="steps-panel"]'), 2000);
  // The agent mostly talks through set_steps tool calls, not chat text, so the chat-reply wait
  // gives up early. Follow the run itself: the LIVE badge (OnRunStatusChanged) goes away at the end.
  const finished = await page
    .locator('[data-testid="live-badge"]')
    .waitFor({ state: 'detached', timeout: 240000 })
    .then(() => true)
    .catch(() => false);
  if (!finished) ctx.warn('Run still LIVE after 4 minutes.');
  await sleep(2000);
  const statuses = await page.locator('[data-testid="step-item"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-status')));
  if (!statuses.length || statuses.some((s) => s !== 'completed')) {
    ctx.warn(`Run ended with steps not all completed: ${statuses.join(', ')}`);
  }
  await glideTo(page, page.locator('[data-testid="steps-progress"]'), 2500);
};

/** Sub-Agents: the supervisor delegates; each sub-agent call lands in the delegation log mid-run. */
export const runSubagentsAction: PageActionHandler = async (page, config, root, ctx) => {
  try {
    await runSubagentsTake(page, config, root, ctx);
  } finally {
    // Re-audit 2026-11-20: ✅ (httpx install gap is a minor note, FINDINGS.md #49); no notes entry, so no Notepad.
    await writeFinding(page, config.id, config);
  }
};

const runSubagentsTake: PageActionHandler = async (page, config, _root, ctx) => {
  const sentAt = Date.now() - 5000; // the run POST may start while sendPrompt is still returning
  const msgCount = await sendPrompt(page, config.prompt, { timeoutMs: 15000 });
  const entries = page.locator('[data-testid="delegation-entry"]');
  // Stop waiting as soon as the run errors (e.g. "fetch failed" when the sub-agents server is
  // down, FINDINGS.md #49): minutes of a frozen chat explain nothing.
  const runError = page.locator('[data-testid="copilot-error-banner"]').or(page.getByText(/fetch failed|Agent error/i)).first();
  const outcome = await Promise.race([
    // Gives up once the run ended and the screen stayed still (core/run-watch.ts); 180 s cap.
    waitForUiOrRunEnd(page, entries.first(), { timeoutMs: 180000, sinceT: sentAt })
      .then((r) => (r.ui ? ('delegated' as const) : ('timeout' as const))),
    runError.waitFor({ state: 'visible', timeout: 180000 }).then(() => 'error' as const),
  ]).catch(() => 'timeout' as const);
  if (outcome !== 'delegated') {
    mark('error');
    if (outcome === 'error') await glideTo(page, runError, 2500).catch(() => {});
    await sleep(3000);
    ctx.fail(
      outcome === 'error'
        ? 'The run failed before any delegation (error shown in the chat).'
        : 'No delegation ever reached the log (agent.state.delegations stayed empty).',
    );
    return;
  }
  mark('action', 'first delegation in the log');
  await glideTo(page, entries.first(), 2000);
  // The supervisor goes quiet between sub-agents for longer than the settle grace, so the
  // 2026-11-24 take stopped after writing. Wait (bounded) for the third sub-agent first.
  await page
    .locator('[data-testid="subagent-indicators"] [data-fired="true"]')
    .nth(2)
    .waitFor({ state: 'attached', timeout: 240000 })
    .catch(() => {});
  await settle(page, msgCount, ctx);
  const fired = await page
    .locator('[data-testid="subagent-indicators"] [data-fired="true"]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-role')));
  if (fired.length < 3) ctx.warn(`Supervisor called only: ${fired.join(', ') || 'none'} (doc: research, write, critique).`);
  await glideTo(page, page.locator('[data-testid="delegation-count"]'), 1500);
  // Scroll the log (the wheel scrolls what is under the cursor) so every delegation is seen.
  await glideTo(page, entries.first(), 500);
  for (let i = 0; i < 4; i++) {
    await page.mouse.wheel(0, 250);
    await sleep(700);
  }
  await sleep(1500);
};

const SIDEBAR = '[data-testid="copilot-sidebar"]';

/** The sidebar stays mounted; `aria-hidden` says whether it is open. */
function sidebarBecomes(page: Page, open: boolean): Promise<boolean> {
  return page
    .waitForFunction(
      ([sel, hidden]) => document.querySelector(sel)?.getAttribute('aria-hidden') === hidden,
      [SIDEBAR, open ? 'false' : 'true'] as const,
      { timeout: 10000 },
    )
    .then(() => true)
    .catch(() => false);
}

/** Click the round chat launcher near its top edge: the recorder's taskbar covers its lower half. */
async function clickLauncher(page: Page, label: string): Promise<void> {
  mark('click', label);
  const box = await page.locator('[data-testid="copilot-chat-toggle"]').first().boundingBox();
  if (!box) throw new Error('No chat launcher button on the page.');
  await humanGlide(page, box.x + box.width / 2, box.y + 16, 20);
  await humanClick(page);
}

/**
 * Close the sidebar with its own x. The dev Inspector button sits on top of the x: drag it away first, as a
 * user would. A page with its own <CopilotKit> under the root layout's has two Inspector buttons stacked there.
 */
async function closeSidebar(page: Page, ctx: ActionContext): Promise<boolean> {
  const close = page.locator(`${SIDEBAR} [data-testid="copilot-close-button"]`).first();
  const kites = page.locator('cpk-web-inspector button.console-button');
  const covering = async () => {
    const x = await close.boundingBox({ timeout: 5000 }).catch(() => null);
    for (const kite of x ? await kites.all() : []) {
      const k = await kite.boundingBox({ timeout: 2000 }).catch(() => null);
      if (k && x && k.x < x.x + x.width && k.x + k.width > x.x && k.y < x.y + x.height && k.y + k.height > x.y) return k;
    }
    return null;
  };
  let k = await covering();
  if (k) ctx.warn('The dev Inspector button covers the sidebar close button; dragged away.');
  for (let i = 0; k && i < 3; i++) {
    await humanGlide(page, k.x + k.width / 2, k.y + k.height / 2, 20);
    await page.mouse.down();
    await humanGlide(page, 260, (page.viewportSize()?.height ?? 1080) - 160, 30);
    await page.mouse.up();
    await sleep(1200);
    k = await covering();
  }
  mark('click', 'close the sidebar');
  await glideClick(page, close);
  const closed = await sidebarBecomes(page, false);
  void checkpoint('close', 'the x closes the sidebar', async () => closed);
  if (!closed) ctx.fail('The close button did not close the sidebar.');
  await sleep(2000);
  return closed;
}

/** CopilotSidebar: one chat turn, then close it and reopen it with its launcher (collapsible, "a launcher the user can toggle"). */
export const runSidebarAction: PageActionHandler = async (page, config, root, ctx) => {
  await runStandardAction(page, config, root, ctx);
  if (!(await closeSidebar(page, ctx))) return;
  await clickLauncher(page, 'reopen the sidebar');
  const reopened = await sidebarBecomes(page, true);
  void checkpoint('reopen', 'the launcher reopens the sidebar', async () => reopened);
  if (!reopened) ctx.fail('The launcher did not reopen the sidebar.');
  await sleep(3000);
};

/** CopilotPopup: one chat turn, then close it and reopen it with its floating launcher. */
export const runPopupAction: PageActionHandler = async (page, config, root, ctx) => {
  await runStandardAction(page, config, root, ctx);
  const popup = page.locator('[data-testid="copilot-popup"]').first();
  await clickLauncher(page, 'close the popup');
  const closed = await popup.waitFor({ state: 'hidden', timeout: 10000 }).then(() => true).catch(() => false);
  void checkpoint('close', 'the launcher closes the popup', async () => closed);
  if (!closed) {
    ctx.fail('The launcher did not close the popup.');
    return;
  }
  await sleep(2000);
  await clickLauncher(page, 'reopen the popup');
  const reopened = await popup.waitFor({ state: 'visible', timeout: 10000 }).then(() => true).catch(() => false);
  void checkpoint('reopen', 'the launcher reopens the popup', async () => reopened);
  if (!reopened) ctx.fail('The launcher did not reopen the popup.');
  await sleep(3000);
};

/**
 * Open, close, and feedback: open the sidebar with the page's own button, one chat turn, thumbs up
 * (the handler logs `analytics.track` to the console), close it, open it again with the button.
 */
export const runChatControlsAction: PageActionHandler = async (page, config, root, ctx) => {
  const open = page.getByRole('button', { name: 'Ask the assistant' }).first();
  await open.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
  mark('click', 'Ask the assistant');
  await glideClick(page, open);
  const opened = await sidebarBecomes(page, true);
  void checkpoint('open', '"Ask the assistant" opens the sidebar', async () => opened);
  if (!opened) {
    ctx.fail('"Ask the assistant" did not open the sidebar.');
    return;
  }
  await sleep(1500);
  await runStandardAction(page, config, root, ctx);

  const up = page.locator('[data-testid="copilot-thumbs-up-button"]').last();
  if (await up.waitFor({ state: 'visible', timeout: 10000 }).then(() => true).catch(() => false)) {
    const tracked = page
      .waitForEvent('console', { predicate: (m) => m.text().includes('analytics.track'), timeout: 10000 })
      .then((m) => m.text())
      .catch(() => null);
    mark('click', 'thumbs up');
    await glideClick(page, up);
    const logged = await tracked;
    void checkpoint('feedback', 'onThumbsUp ran (analytics.track in the console)', async () => logged);
    if (!logged) ctx.fail('Clicking thumbs up did not call onThumbsUp.');
    await sleep(1500);
  } else {
    ctx.fail('No thumbs-up button under the reply.');
  }

  if (!(await closeSidebar(page, ctx))) return;
  mark('click', 'Ask the assistant again');
  await glideClick(page, open);
  const reopened = await sidebarBecomes(page, true);
  void checkpoint('reopen', '"Ask the assistant" reopens the sidebar', async () => reopened);
  if (!reopened) ctx.fail('"Ask the assistant" did not reopen the sidebar.');
  await sleep(3000);
};

/** Governed actions: the config clicks Reject; the page's check is that the agent then says it did not send the email. */
export const runGovernedActionsAction: PageActionHandler = async (page, config, root, ctx) => {
  await runStandardAction(page, config, root, ctx);
  const reply = ((await page.locator('[data-testid="copilot-assistant-message"]').last().textContent().catch(() => '')) ?? '').trim();
  const refused = /\bnot\b|n[\u2019']t\b|reject|declin|cancel|denied/i.test(reply);
  void checkpoint('rejected', 'after Reject the agent says the email was not sent', async () => reply.slice(0, 200) || null, { ok: () => refused });
  if (!refused) ctx.warn(`After Reject the agent did not say the email was not sent: "${reply.slice(0, 160)}"`);
  await sleep(2000);
};

/** Agent Read-Only Context: ask, change the name in the app, ask again: the answer has to change (the page's own check). */
export const runAgentReadonlyAction: PageActionHandler = async (page, config, _root, ctx) => {
  const chat = { inputSelector: '[data-testid="copilot-chat-textarea"]', timeoutMs: 15000 }; // the app has a name input too
  const lastReply = async () => ((await page.locator('[data-testid="copilot-assistant-message"]').last().textContent().catch(() => '')) ?? '').trim();
  const name = page.locator('[data-testid="user-name"]');
  const first = await sendPrompt(page, config.prompt, chat);
  await waitForAgentResponseCompletion(page, 2500, first);
  const before = await lastReply();
  void checkpoint('reply', 'the agent answers with the name in the app (Atai)', async () => before || null, { ok: () => /atai/i.test(before) });
  if (!/atai/i.test(before)) ctx.fail(`The agent did not answer with the name in the app: "${before.slice(0, 160)}"`);

  mark('click', 'change the name');
  await glideClick(page, name);
  await page.keyboard.press('End');
  for (let i = 0; i < 4; i++) await page.keyboard.press('Backspace', { delay: 90 });
  await page.keyboard.type('Zara', { delay: 120 });
  if ((await name.inputValue()) !== 'Zara') {
    ctx.fail('The name in the app did not change, so the second question was not sent.');
    return;
  }
  await sleep(1200);
  const second = await sendPrompt(page, 'What is my name now?', chat);
  await waitForAgentResponseCompletion(page, 3000, second);
  const after = await lastReply();
  void checkpoint('changed', 'after the change the agent answers with the new name (Zara)', async () => after || null, { ok: () => /zara/i.test(after) });
  if (!/zara/i.test(after)) ctx.fail(`After the name changed the agent did not answer with it: "${after.slice(0, 160)}"`);
  await sleep(2000);
};

/** Headless UI, the page's Complete example: the weather tool's card has to render inside our own assistant bubble. */
export const runHeadlessUiAction: PageActionHandler = async (page, config, root, ctx) => {
  await runStandardAction(page, config, root, ctx);
  const bubbles = page.locator('[data-testid="headless-message-assistant"]');
  const card = bubbles.locator('article').filter({ hasText: 'Temperature' }).first();
  const shown = await card.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false);
  void checkpoint('tool-card', 'the weather card renders inside the assistant bubble', async () => (shown ? probeText(card) : null));
  if (!shown) {
    ctx.fail('No finished weather card inside the assistant bubble.');
    return;
  }
  const text = ((await bubbles.last().textContent().catch(() => '')) ?? '').trim();
  if (!text || (await bubbles.last().locator('article').count()) > 0) ctx.warn('The weather card shows, but no text reply came after it.');
  await glideTo(page, card, 3500);
};

/** Reasoning: the page's ReasoningBlock has to show above the answer. */
export const runReasoningAction: PageActionHandler = async (page, config, root, ctx) => {
  await runStandardWithFinding(page, config, root, ctx);
  const block = page.locator('[data-testid="reasoning-block"]').first();
  const shown = await block.isVisible().catch(() => false);
  void checkpoint('reasoning-block', 'the reasoning block shows in the chat', async () => (shown ? probeText(block) : null));
  if (!shown) {
    ctx.warn('No reasoning block in the chat: the model sent no reasoning for this question (see gemini-pool-8049.log, thoughts=).');
    return;
  }
  await glideTo(page, block, 3000);
};

// ---------------------------------------------------------------------------------------------
// Threads pages, tested with the CopilotKit Intelligence key (2026-11-10). Runtime:
// frontend/app/api/copilotkit-threads (the headless page's server.ts). Threads are per user
// (antigravity-qa-user) and persist between runs, so older rows can already be listed.
// ---------------------------------------------------------------------------------------------
const DRAWER_ROW = 'copilotkit-threads-drawer li[role="option"][data-thread-id]';
const promptHead = (config: PageRecordConfig) => config.prompt.slice(0, 24);

/** The prompt's bubble in the chat (never the thread's row in the sidebar, which has the same text). */
const chatPrompt = (page: Page, config: PageRecordConfig) =>
  page.locator('[data-testid="copilot-user-message"]').filter({ hasText: config.prompt });

/** Threads Drawer: chat once, the thread is listed, New Conversation resets the chat, the row replays it. */
export const runThreadsDrawerAction: PageActionHandler = async (page, config, root, ctx) => {
  await page.locator('copilotkit-threads-drawer').first().waitFor({ state: 'attached', timeout: 30000 }).catch(() => {});
  await sleep(3000); // the drawer loads its list
  const rowsBefore = await page.locator(DRAWER_ROW).count();
  await runStandardAction(page, config, root, ctx);
  const mine = page.locator(DRAWER_ROW).filter({ hasText: promptHead(config) });
  const listed = await page
    .waitForFunction((n) => (document.querySelector('copilotkit-threads-drawer')?.shadowRoot
      ?.querySelectorAll('li[role="option"][data-thread-id]').length ?? 0) > n, rowsBefore, { timeout: 45000, polling: 500 })
    .then(() => true)
    .catch(() => false);
  void checkpoint('thread', 'the new conversation is listed in the drawer', async () => `${await page.locator(DRAWER_ROW).count()} row(s), was ${rowsBefore}`, {
    ok: () => listed,
  });
  if (!listed) {
    ctx.fail('The Threads Drawer did not list the new conversation.');
    return;
  }
  await sleep(4000); // the thread name fills in
  await glideTo(page, page.locator(DRAWER_ROW).first(), 2000);
  mark('click', 'New Conversation');
  await glideClick(page, page.getByText('New Conversation', { exact: true }).first());
  const userBubble = chatPrompt(page, config).first();
  const reset = await userBubble.waitFor({ state: 'hidden', timeout: 15000 }).then(() => true).catch(() => false);
  void checkpoint('new', '"New Conversation" clears the chat', async () => reset);
  if (!reset) ctx.fail('"New Conversation" did not reset the chat.');
  await sleep(2500);
  mark('click', 'reopen thread');
  const row = (await mine.count()) > 0 ? mine.first() : page.locator(DRAWER_ROW).first();
  await glideClick(page, row);
  const replayed = await userBubble.waitFor({ state: 'visible', timeout: 20000 }).then(() => true).catch(() => false);
  void checkpoint('replay', 'selecting the thread replays its history', () => probeText(chatPrompt(page, config)));
  if (!replayed) ctx.fail('Selecting the thread in the drawer did not replay its conversation.');
  await sleep(4000);
};

/** Headless Threads: chat once, the useThreads sidebar lists it, selecting another row switches the chat, and back. */
export const runHeadlessThreadsAction: PageActionHandler = async (page, config, root, ctx) => {
  await runStandardAction(page, config, root, ctx);
  // The doc's ThreadSidebar (2026-11-18): <div><button>{name}</button><button>Rename</button><button>Archive</button></div>
  const rows = page.locator('div:has(> button:text-is("Rename")) > button:first-child');
  const listed = await rows.first().waitFor({ state: 'visible', timeout: 45000 }).then(() => true).catch(() => false);
  void checkpoint('thread', 'the useThreads sidebar lists the thread (Rename / Archive row)', async () => `${await rows.count()} row(s)`, {
    ok: () => listed,
  });
  if (!listed) {
    ctx.fail('The chat ran, but the useThreads sidebar lists no threads.');
    return;
  }
  await sleep(4000); // the thread name fills in
  const userBubble = chatPrompt(page, config).first();
  const other = rows.filter({ hasNotText: promptHead(config) });
  if ((await other.count()) > 0) {
    mark('click', 'other thread');
    await glideClick(page, other.first());
    const switched = await userBubble.waitFor({ state: 'hidden', timeout: 20000 }).then(() => true).catch(() => false);
    void checkpoint('switch', 'selecting another thread switches the chat away from this one', async () => switched);
    if (!switched) ctx.fail('Selecting another thread in the sidebar did not switch the chat.');
    await sleep(3000);
  }
  mark('click', 'reopen thread');
  const mine = rows.filter({ hasText: promptHead(config) });
  await glideClick(page, (await mine.count()) > 0 ? mine.first() : rows.first());
  const replayed = await userBubble.waitFor({ state: 'visible', timeout: 20000 }).then(() => true).catch(() => false);
  void checkpoint('replay', 'selecting the thread replays its history', () => probeText(chatPrompt(page, config)));
  if (!replayed) ctx.fail('Selecting the thread in the sidebar did not replay its conversation.');
  await sleep(4000);
};

/**
 * HARNESS (2026-11-13): MCP Apps. The thing under test is the Excalidraw iframe the built-in
 * MCPAppsActivityRenderer draws. The model sometimes ends the run right after the tool call with
 * no closing text (CI 2026-11-12 takes 3-4: diagram drawn, recorder waited 120 s for text). When
 * the iframe is on screen that silence is not a page failure; with no iframe it still fails.
 */
export const runMcpAppsAction: PageActionHandler = async (page, config, _root, ctx) => {
  const before = await sendPrompt(page, config.prompt, { timeoutMs: 15000 });
  const frame = page.locator('iframe').last();
  const drawn = await frame
    .waitFor({ state: 'visible', timeout: ctx.timeouts.replyStartMs })
    .then(() => true)
    .catch(() => false);
  void checkpoint('mcp-app', 'MCP App iframe rendered', () => drawn);
  if (!drawn) {
    // No iframe: judge the turn the standard way (silence or text without a diagram).
    await waitForAgentResponseCompletion(page, config.waitAfterPromptMs ?? 4000, before, undefined, {
      startTimeoutMs: 20000,
      streamTimeoutMs: ctx.timeouts.replyStreamMs,
    });
    ctx.fail('No MCP App rendered: the agent reply came without the Excalidraw iframe.');
    return;
  }
  await glideTo(page, frame, 1500);
  // The model may close with a sentence, or end right after the tool call: wait briefly for either.
  await waitForAgentResponseCompletion(page, 6000, before, undefined, { startTimeoutMs: 25000, streamTimeoutMs: ctx.timeouts.replyStreamMs })
    .catch((e) => {
      if (!(e instanceof AgentSilentError)) throw e;
      console.log('   ✅ MCP App iframe rendered; the agent ended without closing text.');
    });
  await glideTo(page, frame, 4000);
};

/**
 * Voice (FINDINGS.md #63). HARNESS: the stub `voice-chat.tsx` keeps the rest of the app alive, so the
 * real "Module not found" error never reached the server log and the end-of-clip terminal showed
 * unrelated lines. Before the take, the stub is moved aside for one real request to /voice, so the
 * dev server prints the genuine build error into logs/frontend-3040.log, then put back.
 */
export const runVoiceAction: PageActionHandler = async (page, config, root, ctx) => {
  const { renameSync, existsSync } = await import('node:fs');
  const { join } = await import('node:path');
  const repo = existsSync(join(root, 'frontend')) ? root : join(root, '..');
  const stub = join(repo, 'frontend', 'app', 'voice', 'voice-chat.tsx');
  const aside = stub + '.aside';
  // The demo shows the verbatim page: the placeholder is moved aside for the whole demo so the real
  // Next "Module not found" overlay is what the viewer sees (review 2026-11-16: the placeholder's own
  // text was on camera). Pages record one at a time, so blanking the dev server for these
  // seconds breaks no other take; the placeholder is always put back in `finally`.
  // HARNESS (re-audit 2026-11-20, owner): the page says to render <CopilotChat /> in place of <VoiceChat />,
  // so voice-chat.tsx now renders CopilotChat and the page is judged on the voice feature itself.
  // Set VOICE_SHOW_MODULE_NOT_FOUND=1 to film the old verbatim "Module not found" take.
  const showOld = process.env.VOICE_SHOW_MODULE_NOT_FOUND === '1';
  if (!showOld) { await runStandardAction(page, config, root, ctx); return; }
  const moved = existsSync(stub);
  if (moved) renameSync(stub, aside);
  try {
    if (moved) {
      await sleep(1500);
      await page.reload().catch(() => null);
      await page.getByText(/Module not found/i).first().waitFor({ state: 'visible', timeout: 45000 }).catch(() => {});
      mark('error', "Module not found: Can't resolve './voice-chat'");
      await sleep(5000);
    }
    await runStandardWithFinding(page, config, root, ctx);
  } finally {
    if (moved && existsSync(aside)) renameSync(aside, stub);
  }
  ctx.fail("Module not found: Can't resolve './voice-chat' (page.tsx imports a file the doc never shows).");
};

// ---------------------------------------------------------------------------------------------
// Standard catalog overview (owner 2026-12-17, new script 2026-12-18): one doc-only look-B clip that stays on
// the /google-antigravity/ pages. Not a report row (no assignment.json record). It shows why the Standard
// catalog does not work on Antigravity: the page's setup is frontend only, and the only agent setup
// (Components and surfaces, "Try it") is CopilotKit's Built-in Agent with TanStack AI (FINDINGS.md #90).
// Every page change is a sidebar click by the hand (owner 2026-12-18: no URL jumps after the first load);
// then each `evidence` line starts with its exact drag-select and holds for the line (core highlightDocEvidenceV2).
// ---------------------------------------------------------------------------------------------
const STDCAT_PATH = '/google-antigravity/generative-ui/components/standard-catalog';
const COMPONENTS_PATH = '/google-antigravity/generative-ui/components';

/** The component previews fill in after load; select only once they have stopped moving the page. */
async function settleDoc(page: Page): Promise<void> {
  await page.getByText('Loading preview…').first().waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {});
  await sleep(600);
}

/** A sidebar row (link by pathname, or a folder button by its label), in viewport coordinates. */
async function sidebarBox(page: Page, want: { href?: string; folder?: string }) {
  return page
    .evaluate(({ href, folder }) => {
      const root = document.querySelector('#nd-sidebar') ?? document.querySelector('aside');
      if (!root) return null;
      for (const el of Array.from(root.querySelectorAll('a[href], button'))) {
        const ok = href
          ? el instanceof HTMLAnchorElement && el.pathname.replace(/\/+$/, '') === href
          : (el.textContent ?? '').trim() === folder;
        if (!ok) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
        return { x: r.left, y: r.top, w: r.width, h: r.height };
      }
      return null;
    }, want)
    .catch(() => null);
}

/** Glide to a sidebar row and click it, wheeling the sidebar first when the row is off screen. */
async function clickSidebar(page: Page, want: { href?: string; folder?: string }): Promise<boolean> {
  const vh = page.viewportSize()?.height ?? 1080;
  for (let i = 0; i < 12; i++) {
    const r = await sidebarBox(page, want);
    if (!r) return false;
    const cy = r.y + r.h / 2;
    if (cy > 200 && cy < vh - 120) {
      await humanGlide(page, r.x + Math.min(r.w * 0.45, 60 + Math.random() * 30), cy);
      await humanClick(page, { hoverMs: [260, 480] });
      return true;
    }
    await humanGlide(page, r.x + r.w * 0.5, vh / 2);
    await smoothWheelBurst(Math.round(Math.sign(cy - vh / 2) * Math.min(Math.abs(cy - vh / 2), 600)), (d) => page.mouse.wheel(0, d), 60);
    await sleep(250);
  }
  return false;
}

/**
 * Opens a page in the Antigravity section as a reader does: the hand goes to its sidebar link (opening its
 * folder first when the link is collapsed) and clicks it. Never loads a URL: a missed click is a warning.
 */
async function openFromSidebar(page: Page, href: string, folder: string | undefined, ctx: ActionContext, navMs: number): Promise<void> {
  await page.evaluate(() => window.getSelection()?.removeAllRanges()).catch(() => {});
  if (!(await sidebarBox(page, { href })) && folder) {
    if (await clickSidebar(page, { folder })) await sleep(700);
  }
  const h1 = await page.locator('h1').first().innerText({ timeout: 1000 }).catch(() => '');
  await carryCursorToNextPage(page);
  const clicked = await clickSidebar(page, { href });
  const there = clicked && (await page.waitForURL((u) => u.pathname.replace(/\/+$/, '') === href, { timeout: 8000 }).then(() => true).catch(() => false));
  if (!there) {
    ctx.warn(`stdcat-overview: the sidebar link ${href} was not opened by a click`);
    return;
  }
  await page
    .waitForFunction((was) => (document.querySelector('h1') as HTMLElement | null)?.innerText !== was, h1, { timeout: navMs, polling: 100 })
    .catch(() => {});
  await ensureOverlays(page, 'chrome');
  await settleDoc(page);
  // A short look at the new page's title before the hand goes for the text.
  const t = await page.locator('h1').first().boundingBox().catch(() => null);
  if (t) await humanGlide(page, t.x + Math.min(t.width, 320) * (0.5 + Math.random() * 0.3), t.y + t.height * 0.6);
  await sleep(500 + Math.random() * 300);
}

// `select` everywhere: an exact drag. A plain look-B drag may take whole lines or run on past the text (heap-ntg1 take 1).
const STDCAT_TEXT = 'standardUI is a catalog of 69 ready-made components that the agent already knows how to use.';
const PROVIDER_TEXT = '<CopilotKitProvider runtimeUrl="/api/copilotkit" generativeUI={{ ui: standardUI }}>';
const PROVIDER_SELECT = 'generativeUI={{ ui: standardUI }}';
const TANSTACK_TEXT = 'These steps add generative UI to a Next.js, Angular, React Native or Vue app, with an OpenAI model through TanStack AI.';
const MUST_PASS_TEXT = "Your agent must pass the run's tools and context to its model, as in step 2. For a LangChain Python agent, add CopilotKitMiddleware.";
const STDCAT_SPOTS = 7;

/** docOnly + docOnlyAction take, Antigravity pages only: Standard catalog → Components and surfaces → Standard catalog. */
export const runStdcatOverviewAction: PageActionHandler = async (page, _config, _root, ctx) => {
  const navMs = ctx.timeouts.docNavMs;
  await settleDoc(page);
  // 1-2. The Standard catalog page (the take's doc URL): what it promises, and its one-line, frontend-only setup.
  await highlightDocEvidenceV2(page, [
    { text: STDCAT_TEXT, select: STDCAT_TEXT },
    { text: PROVIDER_TEXT, select: PROVIDER_SELECT },
  ]);
  // 3-5. Components and surfaces (sidebar click): Try it is the Built-in Agent with TanStack AI; the only line about other agents.
  await highlightDocEvidenceV2(
    page,
    [
      { text: TANSTACK_TEXT, select: TANSTACK_TEXT },
      { text: 'const agent = new BuiltInAgent({', select: 'new BuiltInAgent' },
      { text: 'const { messages, systemPrompts, tools } = convertInputToTanStackAI(input);', select: 'convertInputToTanStackAI' },
      { text: MUST_PASS_TEXT, select: MUST_PASS_TEXT },
    ],
    () => openFromSidebar(page, COMPONENTS_PATH, 'Declarative', ctx, navMs),
  );
  // 6-7. Back to Standard catalog (sidebar click): what the tested page does on Antigravity, then the close.
  await highlightDocEvidenceV2(
    page,
    [{ text: PROVIDER_TEXT, select: PROVIDER_SELECT }],
    () => openFromSidebar(page, STDCAT_PATH, 'Declarative', ctx, navMs),
  );
  await voiceTail();
  const n = timelineMarks().filter((m) => m.label === 'evidence').length;
  void checkpoint('stdcat-evidence', `${STDCAT_SPOTS} evidence spots marked`, async () => String(n), { ok: () => n === STDCAT_SPOTS });
};

/**
 * Which handler serves which page id. Pages not listed here use runStandardAction
 * (send the page's prompt, wait for the reply).
 */
import { type ActionContext, type PageActionHandler, type PageRecordConfig } from '../core/types';
import { runStandardAction } from '../core/actions';
import { type Page } from 'playwright';

import { waitForPageReady } from '../core/page-ready';
import { runVoiceMicAction } from './voice-mic';
import {
  runFrontendToolsAction,
  runHeadlessInterruptAction,
  runHitlAction,
  runInspectorAction,
  runSharedStateAction,
  runStandardWithFinding,
  runStateRenderingAction,
  runSubagentsAction,
  runChatControlsAction,
  runSidebarAction,
  runPopupAction,
  runGovernedActionsAction,
  runReasoningAction,
  runAgentReadonlyAction,
  runHeadlessUiAction,
  runUseInterruptAction,
  runThreadsDrawerAction,
  runHeadlessThreadsAction,
  runMcpAppsAction,
  runVoiceAction,
  runStdcatOverviewAction,
  runAttachmentsAction,
} from './antigravity.actions';
import { runWebmcpDevtoolsAction } from './webmcp-devtools';

/** Keys are page ids from `config/pages.config.ts`. Doctor flags any orphans. */
export const ACTION_MAP: Record<string, PageActionHandler> = {
  'frontend-tools': runFrontendToolsAction,
  'human-in-the-loop': runHitlAction,
  'use-interrupt': runUseInterruptAction,
  'headless-interrupts': runHeadlessInterruptAction,
  'shared-state': runSharedStateAction,
  inspector: runInspectorAction,
  components: runStandardWithFinding,
  'state-rendering': runStateRenderingAction,
  subagents: runSubagentsAction,
  'chat-controls': runChatControlsAction,
  'prebuilt-sidebar': runSidebarAction,
  'prebuilt-popup': runPopupAction,
  'governed-actions': runGovernedActionsAction,
  'agent-readonly': runAgentReadonlyAction,
  'clf-headless-ui': runHeadlessUiAction,
  // 2026-11-10 pages (level 1): standard take, then doc evidence + Notepad.
  'clf-reasoning-messages': runStandardWithFinding,
  voice: runVoiceMicAction, // spoken through the fake mic (fakeMicWav); runVoiceAction = the old typed take
  'rendering-in-app': runStandardWithFinding,
  reasoning: runReasoningAction,
  a2ui: runStandardWithFinding,
  'a2ui-dynamic-schema': runStandardWithFinding,
  'a2ui-fixed-schema': runStandardWithFinding,
  'a2ui-styling': runStandardWithFinding,
  'a2ui-advanced': runStandardWithFinding,
  'gui-surfaces': runStandardWithFinding,
  'gui-catalogs': runStandardWithFinding,
  'gui-standard-catalog': runStandardWithFinding,
  'gui-state-and-actions': runStandardWithFinding,
  'gui-theming': runStandardWithFinding,
  'gui-transports': runStandardWithFinding,
  'gui-markdown-mode': runStandardWithFinding,
  'gui-from-a2ui': runStandardWithFinding,
  'multimodal-attachments': runAttachmentsAction,
  // Threads pages with the Intelligence key (2026-11-10).
  'threads-drawer': runThreadsDrawerAction,
  'headless-threads': runHeadlessThreadsAction,
  webmcp: runWebmcpDevtoolsAction, // Chrome DevTools' WebMCP pane lists and runs searchOrders; no chat message
  // HARNESS: MCP Apps counts the rendered iframe as the result when the agent adds no text.
  'mcp-apps': runMcpAppsAction,
  // Doc-only overview clip across several doc URLs (owner 2026-12-17), not a report row.
  'stdcat-overview': runStdcatOverviewAction,
};

export async function executePageAction(
  page: Page,
  config: PageRecordConfig,
  rootPath: string,
  ctx: ActionContext,
): Promise<void> {
  // A doc-only action runs on the docs site: no app to wait for.
  if (config.docOnly && config.docOnlyAction) {
    await (ACTION_MAP[config.id] ?? runStandardAction)(page, config, rootPath, ctx);
    return;
  }
  // A dev server compiles client chunks lazily, so markup can be on screen before
  // anything is wired to it. Wait for the page to settle before any handler runs.
  await waitForPageReady(page, { label: config.id });

  const handler = ACTION_MAP[config.id] ?? runStandardAction;
  await handler(page, config, rootPath, ctx);
}

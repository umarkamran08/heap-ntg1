/**
 * One entry per tested doc page of https://docs.copilotkit.ai/google-antigravity, in the order
 * the clips are numbered. docUrl, demoUrl and the filename are derived from project.config.ts.
 *
 * Every demo route is served from the root of the app (demoSuffix is ''), because this harness
 * puts each doc page on its own route rather than a `/demo-chat` sub-page.
 *
 * State Rendering and Sub-Agents publish only frontend fragments, so their routes are harness
 * pages around the doc's verbatim snippets (see the HARNESS headers in those page files).
 *
 * Not registered: premium/Intelligence pages (owner instruction, 2026-11-04). Threads pages are
 * tested with CopilotKit Intelligence since 2026-11-18 (owner).
 */
import { definePages } from '../core/types';
import { expectUiFor } from '../core/ui-log';

/** Registered but not recorded, with the reason printed on every run. */
export const SKIP_RECORDING: Record<string, string> = {
  'tool-rendering-default':
    'Not a separate doc page: the default catch-all is a section of generative-ui/tool-rendering, whose row links the ToolRendering clip (no assignment.json row for this clip).',
  'use-interrupt':
    'N/A: the rendered page says "Not available for Google Antigravity yet. The code on this page comes from the showcase\'s gen-ui-interrupt demo, and Google Antigravity doesn\'t have it yet." (owner rule 2026-11-11: banner pages get no test and no clip; re-checked 2026-11-18).',
  'headless-interrupts':
    'N/A: the rendered page says "Not available for Google Antigravity yet. The code on this page comes from the showcase\'s interrupt-headless demo, and Google Antigravity doesn\'t have it yet." (owner rule 2026-11-11: banner pages get no test and no clip; re-checked 2026-11-18).',
  'state-rendering':
    'Gone: generative-ui/state-rendering was removed from the docs on 2026-11-18 (308 redirect to generative-ui/tool-based, no State Rendering content left). Kept in PAGES only so later clip numbers stay the same.',
  // One-off overview clip (owner 2026-12-17), filmed locally only: QA_FILM_OVERVIEW=1 npx tsx cli.ts --force --pages=stdcat-overview.
  // Skipped otherwise, so the daily run (which joins recorder pages to assignment.json by docPath) never films it.
  ...(process.env.QA_FILM_OVERVIEW === '1'
    ? {}
    : { 'stdcat-overview': 'One-off doc-only overview clip (owner 2026-12-17), not a report row; film it locally with QA_FILM_OVERVIEW=1.' }),
};

export const PAGES = definePages([
  {
    id: 'quickstart',
    name: 'Quickstart (use an existing agent)',
    videoName: 'Quickstart',
    docPath: 'quickstart',
    route: '',
    // Versions first: they're what makes the clip evidence.
    ideFile: 'frontend/VERSIONS.md',
    startLine: 6,
    endLine: 20,
    extraTabs: [
      { filePath: 'frontend/package.json', startLine: 11, endLine: 19 },
      { filePath: 'backend/main.py', startLine: 1, endLine: 21 },
      { filePath: 'frontend/app/api/copilotkit/route.ts', startLine: 1, endLine: 34 },
      { filePath: 'frontend/app/layout.tsx', startLine: 1, endLine: 15 },
      { filePath: 'frontend/app/page.tsx', startLine: 1, endLine: 11 },
    ],
    prompt: 'Tell me in one sentence what this app can do.',
    waitAfterPromptMs: 3000,
    // HARNESS (2026-12-14): the agent runs many run_command/view_file tools that change no text; the
    // 20 s busy grace cut the take at "This app" with the run still going. runQuietMs also sets that grace.
    timeouts: { replyStreamMs: 300000, runQuietMs: 120000 },
  },
  {
    id: 'frontend-tools',
    name: 'App Control - Frontend Tools',
    videoName: 'FrontendTools',
    docPath: 'frontend-tools',
    route: 'frontend-tools',
    ideFile: 'frontend/app/frontend-tools/page.tsx',
    startLine: 3,
    endLine: 32,
    extraTabs: [{ filePath: 'frontend/app/frontend-tools/page.tsx', startLine: 34, endLine: 46 }],
    prompt: 'Make the background a sunset gradient.',
  },
  {
    id: 'human-in-the-loop',
    name: 'Human in the Loop - useHumanInTheLoop',
    videoName: 'HumanInTheLoop',
    docPath: 'human-in-the-loop',
    route: 'human-in-the-loop',
    ideFile: 'frontend/app/human-in-the-loop/page.tsx',
    startLine: 51,
    endLine: 74,
    extraTabs: [{ filePath: 'frontend/app/api/copilotkit/route.ts', startLine: 21, endLine: 25 }],
    prompt: 'Please book an intro call with the sales team to discuss pricing.',
  },
  {
    id: 'use-interrupt',
    name: 'Human in the Loop - useInterrupt',
    videoName: 'UseInterrupt',
    docPath: 'human-in-the-loop/useInterrupt',
    route: 'human-in-the-loop/use-interrupt',
    ideFile: 'frontend/app/human-in-the-loop/use-interrupt/page.tsx',
    startLine: 35,
    endLine: 69,
    extraTabs: [{ filePath: 'backend/interrupt_main.py', startLine: 7, endLine: 20 }],
    prompt: 'Please book an intro call with the sales team to discuss pricing.',
  },
  {
    id: 'headless-interrupts',
    name: 'Human in the Loop - Headless interrupts',
    videoName: 'HeadlessInterrupts',
    docPath: 'human-in-the-loop/headless',
    route: 'human-in-the-loop/headless',
    ideFile: 'frontend/app/human-in-the-loop/headless/page.tsx',
    startLine: 63,
    endLine: 100,
    extraTabs: [{ filePath: 'frontend/app/human-in-the-loop/headless/page.tsx', startLine: 141, endLine: 155 }],
    prompt: 'Please book an intro call with the sales team to discuss pricing.',
  },
  {
    id: 'shared-state',
    name: 'Shared State - read and write',
    videoName: 'SharedState',
    docPath: 'shared-state',
    route: 'shared-state',
    ideFile: 'frontend/app/shared-state/page.tsx',
    startLine: 13,
    endLine: 38,
    extraTabs: [{ filePath: 'backend/shared_state_main.py', startLine: 12, endLine: 35 }],
    prompt: 'Remember that I love hiking. Also, what is my name?',
  },
  {
    id: 'state-rendering',
    name: 'Generative UI - State Rendering',
    videoName: 'StateRendering',
    docPath: 'generative-ui/state-rendering',
    route: 'generative-ui/state-rendering',
    ideFile: 'backend/state_rendering_main.py',
    startLine: 6,
    endLine: 16,
    extraTabs: [{ filePath: 'frontend/app/generative-ui/state-rendering/page.tsx', startLine: 20, endLine: 28 }],
    prompt: 'Plan a weekend trip to Lisbon in 3 steps and work through each one.',
    waitAfterPromptMs: 4000,
  },
  {
    id: 'tool-rendering',
    name: 'Generative UI - Tool Rendering (per-tool)',
    videoName: 'ToolRendering',
    docPath: 'generative-ui/tool-rendering',
    route: 'generative-ui/tool-rendering',
    ideFile: 'frontend/app/generative-ui/tool-rendering/tool-renderers.tsx',
    startLine: 24,
    endLine: 69,
    extraTabs: [
      { filePath: 'frontend/app/generative-ui/tool-rendering/page.tsx', startLine: 1, endLine: 13 },
      { filePath: 'backend/tool_rendering_main.py', startLine: 21, endLine: 31 },
    ],
    prompt: "What's the weather in Paris? Then find flights from SFO to JFK.",
  },
  {
    id: 'tool-rendering-default',
    name: 'Generative UI - Tool Rendering (default catch-all)',
    videoName: 'ToolRenderingDefault',
    docPath: 'generative-ui/tool-rendering',
    route: 'generative-ui/tool-rendering/default-catchall',
    ideFile: 'frontend/app/generative-ui/tool-rendering/default-catchall/page.tsx',
    startLine: 7,
    endLine: 13,
    prompt: "What's the stock price of GOOG? Also roll a d20.",
  },
  {
    id: 'components', look: 'b', shape: 'doc', findingFlow: 'v2', /* owner run 2 2026-12-08, AUTORECORDER §2c */ // AUTORECORDER §2b A (owner 2026-12-04)
    name: 'Generative UI - Components and surfaces',
    videoName: 'Components',
    docPath: 'generative-ui/components',
    route: 'generative-ui/components',
    ideFile: 'frontend/app/generative-ui/components/providers.tsx', ideAddedText: "    // HARNESS: agent=\"antigravity_agent\" added. The doc's provider targets \"default\" (its TanStack",
    startLine: 1,
    endLine: 16,
    prompt: 'Compare the Starter, Team, and Enterprise plans in a table',
    waitAfterPromptMs: 8000,
    timeouts: { replyStartMs: 180000 },
  },
  {
    id: 'mcp-apps',
    name: 'Generative UI - MCP Apps',
    videoName: 'McpApps',
    docPath: 'generative-ui/mcp-apps',
    route: 'generative-ui/mcp-apps',
    ideFile: 'frontend/app/api/copilotkit-mcp-apps/route.ts',
    startLine: 10,
    endLine: 33,
    extraTabs: [{ filePath: 'frontend/app/generative-ui/mcp-apps/page.tsx', startLine: 10, endLine: 23 }],
    prompt: 'Draw a simple flowchart with three boxes: Idea, Build, Ship.',
    waitAfterPromptMs: 8000,
    // The agent calls the Excalidraw tools (read_me, create_view) before any text, which can take
    // longer than the 30 s default (CI 2026-11-09 gave up at 30 s; probes 2026-11-09: 6 runs, 5 drew
    // the diagram in 28-40 s on both google-genai 2.34.0 and 3.0.0, 1 model-output error).
    timeouts: { replyStartMs: 120000, replyStreamMs: 90000 },
  },
  {
    id: 'subagents',
    name: 'Multi-Agent - Sub-Agents',
    videoName: 'SubAgents',
    docPath: 'multi-agent/subagents',
    route: 'multi-agent/subagents',
    ideFile: 'backend/agents/subagents.py',
    startLine: 1,
    endLine: 40,
    // HARNESS: startLine widened 49 -> 2 so the added line (addedText) is inside the tab's range.
    extraTabs: [{ filePath: 'frontend/app/multi-agent/subagents/delegation-log.tsx', startLine: 2, endLine: 90, addedText: '// HARNESS: the Sub-Agents page publishes only DelegationLog from' }],
    prompt: 'Write a short blog post about why tide pools matter. Research it, draft it, then critique it.',
    waitAfterPromptMs: 4000,
    // HARNESS (recorder): the supervisor runs research -> writing -> critique before its final reply; 2026-11-24 take ended mid-run.
    timeouts: { replyStartMs: 180000, replyStreamMs: 300000 },
  },
  {
    id: 'webmcp',
    name: 'WebMCP',
    videoName: 'WebMCP',
    docPath: 'webmcp',
    route: 'webmcp',
    ideFile: 'frontend/app/webmcp/OrderSearch.tsx',
    startLine: 1,
    endLine: 31,
    // The clip calls the tool from Chrome DevTools' WebMCP pane (actions/webmcp-devtools.ts).
    // This prompt is never sent; the recorder doctor requires one.
    prompt: 'Search my shipped orders.',
  },
  {
    id: 'inspector',
    name: 'Inspector',
    videoName: 'Inspector',
    docPath: 'inspector',
    route: 'frontend-tools',
    ideFile: 'frontend/app/layout.tsx',
    startLine: 1,
    endLine: 15,
    prompt: 'Make the background a forest gradient.',
  },
  // R1: prebuilt components
  { id: 'prebuilt-chat', name: 'CopilotChat', videoName: 'CopilotChat', docPath: 'prebuilt-components/chat', route: 'prebuilt-components/chat', ideFile: 'frontend/app/prebuilt-components/chat/page.tsx', startLine: 1, endLine: 25, prompt: 'Hi! In one sentence, what can you help me with?' },
  { id: 'prebuilt-sidebar', name: 'CopilotSidebar', videoName: 'CopilotSidebar', docPath: 'prebuilt-components/sidebar', route: 'prebuilt-components/sidebar', ideFile: 'frontend/app/prebuilt-components/sidebar/page.tsx', startLine: 1, endLine: 17, prompt: 'Hi! In one sentence, what can you help me with?' },
  { id: 'prebuilt-popup', name: 'CopilotPopup', videoName: 'CopilotPopup', docPath: 'prebuilt-components/popup', route: 'prebuilt-components/popup', ideFile: 'frontend/app/prebuilt-components/popup/page.tsx', startLine: 1, endLine: 23, prompt: 'Hi! In one sentence, what can you help me with?' },
  { id: 'chat-controls', name: 'Open, close, and feedback', videoName: 'ChatControls', docPath: 'prebuilt-components/chat-controls', route: 'prebuilt-components/chat-controls', ideFile: 'frontend/app/prebuilt-components/chat-controls/page.tsx', startLine: 1, endLine: 55, prompt: 'Hi! In one sentence, what can you help me with?' },
  // R6
  { id: 'gen-ui-tool-based', name: 'Components as Tools', videoName: 'ComponentsAsTools', docPath: 'generative-ui/tool-based', route: 'generative-ui/tool-based', ideFile: 'frontend/app/generative-ui/tool-based/page.tsx', startLine: 1, endLine: 50, extraTabs: [{ filePath: 'backend/agents/gen_ui_tool_based.py', startLine: 1, endLine: 24 }], prompt: 'Show me a bar chart of monthly sales for January to April.' },
  { id: 'rendering-in-app', look: 'b', findingFlow: 'v2', name: 'Render agent state in your app', videoName: 'RenderingInApp', docPath: 'shared-state/rendering-in-app', route: 'shared-state/rendering-in-app', ideFile: 'frontend/app/shared-state/rendering-in-app/components/Canvas.tsx', startLine: 42, endLine: 53, extraTabs: [{ filePath: 'backend/shared_state_main.py', startLine: 26, endLine: 36, addedText: 'def set_notes(notes: list[str]) -> str:' }], prompt: 'Add a task called "Write the launch post".', exactPrompt: true, expectUi: [{ name: 'new-item', selector: 'main.canvas li', text: 'Write the launch post' }] }, // the page's own "Try it" step; `ui:new-item` logs whether the item shows in the canvas list (never the chat)
  { id: 'agent-readonly', name: 'Agent Read-Only Context', videoName: 'AgentReadonlyContext', docPath: 'shared-state/agent-readonly', route: 'shared-state/agent-readonly', ideFile: 'frontend/app/shared-state/agent-readonly/page.tsx', startLine: 1, endLine: 55, extraTabs: [{ filePath: 'backend/agents/app_context.py', startLine: 1, endLine: 17 }, { filePath: 'frontend/app/shared-state/agent-readonly/demo-layout.tsx', startLine: 1, endLine: 33, addedText: '{/* HARNESS: name box added for this demo, not in the doc' }], prompt: 'What is my name, my timezone and what did I do recently?' },
  { id: 'governed-actions', name: 'Governed Action Approval UI', videoName: 'GovernedActions', docPath: 'human-in-the-loop/governed-actions', route: 'human-in-the-loop/governed-actions', ideFile: 'frontend/app/human-in-the-loop/governed-actions/page.tsx', startLine: 1, endLine: 60, prompt: 'Send an email to bob at example dot com saying the launch is on Friday. Get my approval first with approve_governed_action.',
    // 2026-12-23: the page's own check, "Click Reject, and the agent replies that it did not send the email" (was Approve and run).
    demo: { render: { selector: 'button:has-text("Approve and run")', timeoutMs: 90000, required: 'no approval card rendered' }, click: { selector: 'button:text-is("Reject")', missing: 'reject button never showed' } } },
  { id: 'multimodal-attachments', name: 'Multimodal Attachments', videoName: 'MultimodalAttachments', docPath: 'multimodal-attachments', route: 'multimodal-attachments', ideFile: 'frontend/app/multimodal-attachments/page.tsx', startLine: 1, endLine: 17, prompt: 'Which quarter has the highest revenue in this chart, and what is the value?', timeouts: { replyStartMs: 120000 } },
  { id: 'voice', name: 'Voice', videoName: 'Voice', docPath: 'voice', route: 'voice', ideFile: 'frontend/app/voice/page.tsx', startLine: 1, endLine: 24, extraTabs: [{ filePath: 'frontend/app/api/copilotkit-voice/[[...slug]]/route.ts', startLine: 1, endLine: 40 }, { filePath: 'frontend/app/voice/voice-chat.tsx', startLine: 1, endLine: 15, addedText: '// HARNESS: page.tsx imports ./voice-chat, which the Voice doc page never shows (FINDINGS.md #63, minor).' }], prompt: 'What is the weather in Tokyo?', fakeMicWav: 'assets/voice-prompt.wav', timeouts: { replyStartMs: 120000, replyStreamMs: 90000 } }, // spoken through the mic: assets/voice-prompt.wav (Windows SAPI voice) is the take's fake microphone
  { id: 'reasoning', name: 'Reasoning', videoName: 'Reasoning', docPath: 'generative-ui/reasoning', route: 'generative-ui/reasoning', ideFile: 'frontend/app/generative-ui/reasoning/page.tsx', startLine: 1, endLine: 37, prompt: 'How many whole numbers from 1 to 200 are divisible by 3 or 5 but not both? Answer in one short sentence.' /* 80. 2026-12-23: 17 times 23 was answered with no reasoning (CI 50748908490, thoughts=0) */, expectUi: expectUiFor('reasoning') },
  { id: 'threads-drawer', name: 'Threads Drawer', videoName: 'ThreadsDrawer', docPath: 'prebuilt-components/copilot-threads-drawer', route: 'prebuilt-components/copilot-threads-drawer', ideFile: 'frontend/app/prebuilt-components/copilot-threads-drawer/page.tsx', startLine: 1, endLine: 26, prompt: 'Hi, remember that my favourite colour is teal.' },
  { id: 'headless-threads', name: 'Headless Threads', videoName: 'HeadlessThreads', docPath: 'headless-threads', route: 'headless-threads', ideFile: 'frontend/app/headless-threads/page.tsx', startLine: 1, endLine: 65, extraTabs: [{ filePath: 'frontend/app/api/copilotkit-threads/[[...slug]]/route.ts', startLine: 1, endLine: 55 }], prompt: 'Hi, start a new thread about tide pools.', timeouts: { replyStartMs: 180000, replyStreamMs: 300000, runQuietMs: 120000 } }, // HARNESS (2026-12-14): Intelligence runtime, the run POST ends in ~1 s while the agent keeps working (tool calls, no text), so run-watch's 8 s quiet cut the take
  // R4: components and surfaces children
  { id: 'gui-surfaces', look: 'b' /* owner trial 2026-12-10: desktop style, core/look.ts */, findingFlow: 'v2' /* owner rollout 2026-12-07, AUTORECORDER §2c */, name: 'Surfaces', videoName: 'Surfaces', docPath: 'generative-ui/components/surfaces', route: 'generative-ui/components/surfaces', ideFile: 'frontend/app/generative-ui/components/surfaces/page.tsx', ideAddedText: ['function ProductRow({ products }: { products: Product[] }) {'], startLine: 1, endLine: 37, extraTabs: [{ filePath: 'frontend/app/generative-ui/components/surfaces/catalog.tsx', startLine: 1, endLine: 42, addedText: '// HARNESS: the Surfaces page imports "./catalog" (shopUI) but never shows it. Copied verbatim from the Catalogs page app/catalog.tsx.' }], prompt: 'Show me two cheap running shoes in the featured products row. Don\'t read any files.' /* 2026-12-23: the agent read our recorder files and printed them in the chat */, waitAfterPromptMs: 8000, timeouts: { replyStartMs: 120000 } },
  { id: 'gui-catalogs', look: 'b', shape: 'doc', findingFlow: 'v2' /* owner run 2 2026-12-08, AUTORECORDER §2c */ /* AUTORECORDER §2b A (owner 2026-12-04) */, name: 'Catalogs', videoName: 'Catalogs', docPath: 'generative-ui/components/catalogs', route: 'generative-ui/components/catalogs', ideFile: 'frontend/app/generative-ui/components/catalogs/catalog.tsx', startLine: 1, endLine: 42, extraTabs: [{ filePath: 'frontend/app/generative-ui/components/catalogs/page.tsx', startLine: 1, endLine: 13 }], prompt: 'Show me two running shoes as product cards in a product grid.', waitAfterPromptMs: 8000, timeouts: { replyStartMs: 120000 } },
  { id: 'gui-standard-catalog', look: 'b', findingFlow: 'v2' /* owner rollout 2026-12-07, AUTORECORDER §2c */, name: 'Standard catalog', videoName: 'StandardCatalog', docPath: 'generative-ui/components/standard-catalog', route: 'generative-ui/components/standard-catalog', ideFile: 'frontend/app/generative-ui/components/standard-catalog/page.tsx', startLine: 13, endLine: 18, extraTabs: [{ filePath: 'backend/main.py', startLine: 5, endLine: 14 }], prompt: 'Show a bar chart of our plan prices: Starter $19, Team $49, Enterprise $99.', waitAfterPromptMs: 8000, timeouts: { replyStartMs: 120000 } },
  { id: 'gui-state-and-actions', look: 'b', shape: 'doc', findingFlow: 'v2' /* owner run 2 2026-12-08, AUTORECORDER §2c */ /* AUTORECORDER §2b A (owner 2026-12-04) */, name: 'State and actions', videoName: 'StateAndActions', docPath: 'generative-ui/components/state-and-actions', route: 'generative-ui/components/state-and-actions', ideFile: 'frontend/app/generative-ui/components/state-and-actions/catalog.tsx', ideAddedText: "// HARNESS: merged into one createGenerativeUI call (the page never shows them together) plus the imports it never shows.", startLine: 1, endLine: 51, extraTabs: [{ filePath: 'frontend/app/generative-ui/components/state-and-actions/page.tsx', startLine: 1, endLine: 38, addedText: '// HARNESS: the Cart type and store are never shown on the page. Minimal stand-in.' }], prompt: 'Show a product card for the Trail Runner shoe, productId tr-1, with an add to cart button.', waitAfterPromptMs: 8000, timeouts: { replyStartMs: 120000 } },
  { id: 'gui-theming', look: 'b' /* owner trial 2026-12-10: desktop style, core/look.ts */, findingFlow: 'v2' /* owner rollout 2026-12-07, AUTORECORDER §2c */, name: 'Theming', videoName: 'Theming', docPath: 'generative-ui/components/theming', route: 'generative-ui/components/theming', ideFile: 'frontend/app/generative-ui/components/theming/page.tsx', startLine: 12, endLine: 19, extraTabs: [{ filePath: 'backend/main.py', startLine: 5, endLine: 14 }], prompt: 'Show a card with a Subscribe button and a short description of the Team plan.', waitAfterPromptMs: 8000, timeouts: { replyStartMs: 120000 } },
  { id: 'gui-transports', look: 'b', shape: 'doc', findingFlow: 'v2' /* owner rollout 2026-12-07, AUTORECORDER §2c */, name: 'Transports', videoName: 'Transports', docPath: 'generative-ui/components/transports', route: 'generative-ui/components/transports', ideFile: 'frontend/app/generative-ui/components/transports/page.tsx', startLine: 1, endLine: 15, prompt: 'Compare the Starter, Team, and Enterprise plans in a table', waitAfterPromptMs: 8000, timeouts: { replyStartMs: 120000 } },
  { id: 'gui-markdown-mode', look: 'b', shape: 'doc', findingFlow: 'v2' /* owner rollout 2026-12-07, AUTORECORDER §2c */, name: 'Markdown mode', videoName: 'MarkdownMode', docPath: 'generative-ui/components/markdown-mode', route: 'generative-ui/components/markdown-mode', ideFile: 'frontend/app/generative-ui/components/markdown-mode/page.tsx', startLine: 1, endLine: 15, prompt: 'Give me a seat estimator with a slider for seats, 29 dollars per seat.', waitAfterPromptMs: 8000, timeouts: { replyStartMs: 120000 } },
  { id: 'gui-from-a2ui', look: 'b', findingFlow: 'v2' /* owner run 2 2026-12-08 retry after shared fixes 026d4cb/394f668, AUTORECORDER §2c */, name: 'Adopt from A2UI', videoName: 'FromA2UI', docPath: 'generative-ui/components/from-a2ui', route: 'generative-ui/components/from-a2ui', ideFile: 'frontend/app/generative-ui/components/from-a2ui/page.tsx', ideAddedText: '// HARNESS: the doc never shows the Airport / Arrow renderers ("Your renderers stay as they are"). Minimal stand-ins.', startLine: 1, endLine: 47, extraTabs: [{ filePath: 'backend/main.py', startLine: 5, endLine: 14 }], prompt: 'Show my flight from SFO to JFK with Airport components and an Arrow between them.', waitAfterPromptMs: 8000, timeouts: { replyStartMs: 120000 } },
  { id: 'clf-css', name: 'CSS Customization', videoName: 'CSSCustomization', docPath: 'custom-look-and-feel/css', route: 'custom-look-and-feel/css', ideFile: 'frontend/app/custom-look-and-feel/css/theme.css', startLine: 1, endLine: 40, extraTabs: [{ filePath: 'frontend/app/custom-look-and-feel/css/page.tsx', startLine: 1, endLine: 25 }], prompt: 'Say hello and give me two tips for writing clear docs.' },
  { id: 'clf-slots', name: 'Slots (Subcomponents)', videoName: 'Slots', docPath: 'custom-look-and-feel/slots', route: 'custom-look-and-feel/slots', ideFile: 'frontend/app/custom-look-and-feel/slots/page.tsx', startLine: 1, endLine: 35, prompt: 'Give me one fun fact about octopuses.' },
  { id: 'clf-markdown', name: 'Markdown Rendering', videoName: 'MarkdownRendering', docPath: 'custom-look-and-feel/markdown', route: 'custom-look-and-feel/markdown', ideFile: 'frontend/app/custom-look-and-feel/markdown/page.tsx', startLine: 1, endLine: 30, prompt: 'Reply in markdown with a level-2 heading "Links" and one link to example.com.' },
  { id: 'clf-headless-ui', name: 'Headless UI', videoName: 'HeadlessUI', docPath: 'custom-look-and-feel/headless-ui', route: 'custom-look-and-feel/headless-ui/complete' /* 2026-12-23: the page's Complete example, the only one that renders tool cards */, /* unvoiced: the "added for this demo" lines are HARNESS + addedText, so each is selected and held (ADDED blocks are only scrolled past) */ ideAddedText: '// HARNESS: imports, ActivityWrapper and the function line added for this demo, not in the doc.', ideFile: 'frontend/app/custom-look-and-feel/headless-ui/complete/message-list.tsx', startLine: 1, endLine: 76, extraTabs: [{ filePath: 'frontend/app/custom-look-and-feel/headless-ui/complete/page.tsx', startLine: 1, endLine: 70, addedText: '// HARNESS: this page file (chat box, layout, weather card) added for this demo, not in the doc.' }, { filePath: 'backend/agents/headless_weather.py', startLine: 1, endLine: 6, addedText: '# HARNESS: weather tool added for this demo, not in the doc.' }, { filePath: 'frontend/app/custom-look-and-feel/headless-ui/message-assistant.tsx', startLine: 1, endLine: 30 }], prompt: 'What is the weather in Tokyo?' },
  { id: 'clf-reasoning-messages', name: 'Reasoning Messages', videoName: 'ReasoningMessages', docPath: 'custom-look-and-feel/reasoning-messages', route: 'custom-look-and-feel/reasoning-messages', ideFile: 'frontend/app/custom-look-and-feel/reasoning-messages/page.tsx', startLine: 1, endLine: 30, prompt: 'Think step by step: what is 17 times 23?', waitAfterPromptMs: 8000, expectUi: expectUiFor('reasoning') },
  // R5: A2UI / JSON Render / Hashbrown / Open Generative UI
  { id: 'a2ui', look: 'b', findingFlow: 'v2' /* owner rollout 2026-12-07, AUTORECORDER §2c */, name: 'A2UI', videoName: 'A2UI', docPath: 'generative-ui/a2ui', route: 'generative-ui/a2ui', ideFile: 'frontend/app/generative-ui/a2ui/page.tsx', startLine: 1, endLine: 17, extraTabs: [{ filePath: 'backend/main.py', startLine: 5, endLine: 14 }], prompt: 'Show me a quick sales KPI dashboard with revenue, deals and win rate.', waitAfterPromptMs: 8000, timeouts: { replyStartMs: 120000 }, expectUi: expectUiFor('a2ui') },
  { id: 'a2ui-dynamic-schema', look: 'b', findingFlow: 'v2' /* owner rollout 2026-12-07, AUTORECORDER §2c */, name: 'A2UI - Dynamic Schema', videoName: 'A2UIDynamicSchema', docPath: 'generative-ui/a2ui/dynamic-schema', route: 'generative-ui/a2ui/dynamic-schema', ideFile: 'frontend/app/generative-ui/a2ui/dynamic-schema/page.tsx', startLine: 29, endLine: 33, extraTabs: [{ filePath: 'backend/agents/a2ui_dynamic.py', startLine: 292, endLine: 295 }], prompt: 'Show me a quick sales KPI dashboard with revenue, deals and win rate.', waitAfterPromptMs: 10000, timeouts: { replyStartMs: 120000 } },
  { id: 'a2ui-fixed-schema', look: 'b', findingFlow: 'v2' /* owner rollout 2026-12-07, AUTORECORDER §2c */, name: 'A2UI - Fixed Schema', videoName: 'A2UIFixedSchema', docPath: 'generative-ui/a2ui/fixed-schema', route: 'generative-ui/a2ui/fixed-schema', ideFile: 'frontend/app/generative-ui/a2ui/fixed-schema/a2ui/definitions.ts', startLine: 49, endLine: 63, extraTabs: [{ filePath: 'backend/agents/a2ui_fixed.py', startLine: 54, endLine: 66 }], prompt: 'Show me a United flight from SFO to JFK for $289.', waitAfterPromptMs: 6000, timeouts: { replyStartMs: 120000 } },
  { id: 'json-render', name: 'JSON Render', videoName: 'JSONRender', docPath: 'generative-ui/json-render', route: 'generative-ui/json-render', ideFile: 'frontend/app/generative-ui/json-render/json-render-renderer.tsx', startLine: 1, endLine: 50, extraTabs: [{ filePath: 'backend/agents/byoc_json_render.py', startLine: 1, endLine: 60 }], prompt: 'Show me total revenue with a bar chart of revenue by region.', waitAfterPromptMs: 6000 },
  { id: 'hashbrown', name: 'Hashbrown', videoName: 'Hashbrown', docPath: 'generative-ui/hashbrown', route: 'generative-ui/hashbrown', ideFile: 'frontend/app/generative-ui/hashbrown/hashbrown-renderer.tsx', startLine: 120, endLine: 190, extraTabs: [{ filePath: 'backend/agents/byoc_hashbrown.py', startLine: 1, endLine: 20 }], prompt: 'Show me a Q4 sales dashboard with a revenue pie chart and a monthly bar chart.', waitAfterPromptMs: 6000 },
  { id: 'open-generative-ui', name: 'Open Generative UI', videoName: 'OpenGenerativeUI', docPath: 'generative-ui/open-generative-ui', route: 'generative-ui/open-generative-ui', ideFile: 'frontend/app/generative-ui/open-generative-ui/page.tsx', startLine: 1, endLine: 46, extraTabs: [{ filePath: 'frontend/app/api/copilotkit-ogui/route.ts', startLine: 1, endLine: 60 }], prompt: 'build me a simple greeting card', waitAfterPromptMs: 15000, timeouts: { replyStartMs: 120000 } },
  // 2026-11-18: new in-content pages (Styling is linked from A2UI, Advanced from Fixed Schema). Appended at the end so earlier clip numbers stay the same.
  { id: 'a2ui-styling', look: 'b', findingFlow: 'v2' /* owner rollout 2026-12-07, AUTORECORDER §2c */, name: 'A2UI - Styling', videoName: 'A2UIStyling', docPath: 'generative-ui/a2ui/styling', route: 'generative-ui/a2ui/styling', ideFile: 'frontend/app/generative-ui/a2ui/styling/a2ui/theme.css', startLine: 4, endLine: 15, extraTabs: [{ filePath: 'backend/agents/a2ui_fixed.py', startLine: 54, endLine: 66 }], prompt: 'Show me a United flight from SFO to JFK for $289.', waitAfterPromptMs: 6000, timeouts: { replyStartMs: 120000 } },
  { id: 'a2ui-advanced', look: 'b', findingFlow: 'v2' /* owner pilot 2026-12-07, AUTORECORDER §2c */, name: 'A2UI - Advanced', videoName: 'A2UIAdvanced', docPath: 'generative-ui/a2ui/advanced', route: 'generative-ui/a2ui/advanced', ideFile: 'frontend/app/generative-ui/a2ui/advanced/page.tsx', startLine: 14, endLine: 18, extraTabs: [{ filePath: 'backend/agents/a2ui_dynamic.py', startLine: 292, endLine: 295 }], prompt: 'Show me a quick sales KPI dashboard with revenue, deals and win rate.', waitAfterPromptMs: 10000, timeouts: { replyStartMs: 120000 } },
  // 2026-12-17 (owner): one doc-only look-B overview clip, not a report row (no assignment.json record): the Standard
  // catalog pages are written for the Built-in Agent; the action walks Standard catalog -> Button (Antigravity) ->
  // Button (Built-in Agent) -> Components and surfaces. Appended at the end so earlier clip numbers stay the same.
  { id: 'stdcat-overview', look: 'b', findingFlow: 'v2', docOnly: true, docOnlyAction: true, docViewDurationMs: 300, name: 'Standard catalog on Antigravity (doc only)', videoName: 'StandardCatalog', docPath: 'generative-ui/components/standard-catalog', route: 'generative-ui/components/standard-catalog', ideFile: 'frontend/app/generative-ui/components/standard-catalog/page.tsx', startLine: 1, endLine: 26, prompt: '' },
]);

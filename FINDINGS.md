# Findings — Antigravity-react
Open doc defects only, for the reachable pages of the Google Antigravity React docs (`.qa/instructions/QA-RULES.md` §5, §9). Numbers are stable IDs (code cites `FINDINGS.md #N`), so gaps are removed findings. Checked against the rendered pages, including their Code tabs, on 2026-11-11.
Stack: `@copilotkit/react-core`/`runtime` 1.93.1 (npm latest, CI 2026-12-21), `@ag-ui/client` 1.0.6, `next` 16.4.5, `react` 19.3.0, `google-antigravity` 0.1.24, `ag-ui-antigravity` 0.2.2, `fastapi` 0.168.1, `uvicorn` 0.57.0, CLI `copilotkit` 4.33.1. Python 3.13.15, Windows 11. Docs: https://docs.copilotkit.ai/google-antigravity (snapshot 2026-11-04, drift-checked 2026-12-13)

## Dev blockers (seen with `npm run dev` and normal use of the page)

### [Components and surfaces](https://docs.copilotkit.ai/google-antigravity/generative-ui/components)
**#42 The page's only setup is an OpenAI/TanStack `BuiltInAgent`; with the existing Antigravity agent ("Do step 3 only") no component renders, the reply is plain text.**
- **Doc:** "Already have CopilotKit running? Do step 3 only … when the provider sends a catalog, the runtime gives that run a `render_ui` tool." The page's actual walkthrough is an OpenAI/TanStack `BuiltInAgent`, not Antigravity.
- **Result:** the Antigravity quickstart agent with the doc's `<CopilotKitProvider … generativeUI={{ ui: standardUI }}>` gets the doc's own prompt "Compare the Starter, Team, and Enterprise plans in a table". No `standardUI` component renders; the latest probe ended with an empty assistant reply after 105 s (earlier runs: a plain Markdown table). Re-checked 2026-11-12 (CI 43178874580) on the doc's own step-2 runtime shape (`[[...slug]]`, GET + POST, harness path `/api/copilotkit-gui`): reply "I don't have plan details…" as plain text, no component.

### [Render agent state in your app](https://docs.copilotkit.ai/google-antigravity/shared-state/rendering-in-app)
**#107 The agent can't add a task to the canvas: the page gives no backend tool that writes `items`.**
- **Doc:** "Ask the agent to add a task called "Write the launch post". A new item appears in the canvas list." The page has frontend code only; the linked Shared State page's agent has one tool of its own, `set_notes`.
- **Result (CI 2026-12-22, runs 51010956871 and 51023008088, CopilotKit 1.93.1, on the Shared State page's agent):** both runs the same: the agent says it added the task and the canvas list doesn't change. It calls its built-in `run_command` (and `set_notes` in the second run), never anything that writes `items`.

### [Dynamic Schema](https://docs.copilotkit.ai/google-antigravity/generative-ui/a2ui/dynamic-schema)
**#72 No dashboard renders; the chat shows "A2UI render error: Cannot read properties of undefined (reading 'map')"; on 2026-11-25 a Markdown KPI table showed under the red render error.**
- **Doc:** Code tab `a2ui_dynamic.py`, `catalog.ts`, `definitions.ts`, `page.tsx`, `renderers.tsx`, `route.ts` (harness frontend files identical to the tabs).
- **Error:** `A2UI render error: Cannot read properties of undefined (reading 'map')` (same as LangGraph React).
- **Likely cause (tested only against the library offline, not in a run):** `npm install zod` gives Zod 4 today (4.6.7), while `@a2ui/web_core` 0.15.0 is built on Zod 3 (3.25.76). Its `PayloadValidator` reads `error.errors`, which Zod 4 doesn't have (only `error.issues`), so a prop that fails validation (e.g. a `{ path }` binding where the schema says string) throws "Cannot read properties of undefined (reading 'map')". The same input with Zod 3 schemas gives a normal validation message, so the component would still be rejected. The catalog's props are also missing from the component schemas built from a Zod 4 catalog.

### [Fixed Schema](https://docs.copilotkit.ai/google-antigravity/generative-ui/a2ui/fixed-schema)
**#73 The flight card renders but stays empty: no airline, airports or price, only "Flight Details" and the Book button.**
- **Doc:** Code tab `a2ui_fixed.py`, `flight_schema.json`, `catalog.ts`, `definitions.ts`, `renderers.tsx`, `route.ts` (harness frontend files identical to the tabs).
- **Result:** the agent says "Here is the United flight from SFO to JFK for $289." and the card renders empty. Re-checked 2026-11-12: card shows only "Flight Details", "1-stop · economy", blank TOTAL and "Book flight".
- **Likely cause (tested only against the library offline, not in a run):** `npm install zod` gives Zod 4 today (4.6.7), while `@a2ui/web_core` 0.15.0 is built on Zod 3 (3.25.76). Its binder can't read a Zod 4 props schema and treats the whole component as static, so the `{ path }` bindings are never resolved; with a Zod 3 schema they are.

### [Surfaces](https://docs.copilotkit.ai/google-antigravity/generative-ui/components/surfaces)
**#87 The agent never fills the featured surface: the row keeps its fallback.**
- **Doc:** `<GenerativeUISurface id="featured" ui={shopUI} ... fallback={<ProductRow products={products} />} />`, with the quickstart's Antigravity agent (`model="gemini-2.5-flash"`; the page gives no Antigravity agent setup of its own).
- **Result (CI 2026-12-06, run 47693647039):** the featured row keeps the fallback items (Classic Tee, Canvas Tote). The agent calls `render_ui` once (the browser logs "called the tool render_ui, and no renderer is registered for it"), plus built-in `run_command` ×11 and `view_file` ×2, and replies with a long file listing; no run error. Earlier (CI 2026-11-29) the run ended with `AntigravityExecutionError ... Error 400, Message: Multimodal function responses are not supported for this model., Status: INVALID_ARGUMENT` (the doc's `gemini-2.5-flash` answered, no model fallback). CopilotKit 1.90.2, take and 4/4 probes; the same 400 as #89. Before that (2026-11-12 to 11-27) the run reached `render_ui` with "no renderer is registered for it" and nothing rendered.
- **2026-12-15/16 (2 CI runs agree):** the run now ends in an error card, `AntigravityExecutionError: Cannot view file .../surfaces/catalog.ts which does not exist`: the agent looks for the `./catalog` module the page imports but never shows (#88); the row keeps its fallback.
- **CI 2026-12-21 (run 50748908490, CopilotKit 1.93.1):** no error card: the agent calls `run_command` and `render_ui`, the run finishes, nothing renders and there is no reply; the row keeps its fallback.

### [Catalogs](https://docs.copilotkit.ai/google-antigravity/generative-ui/components/catalogs)
**#89 No Antigravity agent setup on the page (same as Components and surfaces); with the existing Antigravity agent no catalog component renders.**
- **Doc:** `createGenerativeUI({ id: "acme/shop@1", components: { ProductGrid, ProductCard } })` + `<CopilotKitProvider runtimeUrl="/api/copilotkit" generativeUI={{ ui: shopUI }}>`.
- **Result:** the agent calls `generate_image` instead of `render_ui`, then the run fails: `AntigravityExecutionError ... Error 400, Message: Multimodal function responses are not supported for this model., Status: INVALID_ARGUMENT`. No ProductGrid/ProductCard, empty assistant bubble. Seen in two CI takes of 2026-11-16 (CopilotKit 1.88.0); a third take that day failed with "Model produced invalid output" instead, same empty result; before that (2026-11-12) the run reached `render_ui` with "no renderer is registered".

### [Standard catalog](https://docs.copilotkit.ai/google-antigravity/generative-ui/components/standard-catalog)
**#90 No standard component renders: a table request gets a text reply, a bar chart request gets an empty one.**
- **Doc:** `<CopilotKitProvider runtimeUrl="/api/copilotkit" generativeUI={{ ui: standardUI }}>`. "You want the agent to answer with tables, charts, and forms today".
- **Result (CI 2026-12-22, run 51057738024, CopilotKit 1.93.1):** "Show a bar chart of our plan prices: Starter $19, Team $49, Enterprise $99." The agent calls `run_command`, `generate_image`, then `render_ui`; the run finishes and nothing renders: no chart, empty reply. Why is not known.
- **Earlier, table prompt:** "Compare the Starter, Team, and Enterprise plans in a table" gets a text-only reply (a Markdown table, again in CI 51054421613 on 2026-12-22 with the plan prices in the prompt, or in CI 45355942540 a plain-text refusal), no standard Table/Card. CI 2026-12-06: the agent never calls `render_ui` (only `run_command`/`search_web`), reply is a text table. Same on the doc's own runtime shape (re-checked 2026-11-12).

### [State and actions](https://docs.copilotkit.ai/google-antigravity/generative-ui/components/state-and-actions)
**#91 No product card renders: the page has no Antigravity agent setup (same as Components and surfaces), and the existing agent never renders the card.**
- **Doc:** `shopUI` with `state: { cart: cartSchema }`, `bind: { inCart }`, `functions: { addToCart }` + `useGenerativeUIState` / `useGenerativeUIFunction`.
- **Result:** no ProductCard ever shows up; every run ends in an empty reply or an "Agent run failed" toast (3 probes 2026-11-13). Same on the doc's own runtime shape (re-checked 2026-11-12).

### [Theming](https://docs.copilotkit.ai/google-antigravity/generative-ui/components/theming)
**#94 Nothing renders, so the theme can't be seen.**
- **Doc:** `generativeUI={{ ui: standardUI, theme: { "--a2ui-color-accent": "#d97706", ... } }}`.
- **Result:** empty reply, no component. CI 2026-12-21 (run 50748908490): `render_ui` is called, the run finishes, nothing renders. The browser's "no renderer is registered" warning is not the cause: it also shows for tools that work (`set_notes`, `change_background`, `create_view`). Same on the doc's own runtime shape (re-checked 2026-11-12).

### [Transports](https://docs.copilotkit.ai/google-antigravity/generative-ui/components/transports)
**#95 No Antigravity agent setup on the page (only LangChain `CopilotKitMiddleware`); with the Antigravity agent no UI renders.**
- **Doc:** "Your agent must use the tools and the context entries of the run. The built-in agent does this. For a LangChain Python agent, add CopilotKitMiddleware." (said "LangGraph" until 2026-12-04)
- **Result:** with the Antigravity agent no generated UI ever shows up; the agent answers with a plain Markdown table (probes 2026-11-13) or the run fails with an "Agent run failed" toast (CI 2026-11-12). CI 2026-12-06: the agent never calls `render_ui`, reply is a text table. Same on the doc's own runtime shape (re-checked 2026-11-12).

### [Markdown mode](https://docs.copilotkit.ai/google-antigravity/generative-ui/components/markdown-mode)
**#97 No generated UI; the page doesn't say how to pass the context to an Antigravity agent.**
- **Doc:** `generativeUI={{ ui: standardUI, transport: "markdown" }}`; "Any other agent needs one thing: put the run's context entries into its system prompt."
- **Result:** no a2ui block or surface ever shows up (3/3 probes 2026-11-13): the reply is empty, the run fails ("Agent run failed", CI 2026-11-12), or the agent writes `index.html`/`style.css`/`script.js` instead. CI 2026-12-06: `run_command` ×8, then `Model produced invalid output`. Same on the doc's own runtime shape (re-checked 2026-11-12).

### [Adopt from A2UI](https://docs.copilotkit.ai/google-antigravity/generative-ui/components/from-a2ui)
**#99 No Airport/Arrow UI renders: the run finishes and nothing shows.**
- **Doc:** `createGenerativeUI({ id: "acme/flights@1", extends: [standardUI], components: { Airport, Arrow } })` + `generativeUI={{ ui: appUI }}`.
- **Result (CI 2026-12-21, run 50748908490, CopilotKit 1.93.1):** the agent calls `render_ui`, the run finishes with no error, and nothing renders: no Airport/Arrow UI, empty reply. Why it doesn't render is not known.
- **Earlier runs differed:** an empty reply or a failed run (3 probes 2026-11-13). CI 2026-12-06: `render_ui` never called; the agent ran `run_command`/`view_file` and the run died with `AntigravityExecutionError ... /srv/agents/w1/src/App.tsx is not a valid artifact path`. Same on the doc's own runtime shape (re-checked 2026-11-12).

### [A2UI](https://docs.copilotkit.ai/google-antigravity/generative-ui/a2ui)
**#103 No dashboard renders; the run ends in an error (the error differs by run).**
- **Doc:** "The frontend renders that schema as cards, rows, columns, badges, and price tags from a catalog of components"; catalog and agent come from the linked Dynamic Schema page.
- **Result (CI 2026-12-21, run 50748908490, CopilotKit 1.93.1):** "Show me a quick sales KPI dashboard with revenue, deals and win rate." calls `render_a2ui`, then the render error shows, and the agent says "Here's a quick sales KPI dashboard…".
- **Result (CI 2026-12-22, run 51010956871, CopilotKit 1.93.1):** same prompt, no dashboard; the run fails with `AntigravityExecutionError: The model produced an invalid tool call` (`invalid_args`, `/srv/agents/w1/vite.config.ts is not a valid artifact path`).
- **Likely cause (tested only against the library offline, not in a run):** `npm install zod` gives Zod 4 today (4.6.7), while `@a2ui/web_core` 0.15.0 is built on Zod 3 (3.25.76). Its `PayloadValidator` reads `error.errors`, which Zod 4 doesn't have (only `error.issues`), so a prop that fails validation (e.g. a `{ path }` binding where the schema says string) throws "Cannot read properties of undefined (reading 'map')". The same input with Zod 3 schemas gives a normal validation message, so the component would still be rejected. The catalog's props are also missing from the component schemas built from a Zod 4 catalog.
- **Earlier runs (November) also never gave a dashboard:** they ended in "Couldn't generate the UI" (e.g. "Component type 'VStack' is not in the catalog"), "can't render, multiple render_a2ui calls" plus a JSON dump, or a failed run; in CI 45355942540 (2026-11-24) "A2UI render error: Cannot read properties of undefined (reading 'map')". Failed in CI 45142119181 too. Failed in CI 45067972847 and 45137739455 and in 2 local probes (2026-11-23).

### [Styling](https://docs.copilotkit.ai/google-antigravity/generative-ui/a2ui/styling) (in-content, linked from A2UI)
**#104 The themed flight card renders empty: no airline, airports or price, so there is nothing styled to see.**
- **Doc:** `src/a2ui/theme.css` with `.a2ui-surface` custom properties, imported in `layout.tsx`, on the Fixed Schema setup.
- **Result:** "Show me a United flight from SFO to JFK for $289." gives a "Flight Details" card with blank fields (same cause as #73). CI 45067972847.
- **Likely cause (tested only against the library offline, not in a run):** the Zod 4 binding problem described in #73.

### [Advanced](https://docs.copilotkit.ai/google-antigravity/generative-ui/a2ui/advanced) (in-content, linked from Fixed Schema)
**#105 No dashboard renders; the chat shows "A2UI render error: Cannot read properties of undefined (reading 'map')".**
- **Doc:** `A2UIProgress` passed as `loadingComponent` in the provider's `a2ui` prop, on the Dynamic Schema setup. "Ask the agent for a sales dashboard. Your loader shows while the surface builds, then the dashboard replaces it." With a catalog: `a2ui={{ catalog: myCatalog, loadingComponent: A2UIProgress }}`; the `myCatalog` import is on the page (`onAction` snippet, `./a2ui/catalog`), the catalog files are on the Dynamic Schema page.
- **Error:** `A2UI render error: Cannot read properties of undefined (reading 'map')` / "Unable to display this surface" (same as #72). CI 45067972847.
- **Likely cause (tested only against the library offline, not in a run):** the Zod 4 validation problem described in #72.

## Minor notes
- #61 [Reasoning Messages](https://docs.copilotkit.ai/google-antigravity/custom-look-and-feel/reasoning-messages): now working (CI 2026-12-21 run 50748908490 and 2026-12-22 run 51010956871): the thinking card shows above the answer. The page names only `gpt-6-luna`, never a Gemini model or setting that gives reasoning, and `reasoning.py` imports `REASONING_MODEL, build` from `agents._common`, which is not shown. It varied by run before (answer only on 2026-12-17 and 2026-12-18).
- #64 [Reasoning](https://docs.copilotkit.ai/google-antigravity/generative-ui/reasoning): now working (CI 2026-12-14, 2 runs): the reasoning block renders with thinking on. The page names no Gemini model and `reasoning.py` imports `REASONING_MODEL, build` from `agents._common`, which is not shown on the page. Also, `page.tsx` imports `useReasoningCustomSuggestions`, which is only in the linked source.
- #80 [Render agent state in your app](https://docs.copilotkit.ai/google-antigravity/shared-state/rendering-in-app): the backend comes from the linked Shared State page (`experimental_app_state`); this page shows only the frontend.
- #49 [Sub-Agents](https://docs.copilotkit.ai/google-antigravity/multi-agent/subagents): the install step leaves out `httpx`, which `subagents.py` imports (`ModuleNotFoundError: No module named 'httpx'` since google-genai 3); `pip install httpx` fixes it.
- #63 [Voice](https://docs.copilotkit.ai/google-antigravity/voice): `page.tsx` imports `./voice-chat`, which is only in the linked source; the page says to render `CopilotChat` in its place, and the route's `/voice` agent is never shown (any agent works).
- **#71 [A2UI](https://docs.copilotkit.ai/google-antigravity/generative-ui/a2ui):** the overview shows fragments only; `myCatalog` and the agent come from the linked Dynamic Schema page, whose failure is reported on its own row.
- #1 Quickstart: `main.py` reads `os.environ["GEMINI_API_KEY"]` but nothing loads the `.env` the page creates (no `load_dotenv`, start command has no `--env-file`): `KeyError: 'GEMINI_API_KEY'` on start. Harness starts it with `uv run --env-file .env`.
- #2 Quickstart: `npx copilotkit@latest init --framework antigravity` fails on CLI 4.33.1 with `Unsupported framework "antigravity"`. The page's callout anticipates this.
- #3 `/google-antigravity` serves the same content as `/google-antigravity/quickstart` (byte-identical `.md`).
- #4 Quickstart: `workspaces=["/srv/agents/w1"]` is a Unix path. On Windows it silently creates `C:\srv\agents\w1` at the drive root, and the page says nothing about Windows.
- #5 Quickstart: the `route.ts` snippet exports only `POST`, so the browser's `GET /api/copilotkit/info` 404s on every load, while the page's own file list names `src/app/api/copilotkit/[[...slug]]/route.ts`.
- #7 Frontend Tools: the "Tell the model when to call it" snippet is `gen_ui_tool_based.py`, a chart prompt (`render_bar_chart`/`render_pie_chart`), not anything about `change_background`.
- #8 Frontend Tools: that snippet starts with `from agents._common import build`; `_common.py` is not shown on the page (`ModuleNotFoundError: No module named 'agents'`).
- #9 Frontend Tools: the Code tab `page.tsx` imports `./background` and `./suggestions`, which are only in the linked source.
- #10 Frontend Tools: step 1 says the tool is "registered with `useComponent`", but the code uses `useFrontendTool`.
- #11 Frontend Tools: `zod` is in no install command (present only transitively).
- #12 HITL: the Code tab `route.ts` maps `hitl-in-chat` (and every demo agent) to `${AGENT_URL}/<name>` on a Python `agent_server` whose mounting/registry the page never shows; `hitl.py` itself builds on `agents._common` (#14).
- #13 HITL: LangGraph text on an Antigravity page: "With an interrupt, your agent code enforces the pause, for example with LangGraph's interrupt()" and the table row "LangGraph interrupt() or Mastra suspend()", against the page's own `experimental_interrupt()` step.
- #14 HITL: `hitl.py` imports `build` from `agents._common`, which is not shown on the page (as #8).
- #15 HITL: the second snippet ("fed a static list of candidate slots") repeats the whole import block when only `DEFAULT_SLOTS` is new.
- #16 HITL: the install step is `pip install ag-ui-antigravity google-antigravity`, while the quickstart uses `uv add`.
- #17 HITL: the `ask_question` callout says a parked turn "would wait forever" and that the tool is off "in this showcase". `AntigravityAgent` defaults to `enable_ask_question=True` and the quickstart `main.py` doesn't disable it.
- #18 HITL: `experimental_interrupt()` is shown inside `schedule_meeting`, but registering that tool on the agent (`AntigravityAgent(tools=[...])`) isn't.
- #24 Shared State: `shared_state.py` calls `build(...)` (from `agents._common`, see #8), and the `set_notes` snippet uses `experimental_get_state`/`experimental_set_state` without importing them (they come from `ag_ui_antigravity`). With the harness supplying both, read and write work.
- #25 Shared State: the frontend is only fragments of `shared-state-read-write/page.tsx` (no Code tab). `Preferences`, `RWAgentState`, `notes`, the imports and the component body are never shown; `NotesCard` uses `Card`/`Button`/`CardHeader` from an unshown UI kit; agent `shared-state-read-write` is registered nowhere on the page.
- #27 [Sub-Agents](https://docs.copilotkit.ai/google-antigravity/multi-agent/subagents): `subagents.py` imports `MODEL, aimock_headers, api_key, gemini_base_url` and `build` from `agents._common` (not shown on the page) (`ModuleNotFoundError: No module named 'agents'` as published). `aimock_headers` is CopilotKit's test-mock plumbing shown as user code. With the showcase's `_common.py` (harness), the supervisor delegates research → writing → critique.
- #33 [WebMCP](https://docs.copilotkit.ai/google-antigravity/webmcp): `searchOrders(status)` is called but defined in neither `OrderSearch.tsx` nor the `webmcp.ts` tab. The second snippet imports `@copilotkit/core`, which no install step adds. With a harness `searchOrders` stub, both snippets work on Chromium 156. The `webmcp: false` snippet ("Expose every tool"; rewritten 2026-12-09 as a bare `useFrontendTool` call) likewise calls `deleteOrder(orderId)`, defined nowhere on the page. Page rewritten 2026-12-09: `OrderSearch.tsx` and `webmcp.ts` now use `webmcp: true` instead of annotations; same gaps.
- #36 [Tool Rendering](https://docs.copilotkit.ai/google-antigravity/generative-ui/tool-rendering) (level 4, cosmetic): a code comment still says "get_stock_price, roll_dice" while the tool is `roll_d20` (the prose now says `roll_d20`); `tool_rendering.py` builds on `agents._common` (not shown on the page).
- #40 Quickstart / every page: the quickstart's `AntigravityAgent(...)` leaves all built-in tools on (web search, file and shell work, artifacts); only the HITL callout mentions `CapabilitiesConfig(enabled_tools=[BuiltinTools.FINISH])`. Seen on Windows: a run called `search_web`, wrote an artifact outside the allowed directory and died with `RUN_ERROR AntigravityExecutionError: … is not a valid artifact path`.
- #41 Components and surfaces: `import { standardUI } from "@copilotkit/react-core/v2/generative-ui"` fails with `Module not found: Can't resolve 'maplibre-gl'` (optional peer dependency); the React install line doesn't add it (the optional-libraries install note is in the Angular and Vue tabs only). Harness installs `maplibre-gl`.
- #44 MCP Apps "with Intelligence" example uses `BuiltInAgent({ model: "openai/gpt-6-luna" })`, not an Antigravity agent.
- #45 [A2UI](https://docs.copilotkit.ai/google-antigravity/generative-ui/a2ui): `from copilotkit import a2ui` needs the Python `copilotkit` package, which no Antigravity install step adds; `myCatalog` and the runtime example's `myAgent` are undefined.
- #47 HITL overview vs. useInterrupt/Headless: the overview tells Antigravity users to pause a server tool with `experimental_interrupt()`, while the useInterrupt and Headless Interrupts pages say "Not available for Google Antigravity yet" ("Google Antigravity doesn't have it yet").
- #52 CopilotChat: Code tab `page.tsx` imports `useAgenticChatSuggestions` from `./suggestions`, which is only in the linked source.
- #53 CopilotSidebar: Code tab `page.tsx` imports `MainContent` from `./main-content` and `Suggestions` from `./suggestions-mount`; both are only in the linked source.
- #54 CopilotPopup: same as #53 (`./main-content`, `./suggestions-mount` only in the linked source).
- #55 Open, close, and feedback: `analytics.track("feedback", …)` in the feedback snippet, never defined or imported.
- #56 CSS Customization: the CSS Variables snippet imports `CopilotKitCSSProperties` from `@copilotkit/react-ui` (v1), which the quickstart never installs; the rest of the page is v2.
- #57 CSS Customization: the Custom Icons snippet uses undefined `YourOpenIconComponent` / `YourCloseIconComponent`.
- #59 Slots (Subcomponents): the "Two levels" snippet uses `CustomToolbar` and `CustomCopyButton`, defined nowhere (the Code tab's `slot-wrappers.tsx` defines the other custom slots).
- #60 Headless UI: snippets are fragments: `useAgent({ agentId: "headless-simple" })` is registered in no route (the Code tab is the headless-complete demo), no `Avatar` import, `AttachmentChip` never defined; the `console.error` label says `langgraph-python:headless-simple`.
- #62 Multimodal Attachments: Quick start uses the `agentId="my-agent"` placeholder with no note to swap in your own agent id; the snippet is a bare JSX fragment.
- #67 Threads Drawer: the page shows no runtime code for the Intelligence connection it needs (only a signup link).
- #69 Headless Threads: `server.ts` uses `agent` and calls `verifyAppSession`, neither defined nor imported, and shows no route handler.
- #74 JSON Render: no install command; `@json-render/react` and `@json-render/core` 0.18.0 (with Zod 4) are named only in prose.
- #75 Hashbrown: `@hashbrownai/core` / `@hashbrownai/react` are beta (0.5.0-beta.4).
- #78 Components as Tools: `gen_ui_tool_based.py` imports `build` from `agents._common` (not shown on the page).
- #79 Render agent state in your app: the page relies on an agent named "default"; the Antigravity quickstart registers `antigravity_agent`.
- #81 Agent Read-Only Context: `app_context.py` imports `build` from `agents._common` (not shown on the page).
- #82 Agent Read-Only Context: Code tab `page.tsx` imports `./demo-layout` and `./suggestions`, which are only in the linked source.
- #83 Agent Read-Only Context: the text says "Python LangChain agents need CopilotKitMiddleware to add the entries, and ADK agents need an instruction provider", with no line for Antigravity, while the page's own step uses `get_app_context()`.
- #84 Governed Action Approval UI: the useInterrupt path needs a backend that raises an interrupt with `metadata.action`; no Antigravity backend code is shown.
- #86 Governed Action Approval UI: generic page with no Antigravity-specific code (no Code tab).
- #88 Surfaces: `Product`, `ProductRow` and `./catalog` are used but never shown.
- #92 State and actions: the page shows two different `app/catalog.tsx` and never the combined file; `Cart` is never defined.
- #96 Transports: only built-in / LangChain Python agent guidance on an Antigravity page (see #95).
- #98 Markdown mode: only built-in / LangChain Python agent guidance (see #97).
- #100 Adopt from A2UI: `Airport` and `Arrow` React components are never shown (only the A2UI "Before" definitions).
- #101 Components as Tools: Code tab `page.tsx` imports `PieChart`/`pieChartPropsSchema` from `./pie-chart` and `useSuggestions` from `./suggestions`; both are only in the linked source (the tabs are `gen_ui_tool_based.py`, `page.tsx`, `bar-chart.tsx`, `route.ts`).
- #106 Stale links (drift 2026-12-02): Sub-Agents, Shared State, Render agent state in your app and Agent Read-Only Context link `/google-antigravity/shared-state/streaming`, a removed page that now redirects to Shared State.

## Build-only (`tsc` / `next build`; `npm run dev` runs fine)

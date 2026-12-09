# heap-ntg1: Google Antigravity + react

<!-- GENERATED from registry.json by 2-shared/qa-kit/registry.py. Do not edit: change the registry entry. -->

Docs QA harness for CopilotKit + Google Antigravity (react): https://docs.copilotkit.ai/google-antigravity. One route per doc page, doc code verbatim, one clip per page. The goal is to show doc defects; fixes that hide one are banned. Overview: [README.md](README.md).

## Rules

`.qa/` is the vendored copy of the shared tooling and rules (written by the sync script; never edit it here). Only the core is always loaded; open the pack for the job at hand.

@.qa/rules/CORE.md

- Building or changing a page, probing, findings: [.qa/rules/packs/build.md](.qa/rules/packs/build.md)
- Recorder actions, evidence, Notepad note: [.qa/rules/packs/clip.md](.qa/rules/packs/clip.md)
- Narration: [.qa/rules/packs/voice.md](.qa/rules/packs/voice.md)
- Doc drift and versions: [.qa/rules/packs/drift.md](.qa/rules/packs/drift.md)
- Report rows: [.qa/rules/packs/report.md](.qa/rules/packs/report.md)
- Reviewing clips: [.qa/rules/packs/review.md](.qa/rules/packs/review.md)

## This repo

- GitHub: `umarkamran08/heap-ntg1` (branch `main`).
- Ports (never 3000 / 8000):
  - **3040**: frontend (Next.js; runtime at /api/copilotkit)
  - **8040**: quickstart agent (main.py)
  - **8041**: experimental_interrupt agent
  - **8042**: shared-state agent
  - **8043**: sub-agents supervisor
  - **8044**: tool-rendering agent
  - **8045**: state-rendering agent
  - **8049**: Gemini key/model pool
  - **8060**: declarative gen-UI agents (r5_main.py)
  - **8061**: tool-based + app-context agents (r6_main.py)
- Keys: `GEMINI_API_KEY`, `GEMINI_POOL_KEYS`, `OPENAI_API_KEY`, `CPK_INTELLIGENCE_API_KEY`. Names in `.env.example`; values in gitignored env files locally and GitHub secrets in CI. Never print or commit them.
- Env files: `backend/.env` (`GEMINI_API_KEY`; the SDK ignores `GOOGLE_API_KEY`), `frontend/.env.local` (`AGENT_URL`).
- The backend never loads the doc's `.env` (FINDINGS #1), so `start-all.sh` uses `uv run --env-file .env`; the finding stands.
- `reference/` is upstream code, read-only (`reference/starter/`, `reference/showcase/`).
- The Next dev overlay from `Date.now()` in `CopilotKitProvider` (FINDINGS #4) is a doc finding: never hidden.
- Report rows use the team doc's older Antigravity `status` style (`assignment.json` `report.style`).
- Start everything: `bash start-all.sh`. Recorder: `autorecorder/` (`npm run record -- --pages=<id>`, `doctor`); `autorecorder/core/` is generated, never edited here.
- `assignment.json` is the single record per page: status, findings, clip and Loom link, and for a finding clip its doc evidence, Notepad note and level (`finding`).

/**
 * CLI recordings: none for Antigravity + React.
 *
 * The Quickstart gives `npx copilotkit@latest init --framework antigravity` (React docs only). Checked 2026-12-21
 * on CLI 5.1.0 (and 4.33.1 before): it stops with `Unsupported framework "antigravity"` and exit code 1, before
 * any sign-in (FINDINGS.md #2). The page's callout says the CLI may not list Antigravity yet and gives the
 * starter to copy instead, so the page itself stays as reported.
 * The owner decided on 2026-12-21 not to film CLI demos.
 * The exports stay because cli-capture.ts, cli-render.ts and core/doctor.ts import them.
 */
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type DistributionConfig } from '../core/cli/distribute';
import { defineCliFlows, defineCliVideos } from '../core/cli/flow';

/** Unused: no flow here scaffolds an app to copy. */
export const CLI_DISTRIBUTION: DistributionConfig = {
  source: join(tmpdir(), 'antigravity-cli-unused'),
  targets: [],
  exclude: ['node_modules', '.next', '.git', '.turbo'],
  envFiles: [],
};

export const CLI_FLOWS = defineCliFlows([]);

export const REMEDIATED_FLOWS = new Set<string>([]);

export const PROVES_BROKEN = new Set<string>([]);

export const CLI_VIDEOS = defineCliVideos([]);

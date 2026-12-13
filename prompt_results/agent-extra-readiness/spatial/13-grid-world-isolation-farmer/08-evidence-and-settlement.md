# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that isolation holds, or is it only asserted in tests?

## What the source supports (no probe run)

Under `_rerun/RULES.md` this batch is source-only; no two-session smoke run or test was executed. Runtime behavior is **not re-probed**.

- The agent can observe its own world's checksum and cache telemetry: `get_grid_status.liveChecksum`, `cache.scope/version/bumps` (`src/farmbench/tools/registry/grid.ts:99-104`) and the dispatcher status `spatial.checksum/scopes` (`src/farmbench/runner/dispatcher.ts:1466-1467`).
- That evidence is sufficient to see that checksums differ between sessions and that a cache bumps. It is **not** sufficient to attribute a statistic to a session:
  - `get_grid_status` reads `lastGridTickStats()` with no world, i.e. the module-global `lastStats` written by the most recent tick of *any* session (`grid-tick.ts:287-291`, `1358`; `tools/registry/grid.ts:104-120`);
  - the status payload's `spatial.scopes` is `liveRollupCacheStats()`, which lists **all** live caches (`session-commit.ts:49-58`, `rollup-cache.ts:241-256`);
  - `cache.scope` is process-order dependent (`rollup-cache.ts:57-70`).
- No settlement path reads grid rasters, so isolation errors would not move NAV; the observable consequence is telemetry only.

## Verdict

**Partial.** Isolation of state is provable by construction and partly observable; isolation of *reported evidence* is not, because the tool mixes global stats and all-scope cache listings into a per-session view. A seeded year would show checksums, not attribution.

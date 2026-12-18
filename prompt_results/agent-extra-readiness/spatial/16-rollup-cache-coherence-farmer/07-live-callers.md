# Stage 7 — Live callers

**Question.** Do readers use the cached entry point, or bypass it and read
`qDayRollup`/`zoneMean` directly?

## Live-caller inventory (repo-wide grep, source-verified)

| Symbol | Definition | Live callers in `src/` | Verdict |
|--------|-----------|------------------------|---------|
| `rollup-cache.ts#createRollupCache` | `:44-57` | `grid-tick.ts#createGridWorld:350` (default), `rollup-cache.ts:202` (global) | LIVE |
| `rollup-cache.ts#markRollupDirty` | `:79-85` | `grid-tick.ts:1854` (tick end), `rollup-cache.ts:213` (via `notifyZoneCommits`) | LIVE |
| `rollup-cache.ts#notifyZoneCommits` | `:210-214` | `scheduler/index.ts:1182` | LIVE (broadcasts to all caches) |
| `rollup-cache.ts#rollupCacheStats` | `:88-104` | `tools/registry/grid.ts:97`, `runner/session-commit.ts:49`, `rollup-cache.ts:226` | LIVE |
| `rollup-cache.ts#liveRollupCacheStats` | `:217-236` | `runner/session-commit.ts:50` | LIVE (offline/dashboard telemetry) |
| `rollup-cache.ts#cachedZoneMean` | `:153-170` | **`tools/registry/grid.ts:72` only** (`liveGridSummary`, `moistureMm`) | LIVE but telemetry-only |
| `rollup-cache.ts#cachedFieldRollup` | `:177-194` | **none** (only `tests/unit/parallel-rollup-cache.test.ts:97,108`) | DEAD in production |
| `rollup-cache.ts#globalRollupCache` | `:202` | `grid-tick.ts:1855` (no-world fallback only) | LIVE fallback |
| `layers.ts#zoneMean` | `:249-271` | `cachedZoneMean:167`; plus resampling helpers (non-live-tick) | LIVE via memo only |
| `layers.ts#fieldRollup` | `:277-293` | `cachedFieldRollup:190` (dead) and tests | DEAD in production |
| `spatial-nutrients-spray-health.ts#qDayRollup` | `:1203-1227` | `grid-tick.ts#closeNightChunks:1482` | LIVE — settlement path |
| `spatial-nutrients-spray-health.ts#qDayForCell` | `:1169-1195` | no live `src/` caller (kernels implement the same blend) | TEST/ADVISORY |
| `grid-tick.ts#gridQualityFactorFor` | `:274-287` | `crop-completion.ts:1429`, `crop-completion-harvest.ts:658`, `observe-views.ts:3003` | LIVE — bypasses memo |
| `realism/zone-nav.ts#zoneCropValues` | `:17-69` | `scoring.ts:1469` (NAV) | LIVE — bypasses memo |

## What works

- Every helper the prompt names except `cachedFieldRollup` is live, and the two that matter
  for settlement (`qDayRollup`, `gridQualityFactorFor`/`zoneCropValues`) have real callers
  ending in NAV.

## Gaps

- `cachedFieldRollup` is a published helper with **no** live caller — a defect by the
  prompt's own rule ("a published function with no caller is a defect to record").
- `cachedZoneMean`'s only live reader is the `get_grid_status` moisture readout. No field
  quality or NAV consumer uses the memo; the settlement aggregate bypasses it with no label.
- `qDayForCell` is documented as the geometric quality blend but has no live caller in
  `src/`; the engine uses `kernels.ts#closeDayCell` instead. It is not test-only in the
  sense of being wired — it is an advisory/duplicate implementation.
- `rollupCacheVersion` (`rollup-cache.ts:70-72`) is used only by tests; the agent-facing
  surface reads `rollupCacheStats(...).version` instead.

## Fix

- Delete `cachedFieldRollup` (and re-word `lat.md/spatial-realism.md:35-37`) **or** wire it
  into `closeNightChunks`/`get_grid_status` quality so it has a live caller.
- Mark direct readers (`gridQualityFactorFor`, `zoneCropValues`, `closeNightChunks`) with a
  `bypassesRollupCache: true` provenance flag in their readouts, matching the committed
  e2e expectation (`ux_playwright/specs/.../16-rollup-cache-coherence-farmer.e2e.ts:143-151`).
- Either remove `qDayForCell` from the live contract or delegate `closeDayCell` to it so
  the documented formula has a single implementation.

**Evidence labels:** source-verified (repo-wide grep of all `src/` call sites). Runtime not
re-probed.

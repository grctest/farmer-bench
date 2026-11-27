# Stage 7 — Live callers

## Question

Find live callers of `qDayRollup`, `zoneCropValues` and `rollupZoneScalars`; are any reached from a tick or scoring path, or only from tests? Include the other named helpers.

## Intended contract (docs)

`lat.md/spatial-internals.md`, `lat.md/spatial-realism.md`, `lat.md/engine-support.md` and `lat.md/scoring.md` present these helpers as load-bearing parts of the realism/spatial path; `lat.md/design-decisions.md#Resource discipline` presents `createRollupCache` as a live bounded memo.

## Caller census (grep across `src/` and `tests/`, seed-1 runtime confirmation)

| Helper | Definition | Live production caller | Verdict |
|---|---|---|---|
| `qDayForCell` | `spatial-nutrients-spray-health.ts:1113` | **none** (tests only: `tests/unit/engine/spatial-nutrients-spray-health.test.ts:32,398,480`) | Dead/duplicate of `closeDayCell` |
| `qDayRollup` | `spatial-nutrients-spray-health.ts:1147` | `grid-tick.ts:652` ← `closeNightChunks:541` ← `applyGridTickToState:727` ← `agronomy.ts:1448` (tick) | Reached syntactically, **skipped for zoned fields** by `isCroppedField` (0/365 nights) and diagnostic-only when reached |
| `zoneCropValues` | `realism/zone-nav.ts:19` | `scoring.ts:719` ← `cropAssetValues:713` ← `defaultPricers.cropValues:88` ← `computeNav:355` ← `scoreFarmRun:610,614` | Live scoring path, but returns `null` for tool-planted zones |
| `rollupZoneScalars` | `field-zones.ts:245` | `describeFieldZones:477` only; `describeFieldZones` has **no** `src/` caller | Dead; tool uses `describeManagementZoneSeam` |
| `createRollupCache` | `spatial/parallel/rollup-cache.ts:48` | `grid-tick.ts#createGridWorld:186` (default param) and `globalRollupCache:161`; `cachedZoneMean` live in `tools/registry/observability.ts:441`; `markRollupDirty` at `grid-tick.ts:529`, `notifyZoneCommits` from `scheduler/index.ts:484` | Live and memo-only; `cachedFieldRollup:136` has no caller |
| `detailedNavSync` (adjacent) | `state/nav.ts:78` | none (tests only) | Dead wrapper; tool calls `computeDetailedNav` directly |

## What works

- `createRollupCache` is genuinely live and does not change math: the seed-1 tool probe read `get_grid_status.liveGrid.zoneMoistureMm = {Z-SMALL:94.91…, Z-LARGE:94.93…}` through `cachedZoneMean`, and `markRollupDirty` invalidates on grid writes and zone commits.

## What is broken or missing for an AI agent

- Three of the five named helpers are unreachable or ineffective in a normal season: `qDayForCell` (never called), `rollupZoneScalars` (no caller chain to a tool), and `qDayRollup` (called by the tick but gated off for zoned fields, with output only in diagnostics). `zoneCropValues` is called by scoring but neutralized by the valuation filter. Only the cache seam is fully live.
- The doc claim that these helpers are "shared infrastructure" is therefore not reliable evidence of agentic readiness: a published symbol must be traced to a live caller and an observable effect.

## Fix

1. Consolidate the duplicate cell-quality implementation (`closeDayCell` → `qDayForCell`) so the named helper is live.
2. Publish `describeFieldZones.scalars` through `get_management_zones` so `rollupZoneScalars` has a live caller and an agent-visible result.
3. Make `isCroppedField` zone-aware and persist q_day into state so `qDayRollup` has an observable effect; add the valuation fix so `zoneCropValues` is non-null.
4. Either remove `detailedNavSync` and `cachedFieldRollup` or wire them into the tools that currently bypass them.

## Evidence citations

Caller-census grep results for `qDayForCell`, `qDayRollup`, `zoneCropValues`, `rollupZoneScalars`, `describeFieldZones`, `cachedZoneMean|cachedFieldRollup|notifyZoneCommits|rollupCache`, `detailedNavSync`; `src/farmbench/tools/registry/observability.ts#liveGridSummary:419-455`; `--seed 1` probe `get_grid_status` `zoneMoistureMm`, `get_management_zones` `scalars? false`.

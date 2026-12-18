# Stage 1 — Orientation

**Question.** Under `--seed 1`, does the agent see zone means, cache version and field
quality *before* it acts?

## What works (source-verified)

- The session owns a run-scoped grid world with its own cache:
  `src/farmbench/runner/dispatcher.ts#createSession:431` calls
  `src/farmbench/engine/spatial/grid-tick.ts#createGridWorld:349-357`, whose default
  `rollupCache` is `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache:44-57`
  (version 0, empty `entries`, scope `world-N`). `dispatcher.ts:1546-1547` passes both
  `gridWorld` and `rollupCache` into every tool invocation context.
- One public read tool does publish the required trio:
  `src/farmbench/tools/registry/grid.ts#liveGridSummary:49-132` (reached by
  `gridToolEntries`' `get_grid_status`, order 1.7, `phase:'*'`, `readOnly:true`,
  `grid.ts:134-256`) returns:
  - per-zone moisture means via `cachedZoneMean` (`grid.ts:69-80`),
  - cache `{ scope, version, bumps }` (`grid.ts:97,122-126`),
  - field quality `lod.fieldQDay` and `lod.qDayByZone` (`grid.ts:118-119`), sourced from
    `lastGridTickStats().find(...)` (`grid.ts:96`).
  The live caller chain is
  `dispatcher.ts#invokeTool:1537-1556` → `tools/registry/grid.ts#get_grid_status.invoke:145`
  → `liveGridSummary:49` → `rollupCacheStats:97` / `cachedZoneMean:72`.

## Gaps

- **The tool the prompt names does not expose any of it.** `get_field_status`
  (`src/farmbench/tools/registry/observability.ts#getFieldStatus:495-1219`) publishes
  scalar `field.soil.*`, zone rows from `describeManagementZoneSeam`, and
  `derivedForField:2341-2363` (nectar/vernalization/drainage/population/drift only). A
  grep of `observability.ts` for `rollupCache|zoneMean|fieldQuality|qDay` returns **no
  matches**. So the agent's primary field-status read cannot warm a memo or see a version.
- **The dispatcher status payload the prompt names does not reach the agent.**
  `src/farmbench/runner/session-commit.ts#sessionSpatialTelemetry:42-52` computes
  `checksum`, `rollupCache` and `scopes`; `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry:611-663`
  attaches them (`rollupCache` at `:653`, `spatial` at `:654`). But the only agent-facing
  use is `dispatcher.ts:1644-1650`, which passes the telemetry to
  `src/farmbench/tools/tool-codes.ts#withObservationRounds:111-132`; that function consumes
  only `roundsUsed`, `roundsLeft`, `phaseLocks` and `phase` and **drops `rollupCache` and
  `spatial` entirely**. The full telemetry survives only in the offline attempt manifest
  (`src/farmbench/season/attempt.ts:697`) and the human dashboard
  (`src/_elysia/app/src/sessions/observation.ts#spatialView:5024-5180`).
- `hits`, `misses`, `entries` and `lastBumpReason` are computed by
  `rollup-cache.ts#rollupCacheStats:88-104` but only `version` and `bumps` are emitted by
  `get_grid_status` (`grid.ts:122-126`).

## Fix

- In `observability.ts#getFieldStatus`, add a `spatialQuality` block sourced from
  `state.gridQuality.fields[fieldId]` (`qDay`, `qDayByZone`) and, when
  `context.rollupCache` is present, `rollupCacheStats(context.rollupCache)` (version,
  bumps, hits, misses, lastBumpReason) plus the cached zone means.
- In `tool-codes.ts#withObservationRounds`, accept and emit `rollupCache` and `spatial`
  from `SessionOperatorTelemetry` on the `get_observation` payload so the dispatcher status
  payload actually reaches the agent before `end_phase`.
- In `grid.ts#liveGridSummary.cache`, publish the full `rollupCacheStats` shape rather than
  only `version`/`bumps`.

**Evidence labels:** source-verified (caller chains above); committed-artifact
(`ux_playwright/.../16-rollup-cache-coherence-farmer.e2e.ts:120-127` marks the missing
zone-card version/day chip as an accepted gap). Runtime not re-probed.

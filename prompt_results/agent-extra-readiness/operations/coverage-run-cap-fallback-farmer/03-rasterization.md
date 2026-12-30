# 03 — Rasterization

**Question:** does the scheduler rasterize field operations into encoded
coverage runs?

## What works — the live chain

`createSchedulerSystem` (`src/farmbench/engine/scheduler/index.ts:2299`) wraps
`runScheduler` (`:2299`), which calls `advanceWorkOrder`
(`src/farmbench/engine/scheduler/index.ts:1135`). `advanceWorkOrder`
(`src/farmbench/engine/scheduler/work-orders.ts:1182`) computes the zone
progress, then:

1. `coverageGridForOrder` synthesises the grid
   (`src/farmbench/engine/scheduler/work-orders.ts:1003-1014`);
2. `rasterizeOrderCoverage` (`:1054`) slices columns per zone with
   `coverageColumnSlices` and rasterizes a pass per column into a `Float32Array`
   mask through `rasterizePasses` (`src/farmbench/engine/spatial/coverage.ts`);
3. `encodeMaskRuns` (`:1129`) encodes the mask into merged vertical runs;
4. `doneRuns` is stored on `order.coverage` (`:1347-1356`), and
   `assertCoverageInvariants(next)` runs at `:1363`.

Fixed-seed probe `probe-01` shows the mask path is live:

| cellM | grid cells | doneAcres (2 h) | doneRuns | maskDetail |
|---|---|---|---|---|
| 1 | `null` (161,874 > 100k cap) | 24 | 2 (permille bands) | `cell-cap` |
| 5 | 6,561 (81×81) | 24 | 2 | `full` |
| 10 | 1,681 (41×41) | 24 | 2 | `full` |

Progress is acres-exact and identical across resolutions (`doneAcres: 24`,
`progressPct: 60`), so the acre math is correct.

## What is broken

1. **Synthetic square geometry.** With no live caller passing
   `coverageOptions.geometry` (`src/farmbench/engine/scheduler/index.ts:1135`),
   `coverageGridForOrder` derives a square side from `sqrt(order.acres ×
   4046.86)` instead of using the field's `widthM`/`lengthM`
   (`work-orders.ts:1003-1014`). At 40 acres this is a 402 m square, not the
   field's actual 200×809 m geometry.
2. **The polygon rasterizer is unwired.** `polygonCoverageMaskingEnabled` and
   `coverageGeometryFromFieldEnabled` are resolved run-config flags
   (`src/farmbench/engine/run-config.ts:320-329`) but no live
   `advanceWorkOrder` caller passes `coverageOptions`, and no tool sets
   `order.coverage.polygon` (`rg polygon src/farmbench/tools` finds no
   producer). `zoneStepPolygon` is therefore reachable only by direct state
   injection.
3. **`dirtyChunks` is never persisted.** `persistCoverageDirtyChunks` is only
   set from `createWorkOrder` input (`work-orders.ts:656`) and no tool or
   scheduler passes it (`rg persistCoverageDirtyChunks src/farmbench` shows no
   producer). `grid-tick.ts:1809-1812` therefore always falls back to
   `entry.dirty.markAll()`, so the "skip clean chunks" optimization promised by
   `lat.md/spatial-internals.md#Coverage masks` is never delivered.
4. **The strip rasterizer cannot produce many runs.** Because
   `advanceWorkOrder` fills zones sequentially, the mask is at most a completed
   prefix rectangle plus one partial rectangle; `encodeMaskRuns` merges them
   into at most 2 runs. A 600-zone order still produced `maxRuns: 2`
   (`probe-01` `runCap`).

## Verdict

**Rasterization works for the single-zone-prefix geometry on the standard
path**, but the real field geometry, polygon masks, dirty-chunk persistence and
the high-run-count regime are all unwired; the documented cap behaviour cannot
be exercised through them.

## Fix

1. Pass the real field geometry into `advanceWorkOrder` from
   `runScheduler` and create the grid from it
   (`coverageGeometryFromFieldEnabledFor(state.runConfig)` exists but is never
   consulted by the scheduler).
2. Wire or remove the two polygon/geometry run-config flags and the
   `zoneStepPolygon` branch so the published seam has a producer.
3. Persist `dirtyChunks` by default for zoned work orders (or document and test
   the boxed fallback).
4. Add a regression test that actually drives the run-cap branch (see
   `04-run-cap-boundary.md`).

## Evidence

- `source-verified`: `src/farmbench/engine/scheduler/index.ts:1135-1173`;
  `src/farmbench/engine/scheduler/work-orders.ts:1003-1014`, `:1054-1110`,
  `:1129-1160`, `:1278-1363`;
  `src/farmbench/engine/spatial/grid-tick.ts:1806-1820`.
- `runtime-probed`: `probes/probe-01-caps-boundaries.seed1.out`.


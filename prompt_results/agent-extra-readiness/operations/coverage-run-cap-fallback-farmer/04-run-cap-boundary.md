# 04 — Run-cap boundary

**Question:** at `WORK_ORDER_MASK_RUN_CAP` merged runs, is the permille
fallback note logged?

## What the code says

- `WORK_ORDER_MASK_RUN_CAP = 512`
  (`src/farmbench/engine/scheduler/work-orders.ts:935`).
- `advanceWorkOrder` encodes the mask and checks
  `if (encoded.length > WORK_ORDER_MASK_RUN_CAP)`; on overflow it calls
  `noteMaskFallback(order.id, `${encoded.length} runs over cap`, onNote)`, sets
  `doneRuns = permilleBandsForProgress(...)` and `maskDetail = 'run-cap'`
  (`work-orders.ts:1319-1324`).
- The live note sink exists: `runScheduler` passes an `onNote` that pushes an
  `emit` effect `WORK_ORDER_MASK_FALLBACK` into the scheduler effect stream
  (`src/farmbench/engine/scheduler/index.ts:1133-1148`), and `applyEffects`
  turns emits into persisted `state.notices`
  (`src/farmbench/engine/effects.ts:169-183`), readable via `get_notices`.
- `assertCoverageInvariants` independently rejects `doneRuns.length > 512`
  (`work-orders.ts:1508-1511`).

## What the fixed-seed probe shows

The branch is **not reachable from the live tool surface**:

- `probe-01` builds a 40-acre zoned order with **600 zones** and advances it to
  completion at `cellM: 5`; `maxRunsObserved: 2`, far below 512.
- The strip rasterizer only produces a staircase of prefix rectangles: because
  `advanceWorkOrder` fills zones in order, at most one zone is partial, so
  `encodeMaskRuns` merges the mask into at most 2 runs.
- A checkerboard mask would exceed the cap (40,328 runs on a 284×284 grid),
  but no live producer draws one; `order.coverage.polygon` has no tool setter,
  and no `advanceWorkOrder` caller passes `polygonCoverageMaskingEnabled`
  (`rg polygon src/farmbench/tools` finds no producer; see
  `lat.md/spatial-internals.md#Coverage masks`).
- No test drives `advanceWorkOrder` past the run cap. `tests/unit/engine/
  enh-slice-19.test.ts` and `tests/unit/engine/work-orders-zones.test.ts` only
  call `assertCoverageInvariants` with hand-built runs; `probe-03` reproduces
  that direct check (`"coverage runs exceed the run cap"`).

## Verdict

**Not reachable — the advertised run-cap fallback is dead in the live path.**
The branch, the note string, and the caller-supplied sink all exist, but no
public tool call or engine advancement can produce more than 2 merged runs.
The documented guarantee in `lat.md/scheduler.md#Coverage encoding and zone
commits` ("Masks are run-length encoded up to `WORK_ORDER_MASK_RUN_CAP`,
beyond which legacy permille bands are used with a logged fallback") is
therefore unverifiable in play.

## Fix

1. Wire a real producer for complex masks (pass field geometry / a field
   polygon to `advanceWorkOrder` from `runScheduler`, or expose polygon
   masking when `polygonCoverageMaskingEnabledFor(state.runConfig)` is true)
   so the run cap is reachable.
2. Add a regression test that drives `advanceWorkOrder` with a mask that
   encodes to >512 runs and asserts:
   - one note containing `WORK_ORDER_MASK_FALLBACK_NOTE`,
   - `coverage.maskDetail === 'run-cap'`,
   - `doneRuns` equals `permilleBandsForProgress(...)`,
   - `assertCoverageInvariants` passes.
3. If the run cap is intended only as a defensive guard, remove it from the
   public promise (and from the docs) so agents are not told it triggers a
   fallback that cannot occur.

## Evidence

- `source-verified`: `src/farmbench/engine/scheduler/work-orders.ts:935`,
  `:1319-1324`, `:1508-1511`;
  `src/farmbench/engine/scheduler/index.ts:1133-1148`;
  `src/farmbench/engine/effects.ts:169-183`;
  `tests/unit/engine/enh-slice-19.test.ts:163-175`.
- `runtime-probed`: `probes/probe-01-caps-boundaries.seed1.out` (`runCap`),
  `probes/probe-03-invariant-enforcement.seed1.out` (`tooMany`).


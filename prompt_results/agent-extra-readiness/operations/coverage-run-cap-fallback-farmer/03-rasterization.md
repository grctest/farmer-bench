# Stage 3 — Rasterization

**Question:** does the scheduler rasterize field operations into encoded coverage runs?

**Verdict: yes — the true cell-mask path is live, but only in a geometry-limited form.**

## What works (source-verified)

- `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (:1146–1329) is the single
  live advance path. For zoned orders it accumulates `doneAcres` per zone (:1196–1211), snaps a
  fully worked order exactly (:1216–1223), recomputes the **whole** mask from total progress via
  `#rasterizeOrderCoverage` (:1018–1052, called at :1260–1267) using per-zone column slices from
  `#coverageColumnSlices` (:985–1009), and encodes it with `#encodeMaskRuns` (:1093–1124) into
  merged row runs (:1282–1289). Committed cells are never appended/double-counted.
- `src/farmbench/engine/spatial/coverage.ts#rasterizePasses` (:31–65) writes `1` per covered cell
  and marks `DirtyChunks`; `rasterizeOrderCoverage` issues one 1-column strip per slice anchored
  at row 0 with `progressM = pct/100 * heightM`, so the mask is a union of rectangles.
- `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` is called on the result
  at :1327 (and on the no-hours path at :1186); `progressPct` is always derived from
  acres-exact `doneAcres` (:1307).
- Live caller chain: `createStandardSystems`
  (`src/farmbench/engine/systems.ts:152–174`) → `createSchedulerSystem`
  (`scheduler/index.ts`) → `runScheduler` → `advanceWorkOrder` with an `onNote` sink
  (`scheduler/index.ts:1116–1133`) → zone commits (`applyZoneCompletion`, `applyZoneDECommit`,
  `commitZone`, :1134–1183) → `applyEffects(next, effects)` (:1557–1559) →
  `assertStateInvariants(next)` (:1578).

## Gaps

- **F8 [Low] — no field geometry or polygon reaches the live mask.** The live call is
  `advanceWorkOrder(chargeOrder, productiveHours, completedClock.ticks, onNote)` with only four
  arguments (`scheduler/index.ts:1120–1123`); `coverageOptions` (`geometry`,
  `polygonCoverageMaskingEnabled`, `coverageGeometryFromFieldEnabled`) and the
  `coverageDirtyChunks` option are never passed by any live caller. `advanceWorkOrder` therefore
  calls `coverageGridForOrder(order)` (:1244–1247), the synthesized **square** from `order.acres`,
  not the field's real 200×809 m geometry. `lat.md/spatial-internals.md#Cell addressing and
  hashing` states this explicitly ("flags ... are not passed by any live `advanceWorkOrder`
  caller, and no field-boundary polygon producer exists on default paths").
- Consequence for F1: a zone-rectangle mask from sequential zone fill has at most two distinct
  progress heights (completed zones at 100%, at most one partial zone), and slices are a
  contiguous column prefix, so `encodeMaskRuns` yields at most ~2 runs — far below the 512 cap.

## Fix

- Pass `{ widthM, lengthM }` from the scheduler's `state.fields` record into
  `coverageGridForOrder` via `coverageOptions.geometry`, and add an opt-in order field/policy to
  supply `polygon` so the documented polygon rasterizer has a live producer.
- If the run cap is meant to be a real risk control, either lower it to a reachable threshold or
  add a live non-sequential zone-fill mode; otherwise document it as a defensive ceiling only.

**Evidence:** source-verified (`advanceWorkOrder`, `rasterizeOrderCoverage`, `encodeMaskRuns`,
`scheduler/index.ts` caller chain, `spatial-internals.md`, `systems.ts`).

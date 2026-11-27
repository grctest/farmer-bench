# Stage 6 — Coverage cap

## Question

Push a pass past `WORK_ORDER_MASK_CELL_CAP`; does coverage return null with a logged fallback rather than silently claiming full cover?

## Intended contract (docs)

`lat.md/scheduler.md#Coverage encoding and zone commits` (lines 21-23) says masks are RLE-encoded up to `WORK_ORDER_MASK_RUN_CAP`, "beyond which legacy permille bands are used with a logged fallback", and progress stays acres-exact. `lat.md/scheduler.md#Coverage and zones` (line 17) names `coverageGridForOrder`, `rasterizeOrderCoverage`, and the cell cap. The prompt records the suspicion that coverage returned null for 1 m fields in an earlier audit.

## What works

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP:622` is `100,000`, `#WORK_ORDER_MASK_RUN_CAP:624` is `512`, and `#WORK_ORDER_MASK_FALLBACK_NOTE:628-629` is a stable string. A `--seed 1` probe with a 40-acre zoned order at `cellM:1` computed `161,874` cells and confirmed `coverageGridForOrder → null` — the cap itself is real and enforced (`:652-665`).
- With an explicit `onNote` sink, `advanceWorkOrder` emitted the exact note: `"[work-orders] mask cap exceeded; falling back to permille bands: WO-PROBE (161874 cells over cap)"`. Progress stayed acres-exact (`doneAcres:40`, `progressPct:100`) and `assertCoverageInvariants` held (probe `cap.withSink`).
- `permilleBandsForProgress` (`:765-778`) and `encodeMaskRuns` (`:731-763`) are both implemented; the run-cap fallback at `:879-884` also calls `noteMaskFallback`. The underlying helper is functional when given a sink.

## What is broken or missing for an AI agent

- **The true cell-mask path is unreachable for the persona's 1 m field.** At 1 m the cap allows `100000 / 4046.8564224 ≈ 24.7` acres. The canonical realism field is 40 acres, so every 1 m work order on it exceeds the cap and takes the permille path. The agent never sees a cell mask, no matter how it drives coverage.
- **The "logged fallback" has no live logger.** `noteMaskFallback` (`:636-642`) only calls `onNote?.(...)`. Both production call sites omit the callback: `src/farmbench/engine/scheduler/index.ts:438` (`advanceWorkOrder(order, productiveHours, completedClock.ticks)`) and `src/farmbench/tools/registry/scheduler.ts:604-611`. A `--seed 1` probe showed identical state with and without a sink (`identicalState:true`) and `maskFallbackNoticeCount:0` / `observationMentionsFallback:false` after a live dispatcher tick. The notice exists only in tests that supply the callback.
- **Coverage never returns null to the agent and still claims full cover.** The fallback writes `doneRuns: [{r0:0,r1:1,c0:0,c1:100}]` (permille bands), `progressPct:100`, and `isOrderCoverageComplete:true` (probe `cap.coverageCompleteAt100`). So the exact failure mode the guardrail was meant to avoid — "silently claiming full cover" — is what the agent observes.
- **Coverage geometry is synthetic even when under the cap.** `coverageGridForOrder` (`:646-661`) synthesizes a square from `order.acres` (`sideM = sqrt(acres*4046.86)`) rather than using the field's real `200×809 m` grid. A sub-24.7-acre field gets a ~square mask that does not align with the stored 1 m rasters; the source comment itself defers "real field geometry" to a later work package.

## Fix

1. Pass a note sink from both live callers that appends a typed `WORK_ORDER_COVERAGE_FALLBACK` notice (with order id, cell count, cap, and chosen mode) to `FarmState.notices`, so `buildObservation` surfaces it as an alert.
2. Raise or ruleset-scale the cap for realism runs (e.g. derive a cap from the stored `gridRef` plus a memory budget) so a 40-acre 1 m field can use the true mask; otherwise expose `coverageMode:'permille-fallback'` on the work order and `get_grid_status` so the downgrade is explicit.
3. Thread the field's real `widthM/lengthM` (from `field.gridRef`/`FieldState`) into `createWorkOrder` and `coverageGridForOrder`, replacing the square-from-acres synthesis.
4. Add a regression test that a 1 m order above the cap produces an agent-visible notice and no silent 100% claim.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP:613-629`, `#noteMaskFallback:631-642`, `#coverageGridForOrder:644-665`, `#permilleBandsForProgress:765-778`, `#advanceWorkOrder:780-912`, `#isOrderCoverageComplete:939-943`; `src/farmbench/engine/scheduler/index.ts:432-440`; `src/farmbench/tools/registry/scheduler.ts:587-612`; `lat.md/scheduler.md#Coverage encoding and zone commits:19-23`; `--seed 1` probe fields `cap`, `live`.

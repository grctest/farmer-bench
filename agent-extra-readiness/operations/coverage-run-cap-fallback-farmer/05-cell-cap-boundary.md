# Stage 5 — Cell-cap boundary

## Question

Past `WORK_ORDER_MASK_CELL_CAP`, does the path silently return `null` without a note, as the suspected seam suggests?

## Intended contract

`lat.md/scheduler.md:15-17`: masks are "bounded by `WORK_ORDER_MASK_CELL_CAP`". `src/farmbench/engine/scheduler/work-orders.ts:622`: `WORK_ORDER_MASK_CELL_CAP = 100_000`. The doc comment at `:614-621` says both caps "fall back to the legacy permille-band `doneRuns` and emit a logged note."

## Observed (seed 1)

Two distinct facts, both probed:

1. **The helper is silent.** `coverageGridForOrder:652-665` returns `null` at `:662` with no notification. Probe `probe-mask.out` confirms `cellM:1, 40 acres → grid:null (over cap or bad cellM)`; `probe-dispatcher.out` created exactly such an order (`zoneAcres:40, cellM:1`, ~161,874 cells) with no error or warning.

2. **The caller does emit a note — if given a sink.** In `advanceWorkOrder:885-894` the `grid === null` branch computes `cells = areaSqM / (cellM*cellM)` and, when over cap, calls `noteMaskFallback(order.id, \`${Math.round(cells)} cells over cap\`, onNote)`. With an explicit sink (`probe-mask.out#cellCapNote`) the note appears:
   ```
   [work-orders] mask cap exceeded; falling back to permille bands: WO-PROBE (161874 cells over cap)
   ```
   and `doneRuns` equals `permilleBandsForProgress(...)`. `probe-runcap.out#noteReasons` shows `cellCapReasonSeen: true` across the sweep. So the prompt's suspicion of a *note-free cell cap* is **only half true**: the helper returns null silently, but the caller does attempt a note.

3. **In production no note is ever emitted.** With the exact production signature (no `onNote`), `probe-mask.out#productionNoNote` shows `notesCollectedByCall: 0`, `doneRuns` still permille bands, `identicalToPermille: true`. `probe-dispatcher.out` after 4 phases shows the permille band `{c1:86}` and `observationMentionsNote:false`.

The cell cap is the **only** cap that can actually trigger the fallback (stage 4), so the entire observable fallback story rests on a note that no live caller wires (F1) and on a reason string that names cell count — which varies with resolution.

## What works

- Cell-cap bounding is real and deterministic: `grid.cells > 100_000` → `null` → permille bands; `assertCoverageInvariants` still passes (`probe-mask.out#cellCapNote.invariantOk:true`).
- Acreage math is resolution-independent (20 acres worked → `doneAcres:20` at both 1m and 10m).

## What is broken / missing

- F7: `coverageGridForOrder` silently returns `null`; no reason propagates to the caller except recomputation of cell counts in the else branch.
- F1: neither live caller supplies `onNote` (`scheduler/index.ts:438`, `tools/registry/scheduler.ts:604`), so the cell-cap note vanishes in production.
- F3/F4: the reason `"161874 cells over cap"` is resolution-dependent, so the fallback *looks* resolution-driven even though the constant text is fixed; an agent comparing `cellM=1` vs `cellM=10` sees different reason numbers but no explanation of cause.

## Fix

Return a structured `{grid, reason}` (or throw a typed `MaskCapExceeded`) from `coverageGridForOrder` instead of bare `null`; have `advanceWorkOrder` store a `fallbackReason: 'cell-cap' | 'run-cap'` on `coverage` and pass a real `onNote` sink from both callers, carrying a resolution-independent message plus separate structured fields.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts:614-629,652-665,860-894`; `src/farmbench/engine/scheduler/index.ts:438`; `src/farmbench/tools/registry/scheduler.ts:604`; probe `probe-mask.out` fields `cellCapNote`, `productionNoNote`, `probe-dispatcher.out#afterPhases`; `lat.md/scheduler.md:15-23`.

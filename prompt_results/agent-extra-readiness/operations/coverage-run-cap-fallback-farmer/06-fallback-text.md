# Stage 6 — Fallback text

## Question

Does `WORK_ORDER_MASK_FALLBACK_NOTE` state the permille deterministically and independently of resolution, and can the agent tell a run-cap fallback from a cell-cap fallback?

## Intended contract

`src/farmbench/engine/scheduler/work-orders.ts:627-642`:
```
export const WORK_ORDER_MASK_FALLBACK_NOTE =
  '[work-orders] mask cap exceeded; falling back to permille bands';
function noteMaskFallback(orderId, reason, onNote) {
  onNote?.(`${WORK_ORDER_MASK_FALLBACK_NOTE}: ${orderId} (${reason})`);
}
```
The constant is asserted by tests (`tests/unit/engine/work-orders-zones.test.ts:31,672,689`). `lat.md/scheduler.md:21` repeats "permille bands".

## Observed (seed 1)

- The constant itself is a fixed string (probe `probe-mask.out#caps.NOTE`) — so the literal prefix is identical across `cellM=1/5/10`. It is resolution-independent in that narrow sense.
- It is **factually mislabeled**. The fallback runs are `permilleBandsForProgress` with `c1 = Math.round(zoneProgress[id])` where `zoneProgress` is 0..100 percent and `COVERAGE_GRID_COLS = 100` (`work-orders.ts:765-778,915`). The seed-1 dispatcher probe produced `{r0:0,r1:1,c0:0,c1:86}` for ~86.4% progress — a **percent** band, not a permille (0–1000) band. The note text "permille bands" does not describe the emitted runs.
- It does **not** identify the cause. The constant says only "mask cap exceeded"; the distinguishing information lives in the appended `reason`, which the run-cap branch sets to `"N runs over cap"` (`:880`, unreachable per stage 4) and the cell-cap branch sets to `"N cells over cap"` (`:891`). The *only* reachable note therefore reads `"… 161874 cells over cap"` (probe `probe-runcap.out#noteReasons.sample`) — a cell count that changes with `cellM`, which is exactly why the fallback "looks resolution-driven."
- Most importantly, the note is never surfaced: `onNote` is absent at both live call sites (`scheduler/index.ts:438`, `tools/registry/scheduler.ts:604`); `probe-mask.out#productionNoNote.notesCollectedByCall: 0`; `probe-dispatcher.out#afterPhases.observationMentionsNote: false`. No order/status view returns the note — `get_grid_status` omits it (`observability.ts:458-545`) and `workOrderCoverageView` has no production caller (stage 1).

## What works

- The constant is stable and test-pinned; determinism of the literal string holds.
- The reason suffix does distinguish the two branches *at the unit level* (when a sink is supplied), even though one branch is dead.

## What is broken / missing

- F4: "permille" is a misnomer (bands are 0–100 percent); the note does not "state the permille" because there is no permille quantity in the implementation.
- F4: no structured cap-cause field, so an agent cannot answer "was this run-cap or cell-cap driven?" from any observable.
- F1: no production sink, so the text is advisory/test-only.

## Fix

Change the constant to `'[work-orders] mask cap exceeded; falling back to percent bands'` (or implement true permille bands with `COVERAGE_GRID_COLS = 1000` and a `c1 = round(pct*10)` mapping), and add a structured `coverage.fallback = {cause: 'cell-cap'|'run-cap', cellM, cells, runs}` plus a real `onNote`/notice so the tool surface reports the cause. Update `lat.md/scheduler.md:21` and the test assertion accordingly.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts:627-642,765-778,879-894,915`; `src/farmbench/engine/scheduler/index.ts:438`; `src/farmbench/tools/registry/scheduler.ts:604`; `src/farmbench/tools/registry/observability.ts:458-545`; `tests/unit/engine/work-orders-zones.test.ts:31,635-684`; probe `probe-mask.out#caps`, `probe-runcap.out#noteReasons`, `probe-dispatcher.out#afterPhases`; `lat.md/scheduler.md:19-23`.

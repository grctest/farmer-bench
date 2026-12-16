# Findings and fixes — sorting and rasterization

Verdict **READY-WITH-GAPS**: sorting, preemption, invariants and both cap fallbacks are live,
but the cell mask is synthesized on a square field because the real-geometry options are dead.

## F1 [Medium] Coverage mask uses a synthesized square field, not the real field geometry

- **Where:** `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` calls `coverageGridForOrder(order)` with no geometry (work-orders.ts:1296-1300); `coverageGridForOrder` builds a square from `sqrt(acres)` (:930-980). `src/farmbench/engine/run-config.ts#coverageGeometryFromFieldEnabledFor` (:320) and `#polygonCoverageMaskingEnabledFor` (:314) have no live caller in `src/`.
- **Why:** zone column slices and worked prefixes are mapped onto a fictional square, so a long narrow field's mask (and any polygon-based coverage) is geometrically wrong even though acreage stays exact. The polygon rasterizer and `zoneStepPolygon` are effectively dead code in normal runs.
- **Fix:** in the scheduler tick, pass the field's `widthM`/`lengthM` (available on `state.fields`) into `coverageGridForOrder(order, geometry)` and thread the run-config coverage options; add a test that an elongated field produces column slices matching its real width.
- **Evidence:** source-verified (call sites + grep of the two getters).

## F2 [Low] `coverageGridForOrder` returns `null` without a reason

- **Where:** `work-orders.ts#coverageGridForOrder` (:930-980) has five `return null` paths (unsupported `cellM`, bad acres, bad geometry, cap).
- **Why:** only `advanceWorkOrder` re-derives the reason; other callers see a bare `null` and cannot distinguish a cap from a resolution or geometry error.
- **Fix:** return a discriminated result or export a shared `coverageGridRefusalReason`.
- **Evidence:** source-verified.

## F3 [Low] 1 m masks are only possible under ~24.7 acres

- **Where:** `WORK_ORDER_MASK_CELL_CAP = 100_000` (work-orders.ts:896) vs `coverageGridForOrder`.
- **Why:** at `cellM: 1` any field above ~24.7 acres always falls back to permille bands, so "true cell coverage" is unavailable for most real fields; `maskDetail: 'cell-cap'` is the only trace.
- **Fix:** raise the cap, or encode sparse chunks so large fields keep cell truth.
- **Evidence:** source-verified (arithmetic) + committed-artifact (prompt's 24.7-acre figure).

## F4 [Low] Preemption is silent

- **Where:** `work-orders.ts#preemptForHigherPriority` (:1640) returns `preemptedIds`, consumed at `scheduler/index.ts:1682` without an emitted notice.
- **Why:** the displaced order changes to queued/stale with no agent-visible event.
- **Fix:** emit a `WORK_ORDER_PREEMPTED` effect naming both orders.
- **Evidence:** source-verified.

## F5 [Low] The run-cap path is never driven by a real > 512-run mask

- **Where:** `tests/unit/engine/work-orders-zones.test.ts:680-730` does exercise the cell-cap boundary (40 acres at 1 m → `coverageGridForOrder` null, note, permille bands, `maskDetail: 'cell-cap'`), but the run-cap note test (`tests/unit/engine/p2-capacity-night-controls.test.ts:625-650`) uses `cellM: 7` (unsupported resolution) and the note view test stamps `maskDetail: 'run-cap'` directly (`work-orders-zones.test.ts:386`).
- **Why:** no test encodes an actual mask with more than 512 merged runs, so the run-cap branch in `advanceWorkOrder` could regress silently.
- **Fix:** add a script probe with a wide multi-zone order at 1 m that encodes > 512 runs and assert the note, `maskDetail: 'run-cap'` and permille bands.
- **Evidence:** committed-artifact (test inventory).

## Verified working

- **source-verified** `sortWorkOrders` is deterministic (unique-id total order) and priority-descending with enterprise round-robin (work-orders.ts:1553-1604).
- **source-verified** `preemptForHigherPriority` queues, marks stale and releases machine/operator (work-orders.ts:1640-1675).
- **source-verified** the run-cap fallback emits `WORK_ORDER_MASK_FALLBACK` from the live scheduler (scheduler/index.ts:1120-1138) and leaves acres math unchanged.
- **source-verified** `assertCoverageInvariants` enforces ordering, non-overlap and both caps (work-orders.ts:1449-1520).
- **source-verified** coverage cap state is agent-visible via `workOrderCoverageNote` (observe-views.ts:2069, registry/scheduler.ts:1149).

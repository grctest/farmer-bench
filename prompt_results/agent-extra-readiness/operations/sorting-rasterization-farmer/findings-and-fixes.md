# Findings and fixes

Ranked by severity. Every finding cites a source symbol with its live-caller chain or a probe; no runtime probe was run, so all are source-verified.

## Summary
- Critical: 0
- High: 0
- Medium: 3
- Low: 3

---

## FB-05-01 — Mask cap reason and `doneRuns`/`committedZones` are not observable
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe.ts#WorkOrderObservation`; `src/farmbench/engine/scheduler/work-orders.ts#workOrderCoverageView`; `src/farmbench/tools/registry/scheduler.ts:1138`
- **Why:** The agent can see `zoneProgress` and `doneAcres`, but not `coverage.doneRuns`, `coverage.cellM`, `committedZones`, or which cap produced permille bands. `workOrderCoverageView` has the data but is only merged into the `verify_field` result. So a cap-driven fallback cannot be distinguished from a resolution effect by the agent.
- **Exact fix:** In `zoneWorkOrderSlice`/`WorkOrderObservation`, add `coverageCellM`, `doneRuns` (bounded), `committedZones`, and `maskFallbackReason` (populated when `advanceWorkOrder` falls back). Persist the reason on `WorkOrderCoverage` in `advanceWorkOrder` instead of only emitting it to `onNote`, and expose it through `get_work_orders` and `workOrderCoverageView`.
- **Regression scenario (positive):** an order at `cellM = 1` on a 40-acre field advances and the observation reports `maskFallbackReason: "cells over cap"`, while `doneAcres` still matches worked acres.
- **Regression scenario (negative):** an order at `cellM = 10` on the same field reports `coverageCellM: 10`, non-null `doneRuns`, and no fallback reason.

## FB-05-02 — `cellM = 1` exceeds the cell cap on any field over ~24.7 acres
- **Severity:** Medium
- **Evidence class:** source-verified (arithmetic)
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder` (`:956-958`), `#WORK_ORDER_MASK_CELL_CAP`
- **Why:** 100,000 cells × 1 m² = 100,000 m² ≈ 24.71 acres. Any larger field at 1 m has `grid.cells > cap`, so `coverageGridForOrder` returns `null` and the true cell-mask path is never used at 1 m on realistic fields. The prompt's expectation that `cellM = 1` alone does not trigger fallback is false.
- **Exact fix:** Either document 1 m as small-field-only, or decouple the cap from raw cell count for 1 m (e.g., raise `WORK_ORDER_MASK_CELL_CAP` or clamp `cellM` upward with a note when the synthesized square grid would exceed the cap). Have `coverageGridForOrder` return a reason instead of bare `null`.
- **Regression scenario (positive):** a 10-acre field at `cellM = 1` yields a non-null grid (40,469 cells) and mask runs.
- **Regression scenario (negative):** a 40-acre field at `cellM = 1` yields `null` plus a `cells over cap` note, not a silent band fallback.

## FB-05-03 — Unsupported `cellM` silently falls back to permille bands
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder` (`:930-931`), `#advanceWorkOrder` (`:1263-1272`), `#createWorkOrder` (`:619`)
- **Why:** `createWorkOrder` stores any caller `cellM`. For values outside {1,5,10} the grid is `null`, and the advance path only notes when `cells > cap`, so a small field gets permille bands with no explanation.
- **Exact fix:** Validate `cellM ∈ {1,5,10}` in `createWorkOrder`/`normaliseZoneInput` and reject otherwise; and in the `grid === null` branch, always note the reason (`unsupported cellM` vs `cells over cap`).
- **Regression scenario (positive):** creating an order with `cellM = 3` is rejected with a validation error.
- **Regression scenario (negative):** a legacy order with `cellM = 10` still advances with no note.

## FB-05-04 — `MAX_COVERAGE_COLS` documented as a 100000-column cap but is 316 and unread
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#MAX_COVERAGE_COLS` (`:883-885`); `lat.md/scheduler.md:33`
- **Why:** The doc says columns exceeding `MAX_COVERAGE_COLS = 100000` force the permille path. The constant is `floor(sqrt(100000)) = 316`, and no code reads it (the grid check uses total cells).
- **Exact fix:** Correct `lat.md/scheduler.md:33` to describe the total-cell check, or delete `MAX_COVERAGE_COLS` if it is dead; do not keep a published constant with no live caller.
- **Regression scenario (positive):** documentation states the 100,000-cell check only.
- **Regression scenario (negative):** a wide, shallow field with >316 columns but <100,000 cells still takes the mask path.

## FB-05-05 — Sort comparator includes `dueDay` before `createdTick`
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#compareWorkOrderUrgency` (`:1452-1468`)
- **Why:** The documented tie-break is created tick then id; the code sorts by `dueDay` first (undated last), then `createdTick`, then id. Same-priority, same-tick orders can dispatch out of id order.
- **Exact fix:** Either document the `dueDay` key as part of the deterministic contract, or move `dueDay` after `createdTick`/id if urgency-by-due-date is not intended.
- **Regression scenario (positive):** with the documented order, two same-priority same-tick orders dispatch by id.
- **Regression scenario (negative):** an earlier-due order with a larger id still dispatches first if due-date urgency is intended.

## FB-05-06 (mentioned in stage 3) is folded into this Low note
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts#preemptQueuedOrder` (`:1481-1517`)
- **Why:** It preempts by machine binding even when the block was operator-only. `queueWorkOrder` releases both, so a resource is freed, but the victim may not be the operator holder.
- **Exact fix:** Pass both `machineId` and `operatorId` of the blocked incoming order (or the scarce resource that failed) into `preemptForHigherPriority`, and rank candidates by whether they hold that scarce resource.
- **Regression scenario (positive):** when no qualified operator is free, the order holding that operator is the one preempted.
- **Regression scenario (negative):** an unrelated machine-only order keeps running when the block is operator-only and another operator holder exists.

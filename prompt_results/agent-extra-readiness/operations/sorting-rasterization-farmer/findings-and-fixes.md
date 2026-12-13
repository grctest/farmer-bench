# Findings and fixes

Severity-ranked, source-verified on this tree. No runtime probes were executed (source-only batch forbids the prompt's probe script), so every finding cites a file/symbol pair and its live-caller chain instead of an observed probe result.

Counts: Critical 0 · High 0 · Medium 0 · Low 3.

- [FB-05-01 - MAX_COVERAGE_COLS is exported but unenforced, and the doc gives it the wrong value (Low)](#fb-05-01)
- [FB-05-02 - cellM = 1 triggers the cell cap above ~24.71 acres (Low)](#fb-05-02)
- [FB-05-03 - Mask fallback has no durable per-order record (Low)](#fb-05-03)

## FB-05-01

**MAX_COVERAGE_COLS is exported but unenforced, and the doc gives it the wrong value.** Low.

- Where: `src/farmbench/engine/scheduler/work-orders.ts#MAX_COVERAGE_COLS` (`:891-898`), `#coverageGridForOrder` (`:928-974`); doc `lat.md/scheduler.md#Coverage and zones`.
- Live-caller chain: `advanceWorkOrder` -> `coverageGridForOrder` -> `createGridRef` (`src/farmbench/engine/spatial/grid.ts:86-97`); no caller reads `MAX_COVERAGE_COLS` (source-wide grep finds only the declaration).
- Why it is a defect: the doc promises `null` when columns exceed `MAX_COVERAGE_COLS = 100,000`, but the constant is 316 and the function checks only `grid.cells`. A long narrow order at 1 m keeps masking with columns > 316. A published constant with no caller is exactly the advisory seam the lens targets.
- Fix: enforce `grid.cols > MAX_COVERAGE_COLS -> null` (and note a column reason), or delete the constant and correct the doc.
- Evidence status: source-verified; not re-probed.

## FB-05-02

**cellM = 1 triggers the cell cap above ~24.71 acres.** Low.

- Where: `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP` (`:888`), `#coverageGridForOrder` (`:969-973`), `#advanceWorkOrder` null path (`:1286-1299`).
- Live-caller chain: scheduler tick -> `advanceWorkOrder` -> `coverageGridForOrder(order)` -> null when cells > 100,000 -> `noteMaskFallback` + permille bands.
- Why it is a defect: 100,000 cells at 1 m is 24.71 acres, below the size of standard fields (40-240 acres), so the highest-resolution mask is unavailable in practice; the prompt's assumption that "cellM = 1 alone does not trigger fallback" is false above that threshold. The fallback is correct and noted, but the resolution choice is effectively capped.
- Fix: scale the cap with resolution or make it configurable; document the threshold.
- Evidence status: source-verified by arithmetic; not re-probed.

## FB-05-03

**Mask fallback has no durable per-order record.** Low.

- Where: `src/farmbench/engine/scheduler/work-orders.ts#noteMaskFallback` (`:905-915`), `#advanceWorkOrder` (`:1279-1298`); notice wiring `src/farmbench/engine/scheduler/index.ts:1108-1125`; observation `src/farmbench/engine/observe.ts:1651-1680`.
- Live-caller chain: `advanceWorkOrder` -> `onNote` sink -> `emit` effect -> notice; the order itself records no mask mode, and the compact observation omits `coverage`.
- Why it is a defect: an agent cannot durably tell whether permille-shaped runs came from the run cap, the cell cap, an unsupported `cellM`, or a resolution effect; the notice is bounded and repeated. The prompt explicitly asks which surface exposes `doneRuns` and the fallback note - only raw `get_work_orders` exposes `doneRuns`, and the note is a transient notice.
- Fix: persist `coverage.maskMode` + `maskFallbackReason`, expose it in `WorkOrderObservation`, emit the notice once per transition.
- Evidence status: source-verified; not re-probed.

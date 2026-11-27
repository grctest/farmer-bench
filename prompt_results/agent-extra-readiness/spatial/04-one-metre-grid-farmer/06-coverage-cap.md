# Stage 6 — Coverage cap

Question: push a pass past `WORK_ORDER_MASK_CELL_CAP` — does coverage return null with a logged fallback rather than silently claiming full cover?

## Source-verified cap path

`src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP:762 = 100_000`; `#coverageGridForOrder:801-802` returns `null` when `grid.cells > cap` (also bounded by `MAX_COVERAGE_COLS`). `#noteMaskFallback:768-781` emits a bounded note through a caller-supplied sink. `advanceWorkOrder` uses the sink at `:954-967`: the scheduler's `runScheduler` passes a callback that pushes a `WORK_ORDER_MASK_FALLBACK` **effect** (`scheduler/index.ts:959-965`), converted to a notice by `effects.ts#applyEffects:165-182`. Above the run cap, `doneRuns` falls back to permille bands (`work-orders.ts:1025-1029`); when the grid is null, `:1036-1039` notes the over-cap cell estimate and also uses permille bands.

The older audit's "coverage returned null with no notice" claim is therefore **stale**: a notice is now routed into live state.

## What is broken or missing [source-verified]

The emitted effect has only `code` and `message` (`scheduler/index.ts:960-964`); no `enablingTool`, no structured `cellM`, `cells`, `cap` or `overage` fields. The agent receives prose, cannot compute how far past the cap it went, and gets no suggested alternative tool (F3). No seeded probe drove a >100k-cell order in this audit; the path is source-verified only.

## Fix

Extend the fallback effect with `{ cellM, cells, cap, overage, enablingTool: 'coverage_zone_fallback' }` and document the fallback in `lat.md/scheduler.md#Coverage and zones`. Add a seeded test with an order whose `acres`/`cellM` imply >100k cells asserting the notice's structured fields.

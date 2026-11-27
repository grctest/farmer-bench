# Stage 6 — Cell cap

## Question

Pushing total cells past `WORK_ORDER_MASK_CELL_CAP` (100000): does `coverageGridForOrder` return `null`, does the advance path log a cell-count fallback note, and is it true that `cellM = 1` alone does not trigger fallback?

## Intended contract (docs)

`lat.md/scheduler.md#Coverage and zones:17` — masks are bounded by `WORK_ORDER_MASK_CELL_CAP`. `work-orders.ts:614-621` — above the cell cap (or run cap) `advanceWorkOrder` falls back to permille bands and emits a logged note, while acres-exact progress is unchanged. `lat.md/spatial-internals.md#Level of detail:29` — a `1 → 5 → 10` coarsening ladder governs resolution. Root `README.md:14` — `--cellM 1|5|10`.

## What works

- `coverageGridForOrder:652-665` does return `null` above 100000 cells (line 662) and for non-standard `cellM` (line 656), and also bounds `cols` by `MAX_COVERAGE_COLS` (line 663).
- With a sink supplied, the advance path emits a cell-count reason: probe `F_CELLCAP cellM=1 … notes=["[work-orders] mask cap exceeded; falling back to permille bands: CELLCAP (161874 cells over cap)"]`. At `cellM=5/10` on the same field the grid exists and `notes=[]` — the note is driven by the cell count, not by resolution per se.

## What is broken or missing for an AI agent

- **`cellM = 1` alone does trigger fallback on the shipped opening field (F3).** `createRun({seed:'1'})` has one 40-acre field (probe `A_OPENING_FIELDS acres=[40]`); a 40-acre square is 162,409 cells at 1 m. Probe `A_CELL` shows `cellM=1 gridCells=162409 coverageGrid=NULL` while `cellM=5` (6561) and `cellM=10` (1681) return grids. The agent's finest documented resolution is therefore unusable on the default farm, silently.
- **Silent-null band (F4).** The grid is dropped using the ceiled geometry (`ceil(side/cellM)²`, `grid.ts:63-74`) but the note decision at `advanceWorkOrder:886-891` uses continuous `areaSqM/cellM²`. Probe `F_SILENT_NULL` found `acres=24.675` → `coverageGrid=NULL`, `cells=99856 ≤ 100000`, and `F_SILENT_NULL_NOTES grid=NULL notes=[]`: the grid is dropped with no note at all.
- As with the run cap, the note is never emitted in production because no caller passes `onNote` (F2), and `cellM`/fallback reason are absent from observation (F5).

## Fix

Decide product intent for `cellM=1`: either raise `WORK_ORDER_MASK_CELL_CAP` to cover the default field (~163k cells) or reject `cellM=1` at zone-work-order creation with a `MASK_RESOLUTION_UNSUPPORTED` result naming a supported coarser `cellM` (`registry-work-order-zones.ts:257-260`). Make `coverageGridForOrder` return a reason-bearing result so the note decision uses the same geometry as the grid decision (F4), and surface both through the agent-visible notice/observation (F2/F5).

## Evidence citations

`lat.md/scheduler.md#Coverage and zones:17`, `lat.md/spatial-internals.md#Level of detail:29`, root `README.md:14`; `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP:622`, `#coverageGridForOrder:652-665`, `#advanceWorkOrder:885-893`; `src/farmbench/engine/spatial/grid.ts#createGridRef:45-79`; probes `A_OPENING_FIELDS`, `A_CELL`, `F_CELLCAP`, `F_SILENT_NULL`, `F_SILENT_NULL_NOTES`. Findings F2, F3, F4, F5.

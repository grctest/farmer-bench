# Stage 2 - Order creation

## Path

`start_work_order` (`src/farmbench/tools/registry/scheduler.ts:340`) -> `createOperationWorkOrder` / zoned creation (`src/farmbench/tools/registry-work-orders.ts:998`, `:1121`) -> `createWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:570`).

## What is initialized

`createWorkOrder` only attaches coverage for zoned orders (`work-orders.ts:615-623`):

```
coverage: { cellM: input.cellM ?? 10, doneRuns: [], doneAcres: 0 }
```

with `zoneProgress` initialized to 0 for every zone (`:594-597`). Unzoned orders stay on the legacy acres path (`advanceWorkOrder` branch at `:1167-1185`).

## Is the grid bounded?

The grid is not materialized at creation - only `cellM` and empty runs are stored. Bounding happens per advance in `coverageGridForOrder` (`work-orders.ts:936-972`), which returns null when `grid.cells > WORK_ORDER_MASK_CELL_CAP` (`:970`). So a coverage order is structurally bounded but the bound is enforced lazily, after the full mask has already been allocated in `rasterizeOrderCoverage` (`:1012-1046`).

## What works

`cellM` is validated at the tool boundary to 1/5/10 and stored; zone progress is initialized so later commits are idempotent.

## What is missing

- There is no creation-time check that the order's `acres`/`cellM` will stay under the cell cap, so the agent only discovers an over-cap order at first advance (when the fallback note fires). A creation-time `coverageGridForOrder` check with an explicit refusal or a declared permille path would make the contract visible up front.

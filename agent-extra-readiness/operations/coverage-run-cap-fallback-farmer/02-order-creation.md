# Stage 2 — Order creation

## Question

Does a coverage work order initialize a bounded cell grid, and can the agent reach that path with a fixed seed?

## Intended contract

`lat.md/scheduler.md#Work orders` says `createWorkOrder` builds an order; `lat.md/scheduler.md#Coverage and zones` says `coverageGridForOrder` builds masks bounded by `WORK_ORDER_MASK_CELL_CAP`; `lat.md/state-seams.md#Realism contracts` says zone/grid/coverage shapes are realism-only and absent in standard state.

## Observed (seed 1)

`probe-dispatcher.out` on the **default** (`standard`) run, field `F-001` = 40 acres with **no** `managementZones`/`zones` on the field:

- `start_work_order` with `{operation:'till', fieldId:'F-001', acres:40, zoneId:'Z-1', zoneAcres:40, cellM:1}` returned `ok:true`, id `WO-001`, carrying `zones:[{id:'Z-1',acres:40}]`, `zoneId`, `zoneAcres`, and `coverage:{cellM:1, doneRuns:[], doneAcres:0}` and `zoneProgress:{Z-1:0}`.
- `activate_work_order` with `machineId:'utility_tractor_75', operator:'W-owner'` returned `ok:true`.

So the tool surface (`src/farmbench/tools/registry-work-order-zones.ts#resolveZoneRequest:66-202`, `#planForZoneRequest:235-261`; `src/farmbench/tools/registry-work-orders.ts:261-351`) does let the agent mint a zoned coverage order — and at `cellM:1` on a 40-acre field it is immediately **over** the 100k cell cap (161,874 cells). The agent can vary `cellM` (1/5/10) via `input['cellM'] ?? input['cell_m']` at `registry-work-order-zones.ts:257-259`.

`createWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:346-419`) sets `coverage` only when `zones` resolve (`normaliseZoneInput:428-468`), with `cellM: input.cellM ?? 10`, `doneRuns: []`, `doneAcres: 0`. There is no bound applied at creation: the grid is synthesized later.

## What works

- Bounded validation: `normaliseZoneInput` rejects empty/duplicate zones, non-positive acres and zone-acre sums above order acres (`:428-453`); `createWorkOrder` rejects non-positive acres and bad ticks (`:347-359`).
- `coverageGridForOrder:652-665` does bound the grid when asked: it rejects non-{1,5,10} `cellM`, non-finite/non-positive acres, `grid.cells > WORK_ORDER_MASK_CELL_CAP` (100k) and `grid.cols > MAX_COVERAGE_COLS` (100k), returning `null`.

## What is broken / missing

- `coverageGridForOrder` returns `null` **silently** at the cap — it is a helper, not a notifying sink (F7). The order still stores a `coverage` object with `cellM:1` and empty runs; nothing tells the agent the proposed resolution is un-backable.
- The grid is a **synthetic square** derived from `acres`: `sideM = Math.sqrt(acres * ACRES_TO_SQM)` then `createGridRef(fieldId, sideM, sideM, cellM)` (`work-orders.ts:658-661`), with the source comment "W2-B may later pass real field geometry". It ignores the field's actual `widthM`/`lengthM`, so "cell addressing" is not the real field cell addressing of `lat.md/spatial-internals.md#Cell addressing and hashing` (F6).
- Zoned coverage orders are reachable on `standard` despite the "REALISM only / absent in standard" contract (`lat.md/state-seams.md#Realism contracts`) (F8).

## Fix

At creation, call `coverageGridForOrder`, and if it returns `null`, return a `MASK_UNSUPPORTED`/`CELL_CAP_EXCEEDED` result naming the resolution and cap (or store an explicit `fallbackReason` on `coverage`). Pass real field geometry into the work order and `coverageGridForOrder`. Gate zone/coverage keys on the realism ruleset or update the docs to match reachability.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts:346-419,428-468,610-665`; `src/farmbench/tools/registry-work-order-zones.ts:66-202,235-261`; `src/farmbench/tools/registry-work-orders.ts:261-351`; probe `probe-dispatcher.out` fields `start`, `activate`, `orderCoverage`, `orderZones`; `lat.md/scheduler.md:7-17`, `lat.md/state-seams.md:25-29`.

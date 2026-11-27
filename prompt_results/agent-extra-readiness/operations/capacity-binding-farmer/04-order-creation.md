# Stage 4 — Order creation

## Question

Does `createPlantingWorkOrder` register intent without consuming seed?

## Intended contract (docs)

The audit prompt's stage 4 asks exactly this; `lat.md/scheduler.md#Crew capacity caveat:67` says crop-work tools "bind a runnable machine/operator or queue work rather than charging a `proposed` order that never runs"; `lat.md/tool-domains.md#Work-order tools:29` says `maybeActivateCropWorkOrder` "keeps a proposal when activation cannot bind resources … instead of silently paying for an order the scheduler will never run." `lat.md/crops.md#Nurseries and greenhouses` and `lat.md/crop-operations.md` are the downstream settlement contexts.

## What works

- `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts:64`) performs extensive validation (field, crop, trafficability, seed units, frost gate, inventory lot matching) before it creates any order, and failure paths return the unmodified input state (e.g. lines 73–113, 132–163, 241–258, 757). An unsatisfiable cash path returns `INSUFFICIENT_FUNDS` without charging (`391-400`).
- When the order binds (code `OK`), the seed charge is correct and exactly once: `--seed 1` `probes/out-binding.json` shows seed `400000→240000` (−160000 = `seedUnits`) and one `Crop seed use corn` ledger posting of 144000c (`probes/out-seed-postings.json`).
- Real seed lots are consumed first and posting vs inventory are kept consistent (`registry-work-order-planting.ts:780-843`); the provisional cash path posts a balanced seed/cash entry (`826-843`).

## What is broken or missing for an AI agent

- **Creation is not seed-neutral for an unbound order.** After `maybeActivateCropWorkOrder` returns, lines 761–766 return early only when `seedCostCents === 0` **or** the code is neither `OK` nor `QUEUED`. A `QUEUED` result therefore falls through into the seed-consumption block (780–843). The `--seed 1` probe `probes/out-binding.json` created a second planting order that returned `QUEUED` with `workOrderStatus:'queued'`, `machineId:null`, `operatorId:null` — no slot bound — yet seed went `240000→80000` (−160000). `probes/out-seed-postings.json` shows the second, identical seed posting. The zoned path has the same hole at lines 1061–1085.
- This contradicts both doc anchors above. The agent is told intent is free until a slot exists; in reality seed is committed at creation for a slotless order.

## Fix

1. In `createPlantingWorkOrder`, return `result` immediately whenever the persisted order is not bound — e.g. check `result.data.workOrderStatus` is `active`/`reserved` (read the order from `result.state.workOrders`) instead of admitting `QUEUED` at line 763. Apply the same gate in the zoned builder at line 1064.
2. Move seed consumption to the actual binding event: the scheduler promotion at `engine/scheduler/index.ts:650-651` (or `crop-completion.ts#applyCropWorkOrderCompletion`), guarded once per order id, so seed is debited exactly when a machine/operator slot is committed.
3. Add a regression test that `plant_field` returning `QUEUED` leaves inventory/cash unchanged.

## Evidence citations

`src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder:64,758-766,780-843,1061-1085`; `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder:1463-1543`; `src/farmbench/engine/scheduler/index.ts:650-651`; `--seed 1` probes `out-binding.json`, `out-seed-postings.json`.

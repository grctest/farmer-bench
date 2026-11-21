# Stage 3 — Cutting

Agent goal: start a cut via `manage_forage` and work-order creation, with weather gating and cut timing.

## Intended behavior (design intent)

`lat.md/scheduler.md#Work orders` says work orders are the single mutation path; `lat.md/crops.md#Forage enterprise` says `beginForageCut` starts a cut from seeded weather, with work-order creation in `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` and settlement in `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`. `lat.md/tool-plumbing.md#Work-order variants` describes per-operation work-order tools; `lat.md/catalog-domains.md#Operations catalogs` fixes machine capabilities.

## What works now (verified on seed 1)

- `manage_forage {action:'schedule', operation:'mow_forage', fieldId:'F-001', cropId:'alfalfa'}` creates a valid `proposed` work order with `effectData: {kind:'forage_field', operation:'mow_forage', cropId:'alfalfa', storageId:'barn'}` (`src/farmbench/tools/registry-work-order-forage.ts:40-64` → `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` at :166). Probe confirmed `WO-002` with the correct effectData.
- `WORK_ORDER_OPERATIONS` includes the three forage ops, so creation validates.
- The actual cut state mutation works when activation is forced: with a diagnostic catalog patch granting capabilities, a mow order completed and a windrow appeared (`cutDay: 3`, `moisturePct: 84`, `qualityPct: 78`, `rainHits: 2`). The cut is seeded: initial moisture derives from `dailyWeather(seed, clock.day)` humidity (`src/farmbench/engine/forage.ts:204-208`).
- `applyFieldOperationCompletion` correctly routes `forage_field` orders to `applyForageWorkOrderCompletion` (`src/farmbench/engine/crop-operations.ts:913-926`; `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` at :429-482).

## What is broken or missing now (current source)

- **S1 (still-open, Blocker):** forage work orders cannot be activated with the shipped fleet. Probe: `activate_work_order {id:'WO-002', machineId:'utility_tractor_75', operatorId:'W-owner'}` → `NO_CAPABLE_EQUIPMENT {operation:'mow_forage'}`. The gate is `src/farmbench/tools/registry-work-order-activation.ts:491-502` (`fleetCaps.has(order.operation)` at :496). `EQUIPMENT_OPERATIONS` (`src/farmbench/catalog/equipment.ts:8-25`) still omits `mow_forage`/`rake_forage`/`bale_forage`, machine capabilities are validated against that union (`src/farmbench/catalog/equipment.ts:113`), and `src/farmbench/catalog/data/equipment.json` has no forage capability. Unlike v1, the crop-work binding fix (`agent-readiness/implementation-status.md#Capacity and work-order honesty — fixed`) does not cover forage: `manage_forage schedule` returns `createOperationWorkOrder` directly (`src/farmbench/tools/registry-work-order-forage.ts:55`) and never calls `maybeActivateCropWorkOrder`, so orders stay `proposed`.
- **S4 (still-open, High):** after the cut applies, the completed order is marked `failed`. `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts:1097`) has no `forage_field` early return; a forage effectData carries a `cropId` string (so it passes the crop-reference check at :1151) but reaches `if (effectData.kind !== 'harvest_crop') throw` at :1177-1181. The catch in `src/farmbench/engine/scheduler/index.ts:1156-1172` calls `failCropSettlement` (:75-106), which sets `status: 'failed'`. Probe confirmed `WO-002.status: 'failed'`, `pausedReason: "crop work order WO-002 carries no harvest effect"` and a `CROP_SETTLEMENT_FAILED` notice, even though the windrow exists.
- **S8 (still-open, Medium):** no weather gate on mow scheduling. `createOperationWorkOrder` checks field trafficability for generic ops but nothing in the forage schedule path reads `forecastWeather`/`dailyWeather` before creating a mow order; `beginForageCut` reads weather only *after* the cut decision (`src/farmbench/engine/forage.ts:204-208`).
- There is no direct `cut`/`bale` action on `manage_forage` (only `schedule`, `test`, `budget`, `status`) — `src/farmbench/tools/registry-work-order-forage.ts:39-135` — despite the prompt/design prose referring to a `manage_forage` cut action.

## Exact fixes

- Add `mow_forage`, `rake_forage`, `bale_forage` to `EQUIPMENT_OPERATIONS` in `src/farmbench/catalog/equipment.ts:8` and equip at least one starting machine with those capabilities in `src/farmbench/catalog/data/equipment.json` (or exempt forage ops from the `fleetCaps` gate in `src/farmbench/tools/registry-work-order-activation.ts:496` as `custom_hire` is exempted).
- Add `if (effectData.kind === 'forage_field') return state;` near the top of `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts:1105`, before the crop-ref checks at :1151) so the duplicate settlement pass is a no-op for forage.
- Have `manage_forage schedule` call `maybeActivateCropWorkOrder` (as crop tools do) or return `workOrderId`/`enablingTool` data; add a forecast-based gate/warning when rain is forecast during the cure window.
- Either add direct `cut`/`bale` convenience actions or align docs/prompts with the work-order-only design.

## Citations

- `lat.md/scheduler.md#Work orders` → `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`, `#createWorkOrder`
- `lat.md/crops.md#Forage enterprise` → `src/farmbench/engine/forage.ts#beginForageCut`, `#applyForageWorkOrderCompletion`
- `lat.md/tool-plumbing.md#Work-order variants` → `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
- `lat.md/catalog-domains.md#Operations catalogs` → `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`

# Stage 09 — Harvest execution, bunch units and quality grading

## Scope

Crop-scoped flower cutter + crew hours, integer bunch-denominated lot per cut/zone, persisted florist a/b/c/cull grade, rollback on refusal, per-cut nutrient export, no grain-grade logic.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `harvest_field` whole + zoned; `flower_cutter` in equipment catalog; `configure_machine` |
| Reachable | pass | cutter (`capabilities:["harvest","cut_flowers"]`, scope cut_flowers/sunflower_flowers); crew via `HAND_HARVEST_LABOUR.cut_flowers`; PPE stock |
| Executed | pass | `applyFlowerHarvestCompletion`; zoned `harvestZone` (lot id `L-<field>-<zone>-cut_flowers-Y<year>-cutN`) |
| Effective | pass | `harvestToInventory(... unit: FLOWER_SALE_UNIT ...)` with integer bunches; `grade: evaluateFlowerQuality`; `FLOWER_HANDLING_CLASS`; `moisturePct: null`, `testWeight: null` |
| Observable | pass | grade carried on lot; `get_storage_status` exposes `storageQuality.flowerQuality`; `get_field_status` shows cut counter |
| Settled/durable | pass | lot persisted in `state.inventory`; `harvestSummaries` upsert; invariants validate `flowerQuality` |
| Repeatable | pass | four cuts mint four distinct lots; nutrient export runs per cut |

## Trace

| Element | Detail | Evidence class |
|---|---|---|
| Public tool/action | `harvest_field` (whole-field & zoned) | source-verified |
| Schema | `{fieldId, cropId, acres?, machineId?, headerId?}`; result lot `unit:'bunch'`, `grade` | source-verified |
| Registration | `src/farmbench/tools/registry-work-order-harvest.ts`; machine binding in `scheduler/machine-capability.ts` | source-verified |
| Availability predicate | `flowerStandHarvestReady`; trafficable; flower cutter scope check (`flowerHarvestHeaderAllowed`); cooler serviceable (`flowerCoolingGate`) | source-verified |
| Handler | `applyHarvestCompletion` → `applyFlowerHarvestCompletion` (whole) / `crop-zones.ts#harvestZone` (zoned) | source-verified |
| Engine mutation | `harvestToInventory` (`FL-<orderId>` whole; `L-…-cutN` zoned), `settleCropNutrientsAtHarvest`, `postFlowerCutLabour`, `upsertHarvestSummary` | source-verified |
| Scheduler/Night caller | scheduler activation; `applyCropWorkOrderCompletion` | source-verified |
| Persisted state/invariants | `InventoryLotState.unit/quantity/grade/storageQuality.flowerQuality`; `invariants-sensing-marketing-water.ts#validFlowerQuality`; `flowers.test.ts` | source-verified |
| Observation/alert | `get_storage_status` decay profile; `get_flower_enterprise_budget` cull share | source-verified |
| Ledger/NAV | cut labour debit, lot value = `base_price × valueFactor × bookedHoursFactor`; inventory book value | source-verified |
| Exact symbols | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`; `src/farmbench/engine/crop-zones.ts#harvestZone`; `src/farmbench/engine/harvest.ts#harvestToInventory`; `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT`, `#FLOWER_GRADES`, `#flowerBunchesToPounds`; `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality`; `src/farmbench/engine/labor.ts#postFlowerCutLabour`; `src/farmbench/engine/scheduler/machine-capability.ts` (flower cutter gate) | source-verified |

## Detail

- Integer bunches: `bunches = harvestedYieldPerAcre * field.acres`, passed to `harvestToInventory` in `bunch`; `flowerBunchesToPounds` is used only for nutrient/residue math. No `GRADE_DISCOUNTS` bushel logic is applied to the bunch count.
- Rollback: `applyFlowerHarvestCompletion` returns the unchanged state plus a notice when `flowerCoolingGate` fails (order queued) or when `postFlowerCutLabour` refuses (no lot minted, no cut counter increment, no fallback cash unless owned crew + PPE).
- Yield coupling: `biologicalYieldPerAcre` accumulates `yieldPotentialPerAcre × growthGdd / gddTarget`; because the stand is cut at 0.5× the per-cut target, a legal early-window cut realises ≈50% of the per-cut potential (~1,500 of 3,000 bunch/ac per cut) — see F-11.

## Status

**Pass with economic caveat** — bunch execution, grading and rollback are live; realised yield per cut is ~half the per-cut potential at early-window cuts (F-11). Evidence: `source-verified`; runtime not probed.

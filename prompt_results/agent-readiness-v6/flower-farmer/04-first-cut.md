# Stage 4 — First cut

Audit context: seed `--seed 1` (recorded; not probed), ruleset `realism_v1`, opening scenario `standard`, 40-acre `F-001` (two 20-acre zones), horizon 365 days / 1,460 ticks. Evidence class: `source-verified`.

Scope: `harvest_field` into inventory; verify the cut consumes the correct stand fraction, mints a unique provenance lot, uses a stem/bunch unit rather than `bu`, and leaves the stand open for another cut.

## Verdict

**Functional** for the cut mechanics; the resulting lot is **not holdable at the opening field scale** (FF-06), so the stage does not reach a saleable state in the standard scenario.

## Evidence matrix

| Gate | Required | Public tool/action + schema | Registration / availability | Handler / engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed — harvest | `harvest_field` | `harvest_field` (`fieldId`, optional `zoneId`/`zones`, `acres`) | `fieldWorkToolEntries` order 18 | `createHarvestWorkOrder` → `applyCropWorkOrderCompletion` → `applyFlowerHarvestCompletion` | `runScheduler` completes the order | `WorkOrderState` → inventory lot | `get_work_orders` | — | `tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | source-verified | Pass |
| Readiness gate | flowering + cut window + cuts remaining | `harvest_field` | `createHarvestWorkOrder` | `flowerStandHarvestReady` → `flowerCutWindowAllows` + `cutsThisYear < expectedCutsPerYear` | — | `flowerCutting.cutsThisYear` | `CROP_NOT_MATURE` refusal (data includes stage/day) | — | `engine/phenology.ts#flowerStandHarvestReady` (line 406), `engine/flower-contract.ts#flowerHarvestReady` | source-verified | Pass |
| Re-check at completion | a booking cannot settle out of gate | — | — | `applyFlowerHarvestCompletion` re-checks `flowerStandHarvestReady(rawStand, day, year)` | scheduler completion | throws / refuses if window closed | — | — | `engine/crop-completion.ts#applyFlowerHarvestCompletion` lines 1406–1417 | source-verified | Pass |
| Unit gate | bunch, not `bu` | — | — | asserts `crop.base_price.unit === FLOWER_SALE_UNIT` and `rawStand.yieldUnit === 'bunch'`; `harvestToInventory({unit:'bunch'})` | — | lot `unit: 'bunch'` | `get_inventory` unit | — | `flower-contract.ts#FLOWER_SALE_UNIT`, `crop-completion.ts` lines 1420–1427 | source-verified | Pass |
| Unique lot / provenance | unique lot id per cut | `get_inventory` | — | lot id `FL-${order.id}`; `harvestReport` carries yield/quality history; harvestLog row `bushels: 0` | — | unique inventory id; `harvestSummaries` keyed `fieldId:cropId:yearIndex` | `get_inventory` lot | book value set from engine price × quality × hours factor | `crop-completion.ts` ~lines 1599–1618 | source-verified | Pass |
| Stand fraction | only the cut is taken; stand stays open | `get_field_status` | — | non-final cut: stand reset (`stage:'planted'`, `gddAccrued:0`, `cumulativeQuality:1`, `cutting.cutsThisYear+1`); final cut clears the stand and writes field history | — | `cropStand.flowerCutting.cutsThisYear` | `flowerCutting.cutsThisYear` in field status | — | `crop-completion.ts` lines 1626–1650 | source-verified | Pass |
| Cooler gate at harvest | requires a **serviceable** cooler, not capacity | — | — | `flowerCoolingGate(state)` only checks existence/condition; it does not check capacity | — | order queued with `COOLING_REQUIRED`, stand intact when no cooler | notice names `build_structure`/`repair_structure` | — | `engine/infrastructure-assets.ts#flowerCoolingGate`; `crop-completion.ts` lines 1464–1495 | source-verified | Fail at scale — **FF-06** |
| Per-cut labour | cut labour charged once per crop-year-cut | — | — | `postFlowerCutLabour` (key `year:cut:scope`), or acreage cash fallback with an owner/crew path | scheduler | `extendedSystems.flowerCutLabour.postings` | `get_flower_enterprise_budget` cost stack | labour debit / cash credit | `engine/labor.ts#postFlowerCutLabour` | source-verified | Pass |
| Durable lot | lot survives the next tick | `get_inventory` | — | lot appended to `state.inventory`; invariant hub validates | Night | `inventory` | — | book value | `engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |

## Trace notes

- The first cut consumes only the current stand fraction in the sense that the reversing reset returns the stand to `planted`; the whole stand is cut in one operation on the selected zone (no partial share of the zone).
- The lot quantity is `harvestedYieldPerAcre × field.acres` rounded by `harvestToInventory`. On a 20-acre zone this is tens of thousands of bunches; the cooler is 2,400 bunches.
- `harvestSummaries` aggregates repeat cuts into one row keyed `fieldId:cropId:yearIndex` (`upsertHarvestSummary`), retaining completeness and money reconciliation.
- No stem→bunch conversion happens at cut time because `harvestedYieldPerAcre` is already in `bunch/ac`; `flowerBunchesToPounds` is used only for nutrient removal, residue and cooling mass math.


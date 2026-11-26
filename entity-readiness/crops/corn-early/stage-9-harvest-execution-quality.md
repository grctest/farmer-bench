# Stage 9 — Harvest execution and quality grading (`corn_early`)

**Stage verdict:** Fully functional (technical support). Header scope, combine settings, integer bushels, inherited 56 lb/bu test weight, severe-moisture gate, grade/dockage persistence and rollback-on-rejection are wired. Economic result: not verifiable.

## Evidence matrix

| Material claim | Evidence class | Source symbol / file:line | Result |
|---|---|---|---|
| Matched corn header includes `corn_early` | source-verified | `catalog/data/equipment.json#corn_header_8row.crop_scope:710`; `engine/machinery.ts#headerCoversCrop:527` | Pass |
| `checkMachineConfigure` / combine setting windows live | source-verified | `engine/machinery.ts#checkMachineConfigure:463`, `#COMBINE_SETTING_WINDOWS:1033`; callers `tools/registry-work-order-harvest.ts`, `registry-work-order-activation.ts:852` | Pass |
| `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss` wired into completion | source-verified | `engine/harvest.ts#combineLossFromSettings:189`; `engine/machinery.ts#crackedGrainDockPct:1083`; `crop-completion.ts:995-1000, 1148` | Pass |
| `headerMismatchOutcome`, `rockIngestionOutcome` wired | source-verified | `engine/harvest.ts#headerMismatchOutcome:280`; `crop-completion.ts:1003-1019, 1161`; `harvest.ts#harvestToInventory:430-436` | Pass |
| Integer bushel lot quantities; 56 lb/bu inherited test weight | source-verified | `engine/harvest.ts#harvestToInventory:434-459`; `crop-completion.ts#BUSHEL_LB:136-146`; `crop-quality.ts#grainTestWeightBand:864` (falls back to 56 — CE-08) | Pass (value correct) |
| 22% severe-moisture gate, grade/dockage persisted on lot | source-verified | `catalog/data/grain-handling.json:15`; `crop-completion.ts:1164-1181`; `markets-tool-sell-spot.ts` | Pass |
| Nutrient export reconciled against soil pool (capped) | source-verified | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest:290`; `crop-completion.ts:873` | Pass |
| Rejected work rolls back rather than minting a lot | source-verified | `crop-completion.ts:1397+` failure paths; `harvest.ts#harvestToInventory:419-459` throws on invalid input; `registry.ts` error classification | Pass |
| 195 bu/ac ceiling bounds the lot (not corn's 220) | source-verified | `catalog/data/crops/corn_early.json:59-62`; `crop-completion.ts:577-603` (`catalogMaxYield`), `:1155-1160` | Pass |

## Full trace

**Public tool / action + exact schema.** `harvest_field` (field_work, `*`, generated closed schema; required `[field_id|fieldId]`; optional `headerId`, `cylinderConcaveMm 0-30`, `fanRpm 400-1500`, `groundSpeedKph 2-12`, `rotorSpeedRpm`, `sieveOpeningMm`, `machine_id`, `operator`, `trafficOverride`) — `field-work.ts:375-383`, `tools/registry.ts:277`. `configure_machine` / `manage_harvest` tools publish and bind header/settings (`tools/registry/machinery-configure.ts:125-143`, `tools/registry/harvest-logistics.ts`).

**Registration / availability predicate.** `harvest_field` registered once in `fieldWorkToolEntries`; M/A/E and `*` per tool; header scope checked at order creation and activation (`registry-work-order-activation.ts:837`); `machineGrounded` blocks a broken combine and emits a recovery alert naming `repair_machine` (`lat.md/tools.md:24`).

**Handler.** `createHarvestWorkOrder` validates maturity/PHI, header scope and settings; `applyCropWorkOrderCompletion` computes quality, disease/bee hazard, frost, pollination, worker skill (`crop-completion.ts:1138-1147`), test weight band (`:1151`), and calls `harvestToInventory` (`:1152`).

**Engine mutation.** One graded inventory lot per field (`id:'L-'+order.id`, `productId:'corn_early'`, integer `quantity`, `moisturePct`, `testWeight`, `grade`, `valueCentsPerUnit`, `harvestReport`); stand removed; residue/compaction updated; machinery wear/downtime applied (`:1003-1019`); nutrient export debited (`:873`).

**Scheduler / Night caller.** `runScheduler` completes the order (`scheduler/index.ts:1674`); night market-system applies shrink and grade aging to the stored lot (`market-system.ts:293-399`).

**Persisted state + invariants.** Lot and harvest report hashed; `harvestToInventory` validates safe-integer quantity/value and moisture percentage; `assertStateInvariants` checks inventory and ledger cash (`engine/state/invariants.ts:89`). A non-OK work order result leaves prior state intact.

**Observation / alert.** `get_field_status` publishes stand maturity/stone/compaction/moisture forecast (CE-03 caveat); `get_observation` publishes breakdown alerts with `repair_machine`/`activate_work_order` enabling tools; elevator/harvest rejection codes are specific (`FIELD_NOT_TRAFFICABLE`, `HEADER_MISMATCH`, `NO_CROP`).

**Ledger / NAV settlement.** Harvest itself posts harvest cost/wear via scheduler; lot `valueCentsPerUnit` is a cost basis used by `settledLotPriceCents` (`market-sale-paths.ts:108`). Scoring counts graded inventory lots in NAV (`engine/scoring.ts#computeDetailedNav`).

**Exact source symbols.** `engine/harvest.ts#harvestToInventory:418`, `#combineLossFromSettings:189`, `#headerMismatchOutcome:280`; `engine/machinery.ts#checkMachineConfigure:463`, `#headerCoversCrop:527`, `#COMBINE_SETTING_WINDOWS:1033`, `#crackedGrainDockPct:1083`; `engine/crop-completion.ts:995-1019, 1138-1184`; `engine/crop-quality.ts#grainTestWeightBand:864`.

**Gate assessment.** All seven gates Pass at source level; repeatability not probed. CE-08 is a latent profile-alias drift, not a present value error.

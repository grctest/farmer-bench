# Gate 2 — Immediate and stateful (corn)

Run identity: seed `1`, ruleset `standard`, canonical opening, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon. No runtime probe was authorized.

**Gate verdict: PASS (source-verified).** Every audited corn trigger changes a persisted
record (stand, soil, work order, lot or ledger) on the first settling tick; none is a
notice-only effect.

## Trace tuple

| Element | Corn evidence |
|---|---|
| Public tool/action and schema | Same surface as gate 1 (`plant_field`, `harvest_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `store_grain`, `manage_storage`, `scout_field`, `sell_spot`, `haul_load`, `schedule_delivery`). |
| Registration and availability predicate | `TOOL_REGISTRY` + `availableToolsForState`; field work `M/A/E`; storage actions in every phase; sale tools `M/A/E`. |
| Handler | `createPlantingWorkOrder`, `createHarvestWorkOrder`, the spray/fertilizer work-order creators in `src/farmbench/tools/registry-work-orders.ts`, storage action handlers in `src/farmbench/tools/registry/storage.ts`. |
| Engine mutation | `applyPlantCompletion` (creates stand), `applyHarvestCompletion` (removes stand, mints lot), `applySprayWorkOrder`/`applyFertilizerWorkOrder` (`src/farmbench/engine/crop-operations.ts`), `advanceCropStandTick` (`src/farmbench/engine/phenology.ts`, line 700), `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`, line 140), Night storage passes (`src/farmbench/engine/market-system.ts`, lines 528–769). |
| Scheduler/Night caller | `createSchedulerSystem`; `createAgronomySystem`; `createMarketSystem`; `advanceInfrastructureNight`. |
| Persisted state | First effect per trigger is listed below. |
| Observation/alert | Immediately after the mutation: field status stand fields, notices (silo heating, wet limit, pest contamination, tile blowout), alerts (frost damage, hail, infection, shatter). |
| Recovery action | Replant/spray/dry/aerate/bait/dispose as in gate 1. |
| Buyer/disposal gate | `effectiveGradeForLot`, `lotGradeHoldQuarantineBlock`, `disposeRefusedLot`. |
| Ledger/NAV settlement | Work-order costs post through `postLedgerEntry`; storage/heating losses post to `storage`/`inventory`; growing stand enters NAV via `growingCropValueCents`. |
| Exact source symbol | `src/farmbench/engine/phenology.ts#advanceCropStandTick`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`; `src/farmbench/engine/storage-logistics.ts#advanceStoragePestsNight`. |
| Evidence class | source-verified. |

## First persisted mutation per trigger

| Trigger | First persisted effect | Survivor state |
|---|---|---|
| Late planting | `CropStand.plantingFitness` < 1 and `yieldPotentialPerAcre` reduced by `calibratedPlantingYieldFactor`; post-final-date planting also × 0.7 (`FINAL_PLANTING_VOID_FACTOR`) | Stand persists with its lower potential |
| Frost at V6/VT | `stage: 'failed'`, `deathCause: 'frost'`, `cumulativeQuality ≤ 0.02`, `dailyQuality: 0` (`src/farmbench/engine/agronomy.ts`, failed-stand branch) | Failed stand blocks replant until terminated/replanted |
| Crusting / cold seedbed | Emerged population and `crustLossPct` telemetry; quality reduced | Thin stand, `replantRecommended` |
| Drought/heat at flowering | `qualityHistory` daily record with low `waterQuality`/heat factor; `floweringHotDays` | `cumulativeQuality` falls permanently |
| Waterlogging | Soil water/WFPS and compaction updated; denitrification loss | Compaction and N debit persist |
| N neglect | Soil N pool drawn; `nutrientQuality` in daily record | Soil pool debit persists into next crop |
| Pest/disease | `infectionPressure`, `leafWetnessHours` on the stand; resistance records on work orders | Pressure persists until spray/season end |
| Wet bin entry | Lot gains `wetHoldingHours`/`wetHoldingLimitHours` at bin entry above 15% (`src/farmbench/tools/registry/storage.ts`, line 2744) | Clock advances every phase |
| Wet bin Night | Lot quantity/value reduced and `storage` loss posted; `storageLossPct` raised; grade aged | Loss survives replay |
| Storage pest Night | Lot `pestContaminated: true`, structure `pestPopulation` raised | Contamination persists until paid bait |
| Harvest | Stand removed, lot minted with moisture/grade/`donRiskPct`/storage quality | Lot is the new settlement truth |

No trigger in this list is only a warning or a UI label.

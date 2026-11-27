# Stage 9 — Harvest execution and quality grading

The crop-scoped lifter, stone/bruise dock, PHI/blight downgrade, integer-cwt lot, persisted grade and rollback-on-rejection are live; the lot carries a spurious grain test weight and cure is derived from soil temperature rather than a managed cellar.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `potato_harvester_2row` required; generic harvester rejected | source-verified + committed-artifact | PASS | `equipment.json:746-764`; `machine-capability.ts#harvestImplementCoversCrop:51-59#machineCapabilityVerdict:142-218`; `registry-work-order-activation.ts:816-849` |
| Stone/bruise damage graded | source-verified | PASS | `soil-grading.ts#STONE_SENSITIVE_CROPS:173`; `crop-completion.ts:915-919,1305`; `harvest.ts#rockIngestionOutcome`; `application-constraints.ts#regradedRootGrade` |
| 550 cwt/ac persisted as integer hundredweight | source-verified + committed-artifact | PASS | `potato.json:59-62`; `harvest.ts#harvestToInventory:418-476` (Math.round + safe integer); `crop-completion.ts:1152-1160` (unit `stand.yieldUnit`) |
| Grade persisted on lot (US No.1/No.2/sample) | source-verified | PASS | `crop-quality.ts#potatoCureOutcome:117-122`; `crop-completion.ts:1168-1181`; `harvest.ts:449-467` |
| `potatoBlightPressure` + 10–14 d cure at 13–16 °C drive grade | source-verified | PARTIAL | blight live (`crop-completion.ts:1046-1069`); cure days by soil temp 5/8/14/21 (`crop-quality.ts:99-106`), not a managed 13–16 °C cure |
| Rejected work rolls back rather than minting a lot | source-verified | PASS | `crop-completion.ts` throws before `harvestToInventory` on invalid state; `dispatcher.ts#invokeBatch:1557` transactional rollback |
| Nutrient export reconciles with soil pool | source-verified | PASS | `crop-nutrients.ts#settleCropNutrientsAtHarvest:290`; `crop-completion.ts:873` |
| Grain test weight on potato lot | source-verified | PARTIAL (spurious) | `crop-quality.ts#grainTestWeightBand:864` uses 56 lb/bu fallback for root crop; stored at `crop-completion.ts:1151,1167` |

## Full trace

- **Public tool/action + exact schema.** `harvest_field` (`field_id`, `headerId`, `machine_id`, `operator`, `rockTrapEngaged`; `field_work`, A/E). `configure_machine` for header binding (`machinery-configure.ts:125-143`). Schemas `registry.ts:380-429`.
- **Registration/availability predicate.** Single registration; harvest order refuses immature stand, untrafficable field and frost window (`registry-work-order-harvest.ts:56-110,232-270`); activation enforces header/implement crop scope (`registry-work-order-activation.ts:816-849`).
- **Handler.** `createHarvestWorkOrder` → scheduler completion → `applyCropWorkOrderCompletion:1397`; `harvestQualityOverlay` (potato) + `harvestToInventory:418`; stone rock trap and downtime (`crop-completion.ts:1003-1018`).
- **Engine mutation.** Graded inventory lot with `quantity` (rounded safe integer), `unit` cwt, `storageQuality` (storability/curingDays/storedDay), `grade`, `valueCents`, `harvestReport` (`crop-completion.ts:1152-1230`); nutrient export capped; stand removed/field history appended.
- **Scheduler/Night caller.** `createSchedulerSystem` gates crop completion (`scheduler/index.ts:1674`); Night storability shrink `agronomy.ts:1365` and market Night shrink `market-system.ts:319-377`.
- **Persisted state + invariants.** Lot ids unique (`state/invariants.ts:807`), safe non-negative quantities (`:892-975`), storage compatibility (`:370-420`), crop-stand quality ledger.
- **Observation/alert.** `get_field_status` predicted blight/frost before booking; `sample_lot`/`get_storage_status` read realized lot grade/quality (`observability.ts:123-177`); `market-system.ts` notices for shrink.
- **Ledger/NAV settlement.** Lot value = 1,200¢/cwt × factors incl. 0.8 contract fallback (`crop-completion.ts:1138-1184`); inventory value in NAV (`scoring.ts:452`), inventory haircut `scoring.ts:657`.
- **Exact source symbols.** `engine/harvest.ts#harvestToInventory#rockIngestionOutcome#combineLossFromSettings`, `engine/machinery.ts#checkMachineConfigure#headerCoversCrop`, `engine/scheduler/machine-capability.ts#harvestImplementCoversCrop`, `engine/crop-quality.ts#potatoCureOutcome#harvestQualityOverlay#grainTestWeightBand`, `engine/crop-completion.ts#applyCropWorkOrderCompletion#harvestToInventory`, `tools/registry-work-order-harvest.ts`, `tools/registry-work-order-activation.ts`.
- **Evidence class.** Source-verified; machine/catalog committed-artifact; runtime not re-probed.

## Gate notes

All seven gates PASS for execution/grading; cure-condition control is deferred to F-03, spurious test weight to F-10.

## Stage verdict

**Fully functional (execution/grading), with advisory gaps.** Harvest is real and graded; cellar cure and test-weight hygiene remain open.

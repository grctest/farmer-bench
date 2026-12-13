# Stage 05 - Management practices: best and worst

**Verdict: Partially functional.** Whole-field practices and the hand-harvest labour binding are live. One Medium gap: hives cannot be hired without an apiary, and owned hives are farm-wide (PUM-04).

## Claim under test

Best practice: prepared seedbed at 1.5 lb/ac with 0.85 stand, correct depth/downforce, residue plan, scouting, labels/PHI/REI, an active pollination contract. Worst: wet/frozen seedbed, untrafficable field, miscalibrated planter/sprayer, bloom spray beside foraging hives. Each must change persisted state, blocked work must be recoverable, and hand picking must be a real labour-bound work order (crew, hours, cost per acre) rather than a free action.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| 1.5 lb/ac and depth/downforce | Live | `applyPlantCompletion`/`plantingSeedbedFactor`/`downForceEstablishmentFactor`; `PLANTER_DEPTH.pumpkin` 1 in | source-verified |
| 0.85 stand priced | **Not applied** | `crop-completion.ts:1006` applies the stand fraction only to canola (PUM-05) | source-verified |
| Cold/wet seedbed | Priced | `soilTemperatureGate('pumpkin', ...)` at 12 C; cold seedbeds reduce predicted germination | source-verified |
| Untrafficable field | Degraded / priced | `isTrafficable` gates GDD and work windows; forced passes pay mud wear/fuel | source-verified |
| Planter calibration | Live | `calibration.ts#planterSeedErrorPct` | source-verified |
| Sprayer calibration | Live | `agronomy-spray-efficacy.ts#sprayEfficacyForField`, `sprayer-hygiene.ts#storageEfficacyFactor` | source-verified |
| Label / PHI / REI | Live | `checkApplicationLabel`, `reiEntryOutcome`, `applySprayLabelChecks` (pollinator hazards are strict-mode blocking reasons) | source-verified |
| Bloom spray beside hives | Live on whole-field path | `beeHazardYieldFactor` at `crop-completion-harvest.ts:1096`; `get_field_status.pollination.bloomSprayHiveRisk` at flowering; omitted on the zoned settlement (PUM-02) | source-verified |
| Hand harvest is labour-bound | Live | `scheduler/capacity.ts#HAND_HARVEST_LABOUR.pumpkin` {crew 3, 8 h/ac, 12,000 c/ac}; `registry-work-order-harvest.ts#handHarvestCrewCovers` returns `QUEUED` with `HAND_HARVEST_CREW_REQUIRED` if the crew window is not covered; completion books `cutLabourCents` per acre | source-verified |
| Blocked work recoverable | Live | Work orders queue with enabling tools; `manage_harvest` books custom crews | source-verified |
| Hive is a real capacity input | Partial | Pollination factor is live, but hives cannot be hired without colonies and owned hives count for every field (PUM-04) | source-verified |

## Finding

**PUM-04 (Medium) - no hive-rental path for a grower without an apiary; owned hives are not field-scoped.** `tools/livestock/registry-apiary-contracts.ts#pollinationOffers` returns nothing when the farm has no live colonies, and no tool sells hive service. `bees.ts#effectiveHives` counts every colony for every field. For pumpkin - the crop with the strongest pollination sensitivity - the agent cannot buy the one input that most moves yield unless it runs an apiary.

## Trace

- Plant: `plant_field` -> `createPlantingWorkOrder` -> `applyPlantCompletion`.
- Spray: `spray_field` -> `createSprayWorkOrder` -> `applySprayWorkOrder`.
- Harvest: `harvest_field` -> `createHarvestWorkOrder` (hand-labour gate) -> `applyHarvestCompletion` (labour debit).
- Pollination: `manage_bees` / `manage_apiary_contracts` actions inside the apiary tool.
- Ledger: seed/spray/fuel/wear/labour postings.

# Stage 05 - Management practices: best and worst

**Verdict: Partially functional.** Every whole-field practice mutates persisted state (seedbed, shallow depth, downforce, calibration, labels, header, combine settings, no-till refusal). One Medium gap: a grower who does not own an apiary cannot arrange a hive (CAN-02).

## Claim under test

Best practice is a fine warm seedbed at 5.5 lb/ac with the 0.65 stand, shallow depth/downforce and 7 L/ha reference, hive density at flowering, scouting before spraying, label/PHI/REI compliance and a residue plan. Worst practice is a cold/wet/cloddy seedbed, forced untrafficable ground, a miscalibrated planter (tiny seed magnifies error), a miscalibrated sprayer, bloom insecticide with hives, an unmatched header, or an over-fast combine. Each must change persisted state, blocked work must be recoverable, no-till must refuse `till`, and the hive must be a real capacity input.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| 5.5 lb/ac, shallow depth, downforce | Live | `applyPlantCompletion` + `plantingSeedbedFactor` (population leg converts lb/ac via the 110,000 seeds/lb row) + `downForceEstablishmentFactor`; `PLANTER_DEPTH.canola` = 0.75 in optimum | source-verified |
| 7 L/ha reference | Published only | `canola.json` `fs25_reference_seed_rate {7, L/ha}` surfaced by the planting tool readout; the engine seeds by lb count | source-verified |
| Cold/wet seedbed | Priced | `soilTemperatureGate('canola', ...)` at 5 C; cold seedbeds reduce predicted germination and are reported | source-verified |
| Untrafficable field | Degraded / priced | `isTrafficable` gates GDD and work windows; forced passes pay mud wear/fuel | source-verified |
| Planter calibration | Live | `calibration.ts#planterSeedErrorPct` (12% uncalibrated) folds into the persisted stand population | source-verified |
| Sprayer calibration | Live | `agronomy-spray-efficacy.ts#sprayEfficacyForField`, `sprayer-hygiene.ts#storageEfficacyFactor` | source-verified |
| Label / PHI / REI | Live | `checkApplicationLabel`, `reiEntryOutcome`, `applySprayLabelChecks` | source-verified |
| Bloom insecticide with hives | Live on whole-field path | `beeHazardYieldFactor` at `crop-completion-harvest.ts:1096`; omitted on zoned path (CAN-01) | source-verified |
| Header mismatch | Live | `headerMismatchOutcome` (18% loss + 5% dockage); grain header covers canola | source-verified |
| Combine settings | Live | `combineLossFromSettings` against `COMBINE_SETTING_WINDOWS`; small seed is cracked/dropped by a tight concave or high speed | source-verified |
| No-till refuses `till` | Live | `tillagePolicyFor` + `applyFieldOperationCompletion` refuse a till order on a no-till field | source-verified |
| Blocked work recoverable | Live | Work orders queue with pause reasons; failed input deliveries name `order_input` | source-verified |
| 0.65 stand used | Live | `crop-completion.ts:1006` canola branch; `seedPopulationForCrop` final stand 393,250 | source-verified |
| Hive is real capacity input | Partial | `pollinationFactor` is live, but hives cannot be hired without colonies and owned hives are farm-wide (CAN-02) | source-verified |

## Finding

**CAN-02 (Medium) - no hive-rental path for a grower without an apiary; owned hives are not field-scoped.** `tools/livestock/registry-apiary-contracts.ts#pollinationOffers` returns nothing when the farm has no live colonies, and no tool sells hive service. `bees.ts#effectiveHives` counts every colony for every field, so placement near a specific field is not modelled for owned hives. The agent sees the pollination option only at flowering.

## Trace

- Plant: `plant_field` -> `createPlantingWorkOrder` -> `applyPlantCompletion` -> stand.
- Spray: `spray_field` -> `createSprayWorkOrder` -> `applySprayWorkOrder`.
- Harvest: `harvest_field` -> `applyHarvestCompletion`.
- Tillage: `start_work_order till` -> `applyFieldOperationCompletion`.
- Hive: `manage_bees` (apiary domain) -> colonies -> `effectiveHives`; `manage_bees offers/accept_contract` for rented colonies.
- Ledger: seed/spray/fuel/wear postings only.

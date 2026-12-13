# Stage 05 - Management practices: best and worst

**Verdict: Partially functional.** Every whole-field practice the prompt lists (seedbed, depth/downforce, calibration, labels, header, combine settings, no-till refusal, mulch credit) mutates persisted state. Two Medium gaps remain: a grower who does not own an apiary cannot arrange a hive (SUF-08), and sunflower has no Sclerotinia spray-window alert even though its grade depends on that window (SUF-09).

## Claim under test

Best practice is a warm prepared seedbed at 22,000 seeds/ac with a 0.9 final stand, correct depth/downforce and 143 L/ha reference, hive density at flowering, scouting before spraying, label/PHI/REI compliance and a residue plan compatible with the stubble flag. Worst practice is cold/wet seedbed, untrafficable ground, miscalibrated planter/sprayer, insecticide at bloom with hives, an unmatched header or an over-fast combine. Each must change persisted state; blocked work must be recoverable; a no-till field must refuse `till`; and the hive must be a real capacity input.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| 22,000 seeds/ac and depth/downforce priced | Live | `crop-completion.ts#applyPlantCompletion` -> `plantingSeedbedFactor` (population leg uses `seedRateSeedsPerAcre`) and `crop-interventions.ts#downForceEstablishmentFactor` (0.95 outside 40-150 psi, floored 0.85) | source-verified |
| 143 L/ha reference | Published only | `catalog/data/crops/sunflower.json` `fs25_reference_seed_rate {143, L/ha}` is surfaced by `tools/registry-work-order-planting.ts:1702`; the engine seeds by count (22,000 seeds/ac), not by litres | source-verified |
| Cold/wet seedbed gate | Live | `timing-curves.ts#soilTemperatureGate('sunflower', ...)` at 8 C; cold seedbeds reduce predicted germination and are reported; planting is rejected only at zero predicted seed quality | source-verified |
| Untrafficable field | Refused / degraded | `soil.ts#isTrafficable` gates GDD and work windows; a forced pass pays the mud wear/fuel the scheduler prices | source-verified |
| Planter calibration | Live | `calibration.ts#planterSeedErrorPct` (12% uncalibrated) folds into the persisted stand population | source-verified |
| Sprayer calibration/over-application | Live | `agronomy-spray-efficacy.ts#sprayEfficacyForField` (over-apply + overlap haircut capped at 0.5) and `sprayer-hygiene.ts#storageEfficacyFactor` | source-verified |
| Label / PHI / REI compliance | Live | `application-constraints.ts#checkApplicationLabel`, `reiEntryOutcome`, `tools/work-order-label-checks.ts#applySprayLabelChecks` | source-verified |
| Insecticide at bloom with hives priced | Live on whole-field path | `crop-completion-harvest.ts:1096` `beeHazardYieldFactor`; omitted on zoned path (SUF-04) | source-verified |
| Header mismatch priced | Live | `harvest.ts#headerMismatchOutcome` = 18% field loss + 5% dockage; wrong header must be acknowledged | source-verified |
| Combine settings priced | Live | `harvest.ts#combineLossFromSettings` against `machinery.ts#COMBINE_SETTING_WINDOWS` (concave 4-20 mm, fan 600-1,200 rpm, speed <= 8 kph) | source-verified |
| No-till refuses `till` | Live | `tillage-policy.ts#tillagePolicyFor` + `crop-operations.ts#applyFieldOperationCompletion` refuse a till order on a no-till field | source-verified |
| Blocked work recoverable | Live | Work orders queue with resumable pause reasons; `BIN_FULL` returns the order to the queue with the stand intact (`crop-completion-harvest.ts` bin check) | source-verified |
| Hive is a real capacity input | Partial | `bees.ts#effectiveHives` + `rentedHivesForField` reach `pollinationFactor`; but no hive can be hired without owning colonies, and own hives are counted farm-wide rather than per field (SUF-08) | source-verified |

## Findings

**SUF-08 (Medium) - no hive-rental path for a grower without an apiary; owned hives are not field-scoped.** `tools/livestock/registry-apiary-contracts.ts#pollinationOffers` returns no offers when `state.apiary` has no live colony (`maxHives === 0`), so a sunflower-only farmer cannot hire hives; `manage_bees` exposes `place`/`split`/contract actions but no purchase-of-service. `bees.ts#effectiveHives` counts every farm colony for every field, so "a hive near the field" is not modelled for owned hives (only rented contract colonies are mapped to a field through `apiarySeams`). The agent is shown the option only at flowering.

**SUF-09 (Medium) - no sunflower Sclerotinia spray window or pressure readout.** `pests.ts#CROP_SPRAY_WINDOWS` has `dry_bean`, `barley` and `potato` only, and `cropSprayWindowAlert` uses `cropSprayWindowFor(cropId)`, so no alert fires for sunflower even though `crop-completion-harvest.ts` uses `CROP_SPRAY_WINDOWS.dry_bean` for sunflower's Sclerotinia protectant timing. `get_field_status.sclerotiniaPressure` is published only when `cropStand.cropId === 'dry_bean'`.

## Trace

- Planting: `plant_field` -> `createPlantingWorkOrder` -> `applyPlantCompletion` (seedbed, downforce, depth, calibration, mulch, rotation, establishment bonus) -> stand persisted on `field.cropStand`.
- Spray: `spray_field` -> `createSprayWorkOrder` (label checks, stage recorded from field) -> `applySprayWorkOrder` (efficacy, drift complaint, resistance stamp, PHI/REI stamps).
- Harvest: `harvest_field` -> `applyHarvestCompletion` (header, combine settings, rock ingestion, losses).
- Tillage: `start_work_order till` -> `applyFieldOperationCompletion` (no-till refusal, residue retention, fuel/wear by policy).
- Ledger: seed, spray, fuel and wear post through `postLedgerEntry`; no caller price enters.

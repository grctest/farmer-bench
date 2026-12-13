# Stage 05 - Management practices: best and worst

**Verdict: Fully functional.** Seedbed, depth/downforce, residue/tillage, scouting, fungicide window, labels, header and combine settings all mutate persisted state, and rotation away from sunflower measurably lowers the shared pathogen pressure.

## Claim under test

Best practice: prepared seedbed at 105,000 seeds/ac with 0.875 stand and 80 L/ha reference, correct depth/downforce, compatible residue plan, scouting and a label-compliant fungicide window. Worst: wet/frozen seedbed, untrafficable field, miscalibrated planter/sprayer, unmatched small-grain header that shatters pods. Each must change state; blocked work must be recoverable; rotating away from sunflower must reduce `rotationPathogenPressure` rather than only display it.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Seed rate / depth / downforce | Live | `applyPlantCompletion` -> population leg via `seedRateSeedsPerAcre`; `downForceEstablishmentFactor`; `PLANTER_DEPTH.dry_bean` 1.5 in | source-verified |
| 80 L/ha reference | Published only | `dry_bean.json` `fs25_reference_seed_rate {80, L/ha}` in the planting readout | source-verified |
| Cold/wet seedbed | Priced | `soilTemperatureGate('dry_bean', ...)` at 10 C; cold seedbeds cut predicted germination | source-verified |
| Untrafficable field | Degraded / priced | `isTrafficable` gates GDD and work windows | source-verified |
| Planter calibration | Live | `calibration.ts#planterSeedErrorPct` | source-verified |
| Sprayer calibration | Live | `sprayEfficacyForField`, `storageEfficacyFactor` | source-verified |
| Label/PHI/REI on a failed Sclerotinia programme | Live | `checkApplicationLabel`, `reiEntryOutcome`, `applySprayLabelChecks` | source-verified |
| Fungicide window | Live | `CROP_SPRAY_WINDOWS.dry_bean` around flowering, `cropSprayWindowAlert`, protectant timing priced at harvest | source-verified |
| Unmatched small-grain header | Live | `headerMismatchOutcome` (18% loss + 5% dockage); `grain_header_20ft` covers dry bean | source-verified |
| Combine settings | Live | `combineLossFromSettings` against `COMBINE_SETTING_WINDOWS`; cracked/pod damage docked | source-verified |
| No-till refuses till | Live | `tillagePolicyFor` + `applyFieldOperationCompletion` | source-verified |
| Blocked work recoverable | Live | Work orders queue with enabling tools; seed shortage reports `order_input` | source-verified |
| Rotating away lowers pressure | Live | `rotationPathogenPressure` derives years-since-host from history; a non-host predecessor lowers the factor, and `get_field_status` reads the same value | source-verified |
| 0.875 stand used | **No** | `crop-completion.ts:1006` canola-only (DRY-05) | source-verified |

## Trace

- Plant: `plant_field` -> `createPlantingWorkOrder` -> `applyPlantCompletion`.
- Spray: `spray_field` -> `createSprayWorkOrder` -> `applySprayWorkOrder`.
- Harvest: `harvest_field` -> `createHarvestWorkOrder` -> `applyHarvestCompletion`.
- Tillage: `start_work_order till` -> `applyFieldOperationCompletion`.
- Ledger: seed/spray/fuel/wear postings.

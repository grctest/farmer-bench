# Stage 5 - Management practices: best and worst (`corn_early`)

Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon. No runtime probe: runtime-probed = none; runtime behaviour not re-probed.

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Prepared seedbed, 33,500 seeds/ac, 0.955 final stand | pass | catalog seed rate and stand fraction; `seedPopulationForCrop` -> 31,992.5 final; `finalStandFraction` multiplies yield potential at planting (`crop-completion.ts:1022-1026`) | source-verified |
| 53 L/ha planting reference | pass (provenance-only) | `fs25_reference_seed_rate` 53 L/ha; guide states `provenance-only FS25 rate; not used for planted population` (`observability.ts:1785-1790`) | source-verified |
| Depth / down-force priced | pass | `downForceEstablishmentFactor` (0.95 outside 40-150 psi, extra 0.93/0.95 cases, floor 0.85) re-exported at `crop-completion.ts:488`; `planterDepthIn`/`downForcePsi` persisted on the stand | source-verified |
| Residue managed by tillage/no-till plan | pass | `TILLAGE_POLICIES`, `tillagePolicyFor`; `TILLAGE_FORBIDDEN_OPERATIONS.no_till = ['till','plow']` (`src/farmbench/engine/tillage-policy.ts:71-90`) so a no-till field refuses a till order | source-verified |
| Mulch/no-till residue credit reaches plant pricing | pass | `MULCH_BONUS_CROPS` includes corn_early; `mulchBeforeTill` + roll window -> `establishmentBonusPct` (`crop-completion.ts:985-1019`) | source-verified |
| Scouting before spraying | pass | `sprayThresholdBlock` refuses a spray with no fresh matching scouting read on crops with a pest profile, returning `SCOUT_REQUIRED` with `enablingTool: scout_field` (`src/farmbench/tools/registry/field-work-resistance.ts:118-190`) | source-verified |
| Label / PHI / REI / buffer compliance | pass | `applySprayLabelChecks`, `BLOCKING_LABEL_REASONS` (PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED) (`src/farmbench/tools/work-order-label-checks.ts`); PHI violation downgrades to sample at harvest (`crop-completion-harvest.ts:861-885`) | source-verified |
| Refuge / cleanout | pass | 20% refuge gate on seed orders (`input-market.ts#refugeOrderGate`); grain-path cleanout for specialty cuts (`harvest.ts:653-798`) | source-verified |
| Worst: wet/frozen seedbed | pass | trafficability gate; `trafficOverride` prices mud wear/fuel instead of silently forcing | source-verified |
| Worst: planter out of calibration | pass | `planterSeedErrorPct` folds population error into stand and `unevenEmergencePenaltyPct` into quality (`crop-completion.ts:931-941`) | source-verified |
| Worst: sprayer out of calibration | pass | `sprayEfficacyForField` haircut `min(0.5, overapply + overlap)` (`src/farmbench/engine/agronomy-spray-efficacy.ts`) | source-verified |
| Worst: unmatched header | pass | `headerMismatchAtOrder` refuses at booking; `headerMismatchOutcome` prices 18% loss + 5% dockage if reached (`harvest.ts:435-497`) | source-verified |
| Worst: combine too fast | pass | `combineLossFromSettings` prices concave/fan/ground speed (`harvest.ts:340-412`); `COMBINE_SETTING_WINDOWS` bounds (`machinery.ts:1703+`) | source-verified |
| Worst: flowering spray beside hives | pass | `beeHazardYieldFactor` returns 0.88 when sprayed at bloom with foraging colonies (`crop-quality.ts:2078-2082`), consumed at harvest (`crop-completion-harvest.ts:276, 1229-1235`) | source-verified |
| Blocked work recoverable | pass | work orders queue/pause with `pausedReason`, `enablingTool`; `maybeActivateCropWorkOrder` annotates proposals | source-verified |

## End-to-end trace

| Step | Authoritative symbol | Detail | Evidence class |
|---|---|---|---|
| Tool/schema | `plant_field`, `spray_field`, `fertilise_field`, `harvest_field` | arguments validated at boundary | source-verified |
| Registration/availability | `fieldWorkToolEntries` | one entry each | source-verified |
| Handler | `createPlantingWorkOrder`, `createSprayWorkOrder`, `createFertilizerWorkOrder`, `createHarvestWorkOrder` | gates + pricing | source-verified |
| Engine mutation | `applyPlantCompletion`, `applySprayWorkOrder`, `applyFertilizerWorkOrder`, `applyHarvestCompletion` | persisted stand/field/soil changes | source-verified |
| Scheduler/Night | `runScheduler` binds machine/operator; Night passes settle wear, weather, pests | capacity-bounded | source-verified |
| Persisted state | stand fields, `field.seedbed*`, `lastMulch*`, `lastRoll*`, `sprayApplications`, `rei`, `tenderCleanoutVerified` | no corn_early-only seam |
| Observation | field status, work-order readouts, warnings | actionable |
| Ledger/NAV | fuel/wear/input postings; growing-crop NAV | standard |
| Repeat path | second pass / second season | idempotent order keys |

## Findings

None new for this stage. The management-practice loop is fully supported on the shared corn path.

## Verdict

**Fully functional** (technical support).

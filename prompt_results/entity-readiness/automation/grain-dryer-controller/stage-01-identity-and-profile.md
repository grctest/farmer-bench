# Stage 1 — Identity and profile (`grain_dryer_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Kind published once | `automation-profiles.ts#AUTOMATION_ASSET_KINDS` (line 19) | source-verified |
| 900,000¢ / 70,000¢ / 8 kW / 0.5 h / 0.25 h / 60 acres / `overnight_work_continuation` | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` (125–135) | source-verified |
| Cap 20; scale from persisted acres | `automation-assets.ts#MAX_AUTOMATION_ASSETS` (49), `#scaleFor` (95–102) | source-verified |
| Status exposes condition/due/load | `operations.ts#get_automation_status` (927–969) | source-verified |

## Complete trace

Single `AUTOMATION_ASSET_KINDS` entry; profile is `scaleBasis:'acres'`, `minScale:60`, `ruleKind:'overnight_work_continuation'`, `powerKw:8`, `hoursSavedPerDay:0.5`, `labourHoursStillRequiredPerDay:0.25`. `AUTOMATION_POWER_KW` derives 8 kW (181–190). `get_automation_status` reports condition, `serviceDue`, `wornOut`, `profiles` and load. Invariants: `invariants-extra.ts#assertLeverageState` (319–335) via `invariants.ts:133`. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity and profile (`grain_dryer_controller`)** is **fully functional** against current source. Live symbols for this path include `drying.ts#MAX_DRYING_AIR_TEMP_C`, `automation-effects.ts#autoGrainDrying`, `planDryerBatch`, `dryerBatchFuelGallons`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.

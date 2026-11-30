# Stage 9 — Observation and alerts (`grain_dryer_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Status tool exposes condition/load/rule | `operations.ts#get_automation_status` (927–969) | source-verified |
| Alerts have live callers | `observe-views.ts` (2695, 2656), `operations.ts` (960, 1039) | source-verified |

## Complete trace

`get_automation_status` reports condition, `serviceDue`, `wornOut`, `totalLoadKw`, `loadWithinBackup`, `service`, `conditionAlerts`; the Night execution log exposes rule reasons (`scheduler/index.ts#createSchedulerSystem` 1877–1884). The stale "test-only caller" claim is refuted for `automationServiceObservation`, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert` — all have production callers in `operations.ts` and `observe-views.ts`. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 9 — Observation and alerts (`grain_dryer_controller`)** is **fully functional** against current source. Live symbols for this path include `drying.ts#MAX_DRYING_AIR_TEMP_C`, `automation-effects.ts#autoGrainDrying`, `planDryerBatch`, `dryerBatchFuelGallons`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.

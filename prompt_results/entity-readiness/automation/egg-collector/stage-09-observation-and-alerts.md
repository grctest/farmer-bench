# Stage 9 — Observation and alerts (`egg_collector`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Status tool exposes condition/load/rule | `operations.ts#get_automation_status` (927–969) | source-verified |
| Alerts have live callers | `observe-views.ts` (2695, 2656), `operations.ts` (960, 1039) | source-verified |

## Complete trace

`get_automation_status` reports condition, `serviceDue`, `wornOut`, `totalLoadKw`, `loadWithinBackup`, `service`, `conditionAlerts`; Night execution reasons surface through `scheduler/index.ts#createSchedulerSystem` (1877–1884). The stale "test-only caller" claim is refuted for `automationServiceObservation`, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert` — all have production callers in `operations.ts` and `observe-views.ts`. Evidence: source-verified; runtime not probed.

No finding for this stage.

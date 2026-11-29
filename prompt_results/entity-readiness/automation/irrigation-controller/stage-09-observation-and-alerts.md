# Stage 9 — Observation and alerts (`irrigation_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Status tool exposes condition/load/rule | `operations.ts#get_automation_status` (927–969) | source-verified |
| Alerts have live callers | `observe-views.ts` (2695, 2656), `operations.ts` (960, 1039) | source-verified |
| Observation includes automation | `observe-views.ts` (1085–1087) | source-verified |

## Complete trace

`get_automation_status` reports condition, `serviceDue`, `wornOut`, `totalLoadKw`, `loadWithinBackup`, `service` and `conditionAlerts`; the Night execution log (through `scheduler/index.ts#createSchedulerSystem` 1877–1884) discloses rule reasons including `no_execution_seam`, `power_unavailable` and `needs_activation`. The stale "test-only caller" claim is refuted for `automationServiceObservation`, `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` — all have production callers in `operations.ts` and `observe-views.ts`. The agent can see load and the next enabling tool. Evidence: source-verified; runtime not probed.

No finding for this stage.

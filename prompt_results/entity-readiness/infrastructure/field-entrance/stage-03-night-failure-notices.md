# Stage 3 - Night failure and notices

Verdict: **fully functional** (source-verified, not re-probed).

## Evidence matrix

| Element | Surface / symbol | Evidence | Result |
| --- | --- | --- | --- |
| Night caller | `runNightAutomations` -> `advanceInfrastructureNight(state, clock, seed)` - automation.ts:501 | source-verified | pass |
| Night pass | `advanceInfrastructureNight` - infrastructure-assets.ts:3093-3230 | source-verified | pass |
| Risk formula | `min(0.9, ((100-condition)/100)*0.2 + overdue*0.002)` - infrastructure-assets.ts:3112-3115 | source-verified | pass |
| Applies to uninspected overdue | skips failed, skips inspected-this-year, skips `day < dueDay` - infrastructure-assets.ts:3107-3110 | source-verified | pass |
| Condition penalty on failure | `conditionPct: max(0, conditionPct-15)` - infrastructure-assets.ts:3129 | source-verified | pass |
| Due notice | `INFRASTRUCTURE_INSPECTION_DUE`, stamped `lastDueNoticeYearIndex` - infrastructure-assets.ts:3134-3146,3197-3207 | source-verified | pass |
| Failure notice | `INFRASTRUCTURE_FAILED` + kind code `INFRASTRUCTURE_FAILED_FIELD_ENTRANCE` - infrastructure-assets.ts:3198-3223 | source-verified | pass |
| Enabling tool in notice | `repair_infrastructure_asset` / `inspect_infrastructure_asset` - infrastructure-assets.ts:3202-3207,3222 | source-verify | pass |
| State change accompanies notice | failure mutates asset; due notice only stamps a notice-suppression field | source-verified | pass |

## Trace

At Night, for each non-failed, not-yet-inspected-this-year asset past its due
day, the engine draws from the `machinery` stream keyed
`infrastructure-night:<yearIndex>:<id>` and, on a hit, marks the asset failed,
stamps the failure date, and drops condition by 15. It then emits a due notice
once per asset per year and a failure notice per failed/flagged asset, each
naming the enabling tool. The pass finishes through the storage night tail
(runoff stamps for newly failed drainage fields, dust advisories, explosions).

## Notes

- A due notice changes only `lastDueNoticeYearIndex` (a suppression stamp) - by
  design it is a reminder, and the failure path is the one that mutates real
  state. This is acceptable, not a "notice with no state change" defect.

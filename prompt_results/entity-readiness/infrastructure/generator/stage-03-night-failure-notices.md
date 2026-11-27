# Stage 03 — Night failure and notices — generator

**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Night risk formula is exact | source-verified | infrastructure-assets.ts:1408-1411 |
| Seeded night stream | source-verified | infrastructure-assets.ts:1412-1418 |
| Condition loss `max(0, condition-15)` at Night | source-verified | infrastructure-assets.ts:1425 |
| INFRASTRUCTURE_FAILED / INSPECTION_DUE notices | source-verified | infrastructure-assets.ts:1457-1495 |
| Kind-specific notice with enabling tool | source-verified | infrastructure-assets.ts:1479-1493; infrastructure-service.ts:238-242 |
| Live Night caller | source-verified | automation.ts:374-385; scheduler/index.ts:1858 |

## Trace

- **Scheduler/Night caller:** `runNightAutomations(state, clock, seed='farmbench')` calls `advanceInfrastructureNight(state, clock, seed)` first (automation.ts:382-385); the scheduler invokes `runNightAutomations` at scheduler/index.ts:1858.
- **Engine mutation:** `advanceInfrastructureNight` (infrastructure-assets.ts:1394-1496) skips assets already failed or inspected this year, applies risk `min(0.9, ((100-condition)/100)*0.2 + overdueDays*0.002)` with `uniform(seed,'machinery',clock.day,'infrastructure-night:<year>:<id>',0)`, and on failure sets `failed/failedYearIndex/failedDay` plus `conditionPct = max(0, conditionPct-15)` (:1419-1427). A failed draw is never silent: notices are emitted for every flagged (failed or overdue-uninspected) asset.
- **Notices:** each failure notice carries `failedAssetIds:[id]` and `enablingTool:'repair_infrastructure_asset'` (:1472-1477); a second kind-specific notice uses `infrastructureFailureCode(kind)` = `INFRASTRUCTURE_FAILED_{KIND}` with the same fields (:1479-1493). The due notice carries no enabling tool (F-04).
- **Persisted state / invariants:** asset stamps survive the tick; `assertInfrastructureState` requires failure date completeness (:1344-1351).

Not runtime-probed. The seeded draw paths are source-verified but no dispatcher/Night run was executed.

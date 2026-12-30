# 3. Night failure and notices

## Scope

Verify `advanceInfrastructureNight` (called from `automation.ts`) applies the
risk `min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)` to uninspected
overdue assets and emits `INFRASTRUCTURE_FAILED`/`INFRASTRUCTURE_INSPECTION_DUE`
notices. A silent failure or a notice with no state change is a finding.

## Verdict

**Functional.** The Night pass is live on the scheduler's Night phase via
`runNightAutomations` → `advanceInfrastructureNight`. It applies the exact
0.9-capped formula, skips already-failed assets and assets inspected this crop
year, sets `failed` plus the −15 condition loss, and emits the general failure
notice, a kind-specific failure notice, and the once-per-year inspection-due
notice; every notice carries `enablingTool` and the failed asset id. No silent
failure was found. The only defect is the overdue value feeding the formula
(FENCE-01).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Night wiring | pass | source-verified | `runNightAutomations` (`automation.ts` 565–575) calls `advanceInfrastructureNight(state, clock, seed)` first; `createSchedulerSystem` calls `runNightAutomations` only when `completedClock.phase === 'night'` (`scheduler/index.ts` 2324–2330) |
| Risk formula | pass | source-verified | `advanceInfrastructureNight` (`infrastructure-assets.ts` 3380–3400): `risk = Math.min(0.9, ((100 - asset.conditionPct)/100) * 0.2 + overdueDays * 0.002)` |
| Eligibility | pass | source-verified | skips `failed === true`, `lastInspectedYearIndex === clock.yearIndex`, and `clock.day < asset.dueDay` |
| Seeded draw | pass | source-verified | `uniform(seed, 'machinery', clock.day, \`infrastructure-night:${clock.yearIndex}:${asset.id}\`, 0)`; no seed skips the roll |
| Failure state | pass | source-verified | on `draw < risk`: `failed: true`, `failedYearIndex`, `failedDay`, `conditionPct: max(0, conditionPct - 15)` |
| General failure notice | pass | source-verified | `INFRASTRUCTURE_FAILED`, `failedAssetIds: [asset.id]`, `enablingTool: 'repair_infrastructure_asset'` |
| Kind notice | pass | source-verified | `infrastructureFailureCode(kind)` → `INFRASTRUCTURE_FAILED_FENCE`, same ids/tool; code is not in `NOTICE_TOOL_BY_CODE`, so severity defaults `low` (FENCE-12) |
| Due notice | pass | source-verified | `INFRASTRUCTURE_INSPECTION_DUE`, `enablingTool: 'inspect_infrastructure_asset'`; once per asset per year through `lastDueNoticeYearIndex` |
| Dedup / re-notify | pass | source-verified | failure notices dedup by `lastFailureNoticeYearIndex`; repair clears both stamps via `withoutNoticeStamps` (`infrastructure-assets.ts` 324–342) |
| Notice -> alert | pass | source-verified | `noticeEnablingTool` honours `notice.enablingTool` and falls back to `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts` 5918–5949); `buildObservation` keeps actionable notices |
| Silent failure | none | source-verified | every newly failed asset is in `failureNoticeCandidates` and gets a notice that same Night |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | no direct tool — Night system only (`observation` exposes the result) | source-verified |
| Exact schema | n/a; notice envelope is `NoticeState` (id, day, yearIndex, phase, code, message, optional `failedAssetIds`, `enablingTool`) | source-verified |
| Availability predicate | runs every Night when `state.extendedSystems.infrastructure.assets` is non-empty and a seed is supplied | source-verified |
| Dispatcher | n/a (no tool call) | source-verified |
| Handler | `advanceInfrastructureNight` (`infrastructure-assets.ts` 3379–3545), invoked by `runNightAutomations` | source-verified |
| Engine mutation | updates `assets[i]` `failed`/condition and notice stamps; calls `applyInfrastructureServiceDerates`, `applyPumpDependentOrderExposure`, `applyStorageNightTail` | source-verified |
| Scheduler/Night caller | `createSchedulerSystem` (`scheduler/index.ts` 2326) → `runNightAutomations` (`automation.ts` 574) | source-verified |
| Persisted state & invariants | `failed` + `failedYearIndex`/`failedDay`, `lastFailureNoticeYearIndex`, `lastDueNoticeYearIndex`, `conditionPct`; validated by `assertInfrastructureState` | source-verified |
| Observation/alert | `buildObservation` → `noticeEnablingTool`, `observation.infrastructure.assetWatch` and `assets`; alert severity from `HIGH_SEVERITY_NOTICE_CODES` (`INFRASTRUCTURE_FAILED` is high) | source-verified |
| Ledger/NAV settlement | no direct cash; failure lowers NAV via `infrastructureAssetNavValueCents` (condition × basis − repair cost) | source-verified |
| Exact source symbols | `advanceInfrastructureNight`, `infrastructureFailureCode`, `infrastructureOverdueDays`, `runNightAutomations`, `NOTICE_TOOL_BY_CODE`, `noticeEnablingTool` | source-verified |

## Notes

- The Night pass uses the same `infrastructureOverdueDays` helper as inspection,
  so the year-boundary defect (FENCE-01) compounds: an asset inspected on its
  day-140 due day is rolled at 73% failure risk on day 140 of the next year.
- The `failedAssetIds` notice field is declared on `NoticeState` as
  `readonly string[]` in one module augmentation and `readonly string[]` in the
  emitted object; `assertStateInvariants` does not bound its length. Low risk
  since it is always a single id here.

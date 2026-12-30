# 3. Night failure and notices

## Scope

Verify `advanceInfrastructureNight` (called from `automation.ts`) applies the
risk `min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)` to uninspected
overdue assets and emits `INFRASTRUCTURE_FAILED`/`INFRASTRUCTURE_INSPECTION_DUE`
notices. A silent failure or a notice with no state change is a finding.

## Verdict

**Partially functional.** The Night gate, risk formula, −15 failure loss,
kind-specific failure notice, due notice, per-year notice suppression and
`failedAssetIds` / `enablingTool` all resolve and are live. The overdue input to
the risk is inflated by a year after an inspection (CULVERT-01), so a healthy
culvert inspected on schedule can fail at 73% on its next due night.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Live caller | pass | source-verified | `scheduler/index.ts#createSchedulerSystem` (~2325) calls `runNightAutomations` on the Night phase with the run seed → `automation.ts#runNightAutomations` (line 574) calls `advanceInfrastructureNight(state, clock, seed)` |
| Gate condition | pass | source-verified | skips failed assets, skips assets already inspected this year (`lastInspectedYearIndex === clock.yearIndex`), skips `clock.day < asset.dueDay` |
| Risk formula | pass | source-verified | `Math.min(0.9, ((100 − conditionPct) / 100) * 0.2 + overdueDays * 0.002)` (`infrastructure-assets.ts` ~3405) |
| Seeded draw | pass | source-verified | `uniform(seed, 'machinery', clock.day, 'infrastructure-night:${clock.yearIndex}:${asset.id}', 0)` — year-scoped |
| Failure mutation | pass | source-verified | sets `failed:true`, `failedYearIndex`, `failedDay`, `conditionPct: Math.max(0, condition − 15)` |
| State mutation with notice | pass | source-verified | `inspected` array is written back whenever `changed` is true; the notice is built from the same `flagged` list |
| `INFRASTRUCTURE_FAILED` notice | pass | source-verified | code `INFRASTRUCTURE_FAILED`, message `culvert <id> failed; use repair_infrastructure_asset`, `failedAssetIds: [id]`, `enablingTool: 'repair_infrastructure_asset'` |
| Kind-specific notice | pass | source-verified | `INFRASTRUCTURE_FAILED_CULVERT` via `infrastructureFailureCode('culvert')`, same ids/enabling tool |
| `INFRASTRUCTURE_INSPECTION_DUE` notice | pass | source-verified | only for non-failed, uninspected-this-year, missing-this-year due-notice assets; `enablingTool: 'inspect_infrastructure_asset'`; `lastDueNoticeYearIndex` prevents repeats |
| Notice dedup | pass | source-verified | `lastFailureNoticeYearIndex` / `lastDueNoticeYearIndex` set on the asset; unique notice ids |
| Overdue source | **fail** | source-verified | uses `infrastructureOverdueDays`, which is 365 days too high after an on-time inspection (CULVERT-01) |
| Silent failure | none found | source-verified | failure always sets state and emits `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_CULVERT` |
| Follow-on runoff | pass | source-verified | a newly failed field-scoped drainage asset stamps a drainage runoff notice (stage 07) with `enablingTool: 'repair_infrastructure_asset'` |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | none (Night system pass, no agent action) | source-verified |
| Exact schema | n/a (not a tool) | source-verified |
| Availability predicate | runs only when `completedClock.phase === 'night'` | source-verified |
| Dispatcher | n/a | source-verified |
| Handler / engine | `infrastructure-assets.ts#advanceInfrastructureNight` (3379–3550) | source-verified |
| Scheduler/Night caller | `scheduler/index.ts` `createSchedulerSystem` → `runNightAutomations` (`automation.ts` 565–620) → `advanceInfrastructureNight` | source-verified |
| Persisted state & invariants | `failed`, `failedYearIndex`, `failedDay`, `lastDueNoticeYearIndex`, `lastFailureNoticeYearIndex`, `conditionPct` in `extendedSystems.infrastructure.assets`; `assertInfrastructureState` requires `failedYearIndex`/`failedDay` when `failed` | source-verified |
| Observation/alert | notice projection maps `INFRASTRUCTURE_FAILED` → `repair_infrastructure_asset` (explicit `notice.enablingTool`); severity high (`HIGH_SEVERITY_NOTICE_CODES`); `get_infrastructure_status` and `assetWatch` show `blocked` | source-verified |
| Ledger/NAV | no cash post; NAV write-down via `infrastructureAssetNavValueCents` (condition 85 + repair 15,000c → 70,000c at registration basis 100,000c) | source-verified |
| Exact source symbols | `advanceInfrastructureNight`, `infrastructureFailureCode`, `infrastructureOverdueDays`, `uniform`, `applyInfrastructureServiceDerates`, `applyPumpDependentOrderExposure` | source-verified |

## Notes

- `advanceInfrastructureNight` always ends with `applyPumpDependentOrderExposure`
  and `applyStorageNightTail`; for a culvert only the drainage runoff tail
  applies (a newly failed field-scoped culvert stamps water/soil runoff).
- Notice ids are unique per year/day/index via `uniqueNoticeId`; the due and
  failure notices are suppressed to once-per-asset-per-year. A construct repair
  that keeps `lastFailureNoticeYearIndex` can suppress a second same-year
  failure notice (CULVERT-12).
- `get_infrastructure_status`'s `enablingTool` is `repair_infrastructure_asset`
  when `failed` and `inspect_infrastructure_asset` when overdue; observation
  honours the notice's explicit `enablingTool` (`observe-views.ts` 7749).

# 2. Inspection and condition decay

## Scope

Verify `inspectInfrastructureAsset` uses
`min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` with the seeded
`machinery` stream `infrastructure:<id>`; on a failed draw it sets
`failed`/`failedYearIndex`/`failedDay` and applies the `max(0, conditionPct − 15)`
loss to a newly failed asset. Confirm `advanceInfrastructureNight` applies the
same loss on a Night-detected failure, and that a passed inspection updates
`lastInspectedDay`/`lastInspectedYearIndex`. Check the due-day clock advances
across a year boundary.

## Verdict

**Partially functional.** The inspection formula, seeded draw, failure stamps
and `−15` penalty match the spec, the passed-inspection stamps are written, and
`advanceInfrastructureNight` applies the same `−15` on a Night failure. Two
defects undermine the loop: the overdue clock never resets after an on-time
inspection (GATE-01), and infrastructure assets have no passive condition decay,
so a freshly registered gate's inspection risk is exactly zero (GATE-03).
Re-inspecting a failed gate can also report `OK` (GATE-09).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Inspection risk formula (0.95 cap, 0.3 condition term, 0.002 overdue term) | pass | source-verified | `infrastructure-assets.ts#inspectInfrastructureAsset` 1088–1093 |
| Seeded draw on the `machinery` stream | pass (year caveat) | source-verified | `uniform(seed, 'machinery', state.clock.day, 'infrastructure:' + assetId, 0)` at 1094–1101; omits `yearIndex` (GATE-14) |
| Failure stamps + −15 on a newly failed asset | pass | source-verified | `newlyFailed = failed && existing.failed !== true`; sets `failed`, `failedYearIndex`, `failedDay`, `conditionPct: max(0, c − 15)` at 1104–1117 |
| No second −15 on re-inspection | pass | source-verified | `newlyFailed` guard; Night skips failed assets at 3394 |
| Passed inspection updates `lastInspectedYearIndex` / `lastInspectedDay` | pass | source-verified | written unconditionally at 1106–1107 |
| Passed inspection clears the due-notice stamp | pass | source-verified | `withoutDueNoticeStamp(existing)` at 1105 |
| Night failure loss matches inspection loss | pass | source-verified | `advanceInfrastructureNight` `-15` at 3412 (`conditionPct: max(0, asset.conditionPct - 15)`) |
| Overdue clock across a year boundary | **fail** | source-verified | `infrastructureOverdueDays` returns `(year − origin)×365 + day − dueDay`; an on-time year-0 inspection is overdue again from day 141 and ≈226 days at year 1 day 1 (GATE-01) |
| Passive condition decay | **fail** | source-verified | `structuresWearNight` touches only `state.structures` and manure storage; `conditionPct` is only lowered by failure or weather/flood (GATE-03) |
| Re-inspect of an already-failed asset | **partial** | source-verified | returns `failed: draw < risk` (not persisted `failed`) so `OK { failed: false }` is possible (GATE-09) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `inspect_infrastructure_asset` (`action: 'inspect_infrastructure'`, domain `operations`, phase `M/A/E`, order 59.92, hand-written schema `{assetId}`) | source-verified |
| Availability predicate | phase `M/A/E`; no `available` / `prerequisite`; requires the dispatcher `context.seed` (supplied from `session.run.seed` in `dispatcher.ts` 1578–1583) | source-verified |
| Dispatcher | `invokeToolCore` → validation → `tool.invoke(state, args, { seed, ... })`; missing seed returns `VALIDATION_ERROR` | source-verified |
| Handler | `registry/infrastructure.ts` 273–315 calls `inspectInfrastructureAsset(state, assetId, context.seed)` and returns `code: result.failed ? 'INSPECTION_DEFECT' : 'OK'` with `{ asset, failed }` | source-verified |
| Engine mutation | `inspectInfrastructureAsset` (`infrastructure-assets.ts` 1075–1140): sets `lastInspectedYearIndex/Day`, clears the due-notice stamp, and on `newlyFailed` sets `failed`/`failedYearIndex`/`failedDay` and `conditionPct: max(0, c − 15)`; returns state through `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | `advanceInfrastructureNight` (`infrastructure-assets.ts` 3379) is called from `runNightAutomations` (`automation.ts` 574), which `createSchedulerSystem` runs on the Night phase (`scheduler/index.ts` 2326) | source-verified |
| Persisted state & invariants | `extendedSystems.infrastructure.assets[i].conditionPct`, `lastInspectedYearIndex`, `lastInspectedDay`, `failed`, `failedYearIndex`, `failedDay`; `assertInfrastructureState` requires failure dates to pair | source-verified |
| Observation/alert | `get_infrastructure_status` discloses condition/overdue/failed; `observation.infrastructure.assetWatch` and `gates`; `INFRASTRUCTURE_INSPECTION_DUE` / `INFRASTRUCTURE_FAILED` notices | source-verified |
| Ledger/NAV settlement | inspection posts no cash; condition change flows to the single NAV pricer (`infrastructureAssetNavValueCents`) and to `infrastructureKindFactor`/`theftExposureFactor` | source-verified |
| Exact source symbols | `inspectInfrastructureAsset`, `infrastructureOverdueDays`, `infrastructureDaysUntilDue`, `uniform` | source-verified |

## Notes

- With no passive decay and an on-time inspection, `((100−100)/100)×0.3 = 0`
  and `overdue = 0`, so the first-year inspection of a fresh gate is a
  guaranteed pass. The condition can only fall from storm/flood damage (stage 7)
  or from a failed inspection/Night roll driven by overdue days.
- The Night roll keys its draw on `infrastructure-night:${yearIndex}:${id}`
  while the manual inspection omits the year; see GATE-14.


# 3. Night failure and notices

## Scope

Verify `advanceInfrastructureNight` (called from `automation.ts`) applies the
risk `min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)` to uninspected
overdue assets and emits `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE`
notices. A silent failure or a notice with no state change is a finding.

## Verdict

**Partially functional.** The Night pass runs on the Night phase through the
scheduler, rolls the exact risk with the seeded stream, mutates the asset,
emits `INFRASTRUCTURE_FAILED`, the kind-specific
`INFRASTRUCTURE_FAILED_FIELD_ENTRANCE` and `INFRASTRUCTURE_INSPECTION_DUE`
notices, and suppresses repeat notices per asset/year. It inherits the FE-01
overdue-clock error (a healthy entrance can fail at 73% on its next annual due
day) and the FE-12 construct-repair notice-stamp residue.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Night caller | pass | source-verified | `scheduler/index.ts` runs `runNightAutomations` when `completedClock.phase === 'night'` (~2320–2335); `automation.ts#runNightAutomations` calls `advanceInfrastructureNight(state, clock, seed)` at line 574 |
| Seeded stream | pass | source-verified | `uniform(seed, 'machinery', clock.day, 'infrastructure-night:${clock.yearIndex}:${asset.id}', 0)` (3410–3420) |
| Failure predicate | pass (with FE-01) | source-verified | skips failed, skips assets inspected this year, requires `clock.day >= asset.dueDay`; risk `Math.min(0.9, ((100−conditionPct)/100)*0.2 + overdueDays*0.002)` (~3395–3410) |
| Failure mutation | pass | source-verified | sets `failed: true`, `failedYearIndex`, `failedDay`, `conditionPct: Math.max(0, asset.conditionPct − 15)` (~3420–3430) |
| Due notices | pass | source-verified | `dueCandidates` filters uninspected, `day >= dueDay`, `lastDueNoticeYearIndex !== yearIndex`; stamps `lastDueNoticeYearIndex` and emits `INFRASTRUCTURE_INSPECTION_DUE` with `enablingTool: 'inspect_infrastructure_asset'` (~3440–3515) |
| Failure notices | pass | source-verified | `failureNoticeCandidates` filters `failed === true && lastFailureNoticeYearIndex !== yearIndex`; emits `INFRASTRUCTURE_FAILED` (`failedAssetIds`, `enablingTool: 'repair_infrastructure_asset'`) plus kind code from `infrastructureFailureCode('field_entrance')` = `INFRASTRUCTURE_FAILED_FIELD_ENTRANCE` (~3460–3515) |
| Notice/state coupling | pass | source-verified | notices are emitted only when the asset is flagged in the same pass; the failure notice follows the state mutation; `flagged` is derived from `inspected` |
| Repeat suppression | pass | source-verified | `lastFailureNoticeYearIndex` / `lastDueNoticeYearIndex` stamped the same Night; same-year repeat suppressed |
| Year-boundary risk | **fail** | source-verified | FE-01 makes `overdueDays` 365 on year 1 day 180 after a year-0 inspection, so a healthy entrance rolls 0.73 |
| Storm/flood interaction | pass | source-verified | `applyStructureWeatherDamage` / `applyFloodAssetExposure` set `failed` through `failedAssetStamp` when condition ≤ 20; the notice for those events is `STRUCTURE_STORM_DAMAGE` / `FLOOD_ASSET_DAMAGE` (stages 07) |
| Settled/durable | pass | source-verified | mutation persists in `extendedSystems.infrastructure.assets`; `assertInfrastructureState` requires `failedYearIndex` + `failedDay` whenever `failed` |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | none directly; Night system pass | source-verified |
| Scheduler/Night caller | `createSchedulerSystem` → `runNightAutomations` → `advanceInfrastructureNight` | source-verified |
| Engine mutation | `infrastructure-assets.ts#advanceInfrastructureNight` (3379–3520): cloned `inspected` array, failure roll, due-notice stamping, failure-notice stamping, `applyInfrastructureServiceDerates`, notice append, then `applyStorageNightTail` and `applyPumpDependentOrderExposure` | source-verified |
| Persisted state & invariants | `failed`, `failedYearIndex`, `failedDay`, `lastDueNoticeYearIndex`, `lastFailureNoticeYearIndex`, condition write | source-verified |
| Observation/alert | `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_FAILED_FIELD_ENTRANCE`, `INFRASTRUCTURE_INSPECTION_DUE` notices; `enablingTool` carried on each; asset watch row turns `blocked` | source-verified |
| Ledger/NAV | no cash at Night; failure writes condition down −15 and the NAV pricer accounts for it (stage 09) | source-verified |
| Exact source symbols | `advanceInfrastructureNight`, `infrastructureOverdueDays`, `infrastructureFailureCode`, `runNightAutomations`, `uniform` | source-verified |

## Notes

- `advanceInfrastructureNight` also stamps `lastDueNoticeYearIndex` and
  `lastFailureNoticeYearIndex`; both are cleared by
  `repairInfrastructureAsset` (`withoutNoticeStamps`) and by
  `clearLinkedStorageFailure`, but **not** by `applyInfrastructureConstruction`
  (FE-12).
- The Night roll is only attempted when `seed` is non-empty; the scheduler
  passes the run seed from `context.seed`, so a standard run always seeds it.
- A failed asset is skipped by the Night failure roll, so a failure is charged
  the −15 condition penalty once, not every Night.

## Evidence class

`source-verified`. No runtime probe was run.

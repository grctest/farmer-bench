# 3. Night failure and notices

## Scope

Verify `advanceInfrastructureNight` (called from `automation.ts`) applies the
risk `min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)` to uninspected
overdue assets and emits `INFRASTRUCTURE_FAILED`/`INFRASTRUCTURE_INSPECTION_DUE`
notices. A silent failure or a notice with no state change is a finding.

## Verdict

**Partially functional.** The Night pass is a live scheduler step, applies the
stated risk to uninspected overdue assets, applies the same 15-point condition
loss, and emits both the general and kind-specific failure notices plus the due
notice, each carrying an `enablingTool`. Two issues: the overdue input is
inflated after a year boundary (PUMP-01), so the roll saturates on the first
night of the annual due day; and the failure consequence for an in-flight
irrigation order is notice-only (PUMP-02).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Live Night caller | pass | source-verified | `automation.ts#runNightAutomations` calls `advanceInfrastructureNight(state, clock, seed)` first (574); scheduler invokes `runNightAutomations` on `completedClock.phase === 'night'` (`scheduler/index.ts` 2324–2335) |
| Risk formula | pass | source-verified | `risk = Math.min(0.9, ((100 − asset.conditionPct)/100)*0.2 + overdueDays*0.002)` (`infrastructure-assets.ts` 3395–3400) |
| Preconditions | pass | source-verified | skips `asset.failed === true`, skips `lastInspectedYearIndex === clock.yearIndex`, skips `clock.day < asset.dueDay` (3391–3395) |
| Failure state change | pass | source-verified | sets `failed`, `failedYearIndex`, `failedDay`, and `conditionPct = max(0, conditionPct − 15)` (3406–3417) |
| Seed stream | pass | source-verified | `uniform(seed, 'machinery', day, 'infrastructure-night:${yearIndex}:${id}', 0)` (3401–3407) |
| Failure notice | pass | source-verified | `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_<KIND>` (`infrastructureFailureCode`), each with `failedAssetIds` and `enablingTool: 'repair_infrastructure_asset'` (3495–3542) |
| Due notice | pass | source-verified | `INFRASTRUCTURE_INSPECTION_DUE` with `enablingTool: 'inspect_infrastructure_asset'`; suppressed once per year via `lastDueNoticeYearIndex` (3425–3436, 3495–3510) |
| Failure-notice suppression | pass | source-verified | `lastFailureNoticeYearIndex` suppresses repeats; cleared by repair (`withoutNoticeStamps`, 329–345) |
| Notice survives to observation | pass | source-verified | `noticeEnablingTool(notice).enablingTool` preserves `notice.enablingTool` and merges into the actionable notice stream (`observe-views.ts` 7749–7768) |
| Consequential failure | **fail** | source-verified | a pump failing with an active irrigation order only emits `PUMP_DEPENDENT_ORDER_BLOCKED`; the scheduler and `applyIrrigateCompletion` do not block the order (PUMP-02) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | no direct tool; Night system step (`advanceInfrastructureNight`) | source-verified |
| Exact schema | n/a (engine function; no arguments) | source-verified |
| Availability predicate | runs every Night regardless of seam presence; empty inventory short-circuits to `applyPumpDependentOrderExposure(applyStorageNightTail(...))` (3385–3392) | source-verified |
| Dispatcher | n/a | source-verified |
| Handler | n/a | source-verified |
| Engine mutation | `advanceInfrastructureNight` (`infrastructure-assets.ts` 3379–3550) | source-verified |
| Scheduler/Night caller | `runNightAutomations` → `advanceInfrastructureNight`; `applyPumpDependentOrderExposure` at both exits (3386, 3536) | source-verified |
| Persisted state & invariants | `extendedSystems.infrastructure.assets[i]`; `lastDueNoticeYearIndex`, `lastFailureNoticeYearIndex`; `assertInfrastructureState` validates failure date pairing (3230–3377) | source-verified |
| Observation/alert | notices land in `state.notices`; observation projects actionable notices with enabling tool; asset watch exposes `serviceState = 'blocked'` | source-verified |
| Ledger/NAV settlement | failure changes `conditionPct` and `failed`, so `infrastructureAssetNavValueCents` write-down moves NAV next scoring | source-verified |
| Exact source symbols | `advanceInfrastructureNight`, `infrastructureFailureCode`, `applyPumpDependentOrderExposure`, `PUMP_DEPENDENT_ORDER_BLOCKED_CODE` | source-verified |

## Notes

- `advanceInfrastructureNight` is called at the start of `runNightAutomations`
  (before the Night rules and `advancePowerNight`), so a pump failure detected
  that Night is already visible to the Night automation loop.
- The due notice only fires from `clock.day >= asset.dueDay`; after the New
  Year a pump that was inspected last year is not due-noticed until day 110
  again, which is correct, but the overdue number attached to the failure roll
  is still the inflated value (PUMP-01).


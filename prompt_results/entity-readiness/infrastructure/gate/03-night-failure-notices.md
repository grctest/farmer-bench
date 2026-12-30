# 3. Night failure and notices

## Scope

Verify `advanceInfrastructureNight` (called from `automation.ts`) applies the
risk `min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)` to uninspected
overdue assets and emits `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE`
notices. A silent failure or a notice with no state change is a finding.

## Verdict

**Partially functional.** The Night pass runs every Night via the scheduler's
`runNightAutomations`, applies the exact `0.9`-capped formula on the
`machinery` stream with a year-scoped coordinate, mutates condition and the
failure stamp, and emits both a generic `INFRASTRUCTURE_FAILED` and a
kind-specific `INFRASTRUCTURE_FAILED_GATE` notice plus the due notice, each
with an `enablingTool`. The notice and state change agree. The due clock
(GATE-01) and the notice-code registry drift (GATE-12) are the caveats.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Night risk formula | pass | source-verified | `min(0.9, ((100−c)/100)×0.2 + overdue×0.002)` at `infrastructure-assets.ts:3398–3402` |
| Excludes failed and already-inspected assets | pass | source-verified | `if (asset.failed === true) continue` and `lastInspectedYearIndex === clock.yearIndex` at 3394–3396 |
| Excludes not-yet-due assets | pass | source-verified | `if (clock.day < asset.dueDay) continue` at 3397 |
| Failure state mutation | pass | source-verified | sets `failed`, `failedYearIndex`, `failedDay`, `conditionPct: max(0, c − 15)` at 3409–3415 |
| Failure notice `INFRASTRUCTURE_FAILED` | pass | source-verified | emitted with `failedAssetIds: [id]`, `enablingTool: 'repair_infrastructure_asset'` at 3505–3517 |
| Kind-specific failure notice | pass | source-verified | `infrastructureFailureCode('gate')` = `INFRASTRUCTURE_FAILED_GATE` at 3521–3532; `infrastructureFailureCode` at `infrastructure-service.ts:294` |
| Inspection due notice | pass | source-verified | `INFRASTRUCTURE_INSPECTION_DUE` with `enablingTool: 'inspect_infrastructure_asset'` at 3505–3518 |
| Repeat suppression | pass | source-verified | `lastDueNoticeYearIndex` and `lastFailureNoticeYearIndex` stamped once per year (3450–3480) |
| Notice with no state change / silent failure | none | source-verified | every flagged/due/failed asset is written to `inspected` before being projected into notices; `changed`/`flagged` drive state replacement |
| Scheduler wiring | pass | source-verified | `createSchedulerSystem` → `runNightAutomations(state, completedClock, seed)` when `completedClock.phase === 'night'` (`scheduler/index.ts` 2326) → `advanceInfrastructureNight` (`automation.ts` 574) |
| Notice-code registry entry | **partial** | source-verified | `INFRASTRUCTURE_FAILED` is mapped/severity-high; `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_CONSTRUCTED` and `INFRASTRUCTURE_FAILED_<KIND>` are unmapped (GATE-12) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | none (Night-only engine pass); observations surface the notices via `get_notices` / `get_infrastructure_status` | source-verified |
| Availability predicate | runs whenever `completedClock.phase === 'night'` and a seed is present (`seed` is always set by the session; without a seed the roll is skipped but the due/failure notices still run) | source-verified |
| Dispatcher | not applicable (no tool call) | source-verified |
| Handler | engine pass in `infrastructure-assets.ts#advanceInfrastructureNight` (3379–3532), followed by `applyStorageNightTail` and `applyPumpDependentOrderExposure` | source-verified |
| Engine mutation | writes `extendedSystems.infrastructure.assets` (failure + due/failure notice stamps) and appends notices; returns through `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | `runNightAutomations` (`automation.ts:574`) ← `createSchedulerSystem` (`scheduler/index.ts:2326`) ← `runTick` canonical order | source-verified |
| Persisted state & invariants | `failed`, `failedYearIndex`, `failedDay`, `lastDueNoticeYearIndex`, `lastFailureNoticeYearIndex`; checked by `assertInfrastructureState` | source-verified |
| Observation/alert | `INFRASTRUCTURE_FAILED` (high) / `INFRASTRUCTURE_INSPECTION_DUE` / `INFRASTRUCTURE_FAILED_GATE`; `noticeEnablingTool` reads the explicit `enablingTool` on the notice; `observe-views` honours `notice.enablingTool` | source-verified |
| Ledger/NAV settlement | no direct cash; condition/failure flows to the single NAV pricer and to `theftExposureFactor` when the notice is acted on | source-verified |
| Exact source symbols | `advanceInfrastructureNight`, `infrastructureFailureCode`, `runNightAutomations`, `createSchedulerSystem` | source-verified |

## Notes

- The failure notice is stamped once per asset per crop year
  (`lastFailureNoticeYearIndex`); the repair clears the stamps
  (stage 5) so a new episode notifies again.
- `INFRASTRUCTURE_INSPECTION_DUE` relies on the explicit `enablingTool` set on
  the notice, not on the notice-code map (GATE-12).


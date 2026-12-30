# 3. Night failure and notices

## Scope

`advanceInfrastructureNight` must run from the Night system, apply
`min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)` to uninspected overdue
assets, set + stamp the shared −15 failure loss, and emit
`INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` (and the kind-specific
failure code) notices that carry state changes, ids and the recovery tool.

## Verdict

**Passes.** Formula, loss, notice bodies, enabling tools and once-per-year
suppression all match. A silent failure or a notice without a state change was
not found.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed (`advanceInfrastructureNight`) | pass | source-verified | `engine/infrastructure-assets.ts` 3379–3525 |
| Called on Night | pass | source-verified | `engine/automation.ts#runNightAutomations` line 574 ← `engine/scheduler/index.ts#createSchedulerSystem` (only when `completedClock.phase === 'night'`, ~2324–2331) |
| Risk formula | pass | source-verified | `Math.min(0.9, ((100 − conditionPct)/100) * 0.2 + overdueDays * 0.002)` line 3400 |
| Only uninspected overdue assets | pass | source-verified | skips `asset.failed === true`; skips `lastInspectedYearIndex === clock.yearIndex`; skips `clock.day < asset.dueDay` |
| Seeded RNG | pass | source-verified | `uniform(seed, 'machinery', clock.day, 'infrastructure-night:${yearIndex}:${id}', 0)` |
| Failure mutation | pass | source-verified | sets `failed:true`, `failedYearIndex`, `failedDay`, `conditionPct: Math.max(0, condition − 15)` (once: `failed` assets are skipped next nights) |
| `INFRASTRUCTURE_FAILED` notice | pass | source-verified | emitted for every failure-notice candidate with `failedAssetIds:[id]`, `enablingTool:'repair_infrastructure_asset'` |
| Kind-specific code | pass | source-verified | `infrastructureFailureCode('ditch') === 'INFRASTRUCTURE_FAILED_DITCH'`, emitted with the same id + enabling tool |
| `INFRASTRUCTURE_INSPECTION_DUE` notice | pass | source-verified | emitted when uninspected and `day >= dueDay` and no `lastDueNoticeYearIndex` this year; `enablingTool:'inspect_infrastructure_asset'` |
| No-op safety | pass | source-verified | `changed` false and no flagged assets returns the same state object |
| Notice with no state change | none found | source-verified | each emitted notice corresponds to a flagged asset whose state changed: a failure stamps `failed`, or a due notice stamps `lastDueNoticeYearIndex` |
| Repeat suppression | pass | source-verified | `lastDueNoticeYearIndex` / `lastFailureNoticeYearIndex` per year; cleared by `repairInfrastructureAsset` (`withoutNoticeStamps`) |
| Storm/outage integration | pass | source-verified | `advanceInfrastructureNight` calls `applyPumpDependentOrderExposure` and `applyStorageNightTail`; failed drainage assets write `stampDrainageRunoff` stamps |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public surface | none directly — Night pass only; observed through `get_notices`, `get_observation` notices/`assetWatch` | source-verified |
| Phase/time | runs when `completedClock.phase === 'night'` inside `createSchedulerSystem` | source-verified |
| Seed | `context.seed` via `runNightAutomations(state, clock, seed)`; when absent the roll loop is skipped but due/failure notices still emit (see `tests/unit/runner/caveat-fixes.test.ts`) | source-verified |
| Engine | `engine/infrastructure-assets.ts#advanceInfrastructureNight`: roll loop → due candidate filter → failure notice filter → `applyInfrastructureServiceDerates` → `applyStorageNightTail` → `applyPumpDependentOrderExposure` | source-verified |
| Persisted state | `failed`, `failedYearIndex`, `failedDay`, `conditionPct`, `lastDueNoticeYearIndex`, `lastFailureNoticeYearIndex`, `runoffStamps` for newly failed drainage with a field id | source-verified |
| Invariants | `assertInfrastructureState` checks the failed date pair; `assertStateInvariants` runs at Night close | source-verified |
| Observation | `observe-views.ts` maps every notice with `noticeEnablingTool(notice)` (prefers the notice's own `enablingTool`) into `notices` / actionable alerts; `projectAssetWatch` updates the row to `blocked` with `enablingTool: 'repair_infrastructure_asset'` | source-verified |
| Alert tool map | `NOTICE_TOOL_BY_CODE.INFRASTRUCTURE_FAILED = 'repair_infrastructure_asset'` (`observe-alerts.ts` 5609); `INFRASTRUCTURE_INSPECTION_DUE` is not in that table but carries its own `enablingTool` field | source-verified |
| Ledger/NAV | no cash in the Night pass; failure lowers NAV (condition scaling + one repair-cost step) via `scoring-nav-helpers.ts` | source-verified |
| Exact source symbols | `advanceInfrastructureNight`, `infrastructureFailureCode`, `infrastructureOverdueDays`, `runNightAutomations`, `createSchedulerSystem`, `uniqueNoticeId` | source-verified |

## Notes / gaps

- `INFRASTRUCTURE_INSPECTION_DUE` and `INFRASTRUCTURE_CONSTRUCTED` are not in
  the `NOTICE_TOOL_BY_CODE` mapping (severity falls through to `low`); the due
  notice carries `enablingTool` explicitly so recovery is still published. Low
  severity for an inspection reminder is acceptable but should be deliberate.
- The unstructured `INFRASTRUCTURE_FAILED_<KIND>` code appears for each failed
  asset with `failedAssetIds` and the repair tool; nothing in the tree emits a
  notice without a state change.
- See [DITCH-11](findings-and-fixes.md) for construct-repair notice
  suppression.

## Evidence class

`source-verified`. No runtime probe was run.


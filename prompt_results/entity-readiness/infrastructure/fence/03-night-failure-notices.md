# Stage 3 — Night failure and notices

**Stage verdict: Partially functional** — the primary Night failure path is fully wired; a **re-failure after a construct repair in the same crop year is silent** (`FN-CONSTRUCT-NOTICE-STAMP`).

**Entity:** one `fence`, due day 140. **Seed / ruleset / opening / horizon:** `fence-audit-140` / `standard` / `standard` / 365 days. No dispatcher probe; all rows **source-verified**.

## Complete trace

| Item | Record |
|---|---|
| Public tool / exact schema | No dedicated tool — this is a Night system path. The agent-visible surface is the notice stream plus `get_infrastructure_status`. |
| Registration / availability predicate | Runs only on the Night phase from the scheduler system: `runNightAutomations(state, completedClock, seed)` when `completedClock.phase === 'night'` (`scheduler/index.ts:2307–2315`). `scheduler` is slot 4 of `CANONICAL_SYSTEM_ORDER` (`tick.ts:26–43`). |
| Handler | `runNightAutomations` calls `advanceInfrastructureNight(state, clock, seed)` first (`automation.ts:556`), then drainage/waste/automation passes. |
| Engine mutation | `advanceInfrastructureNight` (`infrastructure-assets.ts:3167–3324`): for each un-inspected, overdue, non-failed asset with `seed`, `risk = min(0.9, ((100−conditionPct)/100)×0.2 + overdueDays×0.002)` (3186–3189), draw `uniform(seed,'machinery',clock.day,'infrastructure-night:<year>:<id>',0)` (3190–3196); on failure sets `failed`, `failedYearIndex`, `failedDay`, `conditionPct = max(0, conditionPct − 15)` (3197–3205). |
| Scheduler / Night caller | Live: `scheduler/index.ts#createSchedulerSystem` → `runNightAutomations` → `advanceInfrastructureNight`. Then `applyStorageNightTail` and `applyPumpDependentOrderExposure`. |
| Persisted state / invariants | `failed*` stamps, `lastDueNoticeYearIndex`, `lastFailureNoticeYearIndex` on the asset. `assertInfrastructureState` requires `failedYearIndex`/`failedDay` to accompany `failed` (`:3082–3089`). |
| Observation / alert | Emits `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` (3281–3302) with `failedAssetIds` and `enablingTool` (`repair_infrastructure_asset` / `inspect_infrastructure_asset`), plus kind-specific `INFRASTRUCTURE_FAILED_FENCE` (3303–3317). `noticeEnablingTool` honours `notice.enablingTool` (`observe-alerts.ts:4567–4580`) and `observe-views.ts:5186` surfaces it. |
| Ledger / NAV settlement | No cash posts in the Night pass. `failed` reduces NAV once via `scoring.ts#infrastructureAssetNavValueCents` and raises realized theft via `theftExposureFactor`. |
| Exact source symbols | `advanceInfrastructureNight` (`:3167`), `runNightAutomations` (`automation.ts:547`), `scheduler/index.ts:2307`, `infrastructureFailureCode` (`infrastructure-service.ts:274`), `noticeEnablingTool` (`observe-alerts.ts:4567`). |

## Evidence matrix

| Gate | Status | Evidence class | Source |
|---|---|---|---|
| Exposed | PASS — notice codes registered and enabling tools provider-visible | source-verified | `observe-alerts.ts:4446`, `registry.ts#providerVisibleTools` |
| Reachable | PASS — Night scheduler executes the pass in the standard tick | source-verified | `scheduler/index.ts:2307`, `tick.ts:26` |
| Executed | PASS — exact risk formula and seeded draw; once-per-year due/failure stamps suppress repeats | source-verified | `infrastructure-assets.ts:3186–3237` |
| Effective | PASS — state change (failed + condition loss) accompanies the notice | source-verified | `infrastructure-assets.ts:3197–3205` |
| Observable / recoverable | **PARTIAL** — first failure is disclosed with an actionable enabling tool, but `lastFailureNoticeYearIndex` is cleared only by `withoutNoticeStamps` (`repairInfrastructureAsset` / `clearLinkedStorageFailure`); `applyInfrastructureConstruction` and `inspectInfrastructureAsset` leave it set, so a same-year re-failure emits no `INFRASTRUCTURE_FAILED` notice while `failed` is true | source-verified | `infrastructure-assets.ts:3224–3237`, `:1101–1125`, `:940–952`, `:295–312` |
| Settled / durable | PASS — failure stamps are bounded and invariant-checked | source-verified | `invariants.ts:233` |
| Repeatable / economical | Technical PASS for the primary path; re-failure notice gap recorded as FN-CONSTRUCT-NOTICE-STAMP | source-verified | `infrastructure-assets.ts:3224` |

**Finding links:** `FN-CONSTRUCT-NOTICE-STAMP` (Medium). Positive/negative regressions and exact fix in [findings-and-fixes.md](findings-and-fixes.md).

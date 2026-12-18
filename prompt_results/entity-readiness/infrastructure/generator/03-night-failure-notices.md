# Stage 3: Night failure and notices

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Night pass is an engine system, not a tool; notices are provider-visible via observation |
| Reachable | PASS | `runNightAutomations` calls `advanceInfrastructureNight` on every night tick with seed |
| Executed | PASS | conditional seeded roll then notice emission and service-derate reapplication |
| Effective | PASS | failure stamps + −15 condition change persisted state; notices carry ids and enabling tools |
| Observable and recoverable | PASS | `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_INSPECTION_DUE` and kind-specific codes with `repair_infrastructure_asset` |
| Settled and durable | PASS | changed asset array persisted; notice stamps year-scoped; invariant-checked |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace (source-verified)

- **Public tool / action.** No tool directly triggers the Night roll; the corresponding public read is `get_infrastructure_status` (order 59.94, `phase: '*'`) and `get_power_status` (operations.ts order 80, `phase: '*'`).
- **Registration / availability predicate.** `src/farmbench/engine/automation.ts#runNightAutomations` (547–556) is the only caller of `advanceInfrastructureNight(state, clock, seed)`. It is invoked from `src/farmbench/engine/scheduler/index.ts:2307–2314` when `completedClock.phase === 'night'`, which itself runs inside `tick.ts#runTick` under `CANONICAL_SYSTEM_ORDER`.
- **Handler / engine mutation.** `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` (3167–3324): for each uninspected asset at/after `dueDay`, `risk = min(0.9, ((100−conditionPct)/100)*0.2 + overdueDays*0.002)`, draw `uniform(seed, 'machinery', clock.day, 'infrastructure-night:<year>:<assetId>', 0)`, and on failure set `failed/failedYearIndex/failedDay` and `conditionPct: max(0, conditionPct − 15)`. Due notices are stamped once per year via `lastDueNoticeYearIndex`; failure notices once per year via `lastFailureNoticeYearIndex`, both cleared by repair. Emits `INFRASTRUCTURE_FAILED` (or `INFRASTRUCTURE_INSPECTION_DUE`) plus `infrastructureFailureCode(kind)` notices with `failedAssetIds` and `enablingTool: 'repair_infrastructure_asset'` / `'inspect_infrastructure_asset'`, then reapplies `applyInfrastructureServiceDerates` and the storage/drainage Night tail.
- **Scheduler/Night caller.** `automation.ts:556` (first Night pass, before automation rules), then `powerAvailable(next)` gates powered automation at 574/635/768/820 and `advancePowerNight(next)` at 859. This is the live seam by which a generator that fails at Night stops powered systems the same night.
- **Persisted state and invariants.** `extendedSystems.infrastructure.assets[]` with failure/notice stamps; `assertInfrastructureState` requires failure dates and bounds condition/due day, reached from `assertStateInvariants` (invariants.ts:233) on the night close.
- **Observation/alert.** `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` maps `INFRASTRUCTURE_FAILED` → `repair_infrastructure_asset` (4446) and `INFRASTRUCTURE_INSPECTION_DUE` likewise; messages name asset ids/kinds. `observation.infrastructure.assetWatch` shows generator rows as `blocked` with the repair tool (`observe-views.ts#projectAssetWatch`, 2588–2613).
- **Ledger/NAV settlement.** No cash posts for the failure itself; NAV falls through condition/failure pricing (`scoring-nav-helpers.ts#infrastructureAssetNavValueCents`), and powered automation/theft consequences settle elsewhere (stages 6 and 9).

## Entity-specific checks

- The 0.9 cap, 0.2 condition weight and 0.002 overdue weight are source-verified at infrastructure-assets.ts:3186–3189, matching the prompt formula.
- A silent failure is excluded: every newly failed asset is in `failureNoticeCandidates` unless already stamped for that year, and the notice carries `failedAssetIds` + enabling tool. A state change always accompanies the notice.
- Related but distinct: `report_grid_outage`'s advertised `extend`/`cause` arguments are unreachable (GN-01, stage 10); that is an outage-reporting gap, not a Night-roll defect.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).

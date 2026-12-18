# Stage 3: Night failure and notices

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

Persona: seed `gate-audit-140`, ruleset `standard`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Night system is the registered `scheduler` slot; no public mutation tool needed |
| Reachable | PASS | `runNightAutomations` runs in `scheduler` when `completedClock.phase === 'night'` |
| Executed | PASS | `advanceInfrastructureNight(state, clock, seed)` called with the run seed |
| Effective | PASS | risk formula and 15-point loss match the spec; failure is a persisted state change |
| Observable and recoverable | PASS | `INFRASTRUCTURE_FAILED`, kind-specific code and `INFRASTRUCTURE_INSPECTION_DUE` notices with enabling tools |
| Settled and durable | PASS | once-per-year stamps suppress repeat notices; repair clears stamps |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Scheduler / Night caller.** `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (line ~2307) calls `runNightAutomations(state, completedClock, context.seed)` when the closed phase is `night`; `src/farmbench/engine/automation.ts#runNightAutomations` (line 556) calls `advanceInfrastructureNight(state, clock, seed)` first. `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` places `events` before `scheduler` and `finance` after, so storm damage is applied before Night rolls and finance reads the updated state.
- **Engine mutation.** `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` (lines 3167–3324): for each non-failed asset not inspected in the current year and at/after `dueDay`, `risk = min(0.9, ((100−conditionPct)/100)×0.2 + overdueDays×0.002)`, draw `uniform(seed, 'machinery', clock.day, 'infrastructure-night:<yearIndex>:<assetId>', 0)`; on `draw < risk` it stamps `failed`, `failedYearIndex`, `failedDay` and `conditionPct = max(0, conditionPct − 15)`.
- **Notices.** `INFRASTRUCTURE_INSPECTION_DUE` is emitted once per asset per year (`lastDueNoticeYearIndex`); `INFRASTRUCTURE_FAILED` plus `INFRASTRUCTURE_FAILED_<KIND>` (via `src/farmbench/engine/infrastructure-service.ts#infrastructureFailureCode`) are emitted once per asset per year (`lastFailureNoticeYearIndex`). Both carry `failedAssetIds`/`enablingTool: 'repair_infrastructure_asset'` or `'inspect_infrastructure_asset'` in `data`. The failure notice is paired with a real state change — not a notice-only event.
- **Persistence / invariants.** Assets are rewritten immutably; `applyInfrastructureServiceDerates` persists field derates; `assertInfrastructureState` checks the paired failure dates. `src/farmbench/engine/observe-views.ts` (lines 5184–5197) projects every notice with `noticeEnablingTool(notice).enablingTool` into the action-first notice slice.
- **Idempotency.** A failed asset is skipped on later nights (`if (asset.failed === true) continue`); due and failure stamps are year-scoped; `withoutNoticeStamps` clears both on repair so a later failure in the same year notifies again.

## Entity-specific checks

- A gate at condition 100, first year, day 140 has `overdueDays = 0` and `risk = 0` (no failure possible absent decay) — source-derived arithmetic; not a runtime claim.
- The exact 0.2/0.002 night formula and the `machinery` stream `infrastructure-night:<yearIndex>:<assetId>` coordinate are present — source-verified.
- A silent failure or notice-only failure is absent: the same branch writes `failed` and decrements condition — source-verified.
- No runtime probe: the failure draw on seed `gate-audit-140` was not re-rolled.

## Findings

- No stage-specific finding. Back to the [pack index](README.md).

# Stage 3: Night failure and notices

**Stage verdict: Fully functional (source-verified).** `advanceInfrastructureNight` is live on every Night tick, applies the published risk to uninspected overdue assets, mutates state on failure and emits kind-specific notices with enabling tools. No runtime probe was performed.

## Persona / frame

Seed `lane-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. The 150-day lane, left uninspected past its due day, is exposed to the seeded Night failure roll.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | Engine export `advanceInfrastructureNight`; no direct tool, reached via Night systems. |
| Reachable | PASS | Called unconditionally on Night by `runNightAutomations` via the scheduler when `completedClock.phase === 'night'`; a run seed is threaded from context. |
| Executed | PASS | Loops only non-failed, uninspected-this-year, past-due assets; rolls `uniform(seed,'machinery',day,'infrastructure-night:<year>:<id>',0)` against the published risk. |
| Effective | PASS | Failed draw writes `failed`/`failedYearIndex`/`failedDay` and `conditionPct−15`, and refreshes field service derates. |
| Observable and recoverable | PASS | Emits `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_INSPECTION_DUE` and `INFRASTRUCTURE_FAILED_LANE` notices with `failedAssetIds` and `enablingTool: repair_infrastructure_asset` / `inspect_infrastructure_asset`. |
| Settled and durable | PASS | Notice stamps `lastDueNoticeYearIndex`/`lastFailureNoticeYearIndex` suppress repeats and are cleared by repair; invariants validate failure dates. |
| Repeatable and economical | Not re-probed | No fixed-seed dispatcher run executed. |

## Complete trace

- **Public tool / action + schema.** No standalone tool; the Night systems path is the caller. Status/read tools (`get_infrastructure_status`) expose the resulting state.
- **Registration / availability predicate.** `runNightAutomations` is invoked from `scheduler/index.ts:2307–2314` with `completedClock.phase === 'night'`; `advanceInfrastructureNight` is its first call (`automation.ts:556`), guarded by `seed !== undefined && seed.length > 0` for the risk roll (`infrastructure-assets.ts:3180`).
- **Handler / engine mutation.** `infrastructure-assets.ts#advanceInfrastructureNight` (3167–3324): for each asset skips if `failed`, inspected this year, or `clock.day < asset.dueDay` (3182–3184); `risk = min(0.9, ((100−condition)/100)*0.2 + overdueDays*0.002)` (3186–3189); `draw = uniform(seed,'machinery',clock.day,'infrastructure-night:<year>:<id>',0)` (3190–3196); on `draw < risk` writes failed stamps and `conditionPct = max(0, condition−15)` (3197–3205). Due candidates (3208–3220) and failure-notice candidates (3224–3237) get once-per-year stamps. Notices are emitted at 3281–3319 with `code` `INFRASTRUCTURE_FAILED` (failed) or `INFRASTRUCTURE_INSPECTION_DUE` (due), plus a kind-specific `infrastructureFailureCode(kind)` → `INFRASTRUCTURE_FAILED_LANE` notice (3303–3317). A silent state change is impossible: `flagged` includes every newly failed asset and every due asset.
- **Scheduler / Night caller.** `automation.ts#runNightAutomations` (547–557) → `advanceInfrastructureNight` → `advanceDrainageNight` → storage tails; the whole chain runs inside the scheduler's Night pass so the same state is committed once per tick.
- **Persisted state and invariants.** Asset `failed`/`failedDay`/`failedYearIndex`; notice stamps on the asset; `assertInfrastructureState` requires failure dates when `failed` (3082–3089), and the invariant hub rejects duplicate notice ids.
- **Observation / alert.** `observe-alerts.ts:4446` maps `INFRASTRUCTURE_FAILED → repair_infrastructure_asset`; `noticeEnablingTool` (4562–4581) honors `notice.enablingTool` first, so the notice's explicit hint wins.
- **Ledger / NAV settlement.** No cash post on failure; the condition/failed write changes the NAV write-down (`scoring-nav-helpers.ts:32`).
- **Exact source symbols.** `advanceInfrastructureNight` (3167), `infrastructureFailureCode` (`infrastructure-service.ts:274`), `runNightAutomations` (`automation.ts:547`), `notices` emit block (3281–3319).
- **Evidence class.** source-verified.

## Entity-specific checks

- Risk formula `min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)` — PASS (3186–3189).
- Applies the same `max(0, conditionPct−15)` as inspection — PASS (3203).
- Emits both `INFRASTRUCTURE_FAILED` and `INFRASTRUCTURE_INSPECTION_DUE` — PASS (3291–3295); a notice always accompanies the state change for newly failed/due assets.
- Repeat suppression via `lastDueNoticeYearIndex`/`lastFailureNoticeYearIndex`, cleared on repair (`withoutNoticeStamps`, 295–306) — PASS.
- Note: the risk roll uses the current-year due window (`clock.day < dueDay` skips, 3184) while `overdueDays` itself is cross-year (`infrastructure-service.ts:87–99`); a lane registered in a prior year and never inspected is still inspected-eligible at any time and Night-failure-eligible from its due day onward. No contradiction with the prompt's clock requirement.

## Resolved since prior audit

- Confirmed current: `lastDueNoticeYearIndex` suppresses repeat due notices (3213); `observe-views.ts` honours `notice.enablingTool` via `noticeEnablingTool` (see stage 8). Failure notices are once per asset per year (3224–3237).

## Findings

- No stage-specific finding; see the pack-wide findings in `findings-and-fixes.md`.

Back to the [pack index](README.md).

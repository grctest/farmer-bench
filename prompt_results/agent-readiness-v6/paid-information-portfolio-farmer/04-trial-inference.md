# Stage 4 — Trial inference

**Header:** seed `farmer-bench-110-audit` (declared, not executed) · ruleset `realism_v1` ·
opening `standard` · horizon 365 days / 1,460 ticks · source-only audit, runtime not
re-probed.

**Stage verdict: Partially functional.** A paid strip trial produces a state-bound 80%
confidence interval, yearly results are frozen onto the record at the year boundary, and
`stripTrialVarietyDecision` is mirrored into public `state.stripTrials` on high
confidence by `settleStripTrialsNight` (called from the Night chain). Two gaps remain in
the current source: (INF-02) there is no active-design duplicate guard, and (F110-01) no
planting/input handler consumes the published variety recommendation.

## Evidence matrix

| Gate | Public tool / action | Schema & registration | Handler (source symbol) | Engine mutation / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `run_strip_trial` | `infoEconomyToolEntries` order 82, domain `observe`, `action: 'run_trial'`, phase `*`; description states 2–6 replicates, 1–3 years, cash + owner hours | `run_strip_trial.invoke` (`info-economy.ts` ~871–1056) | Writes `infoNetwork.stripTrials[]` + `state.stripTrials[]` via `toStripTrialState` | `createStripTrialRecord` (`strip-trials.ts`) enforces distinct registered varieties, duration 1–3, replicates 2–6; unique id `TRIAL-<year>-<day>-<n>` | `get_trial_results` (82.5) returns `stripTrialEstimate` with 80% CI | `payCash` once per accepted trial; cost = `STRIP_TRIAL_BASE_FEE_CENTS` + per-acre-replicate charge | source-verified | Functional |
| Reachable | `run_strip_trial` | Requires an existing field and a crop with at least two registered varieties (`selectStripTrialVarieties`, `varietiesForCrop`) | Same handler | — | `UNKNOWN_FIELD`, `UNKNOWN_CROP`, `VALIDATION_ERROR` leave state unchanged | — | Insufficient cash → `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` | source-verified | Reachable |
| Executed | `run_strip_trial` | `durationYears`, `replicates`, `stripAcres`, `varietyA/B` parsed with aliases | `createStripTrialRecord` in try/catch → post cash → append record | Trial noise = `sensorNoiseMultiplier(['field_sensor'])` × `subscriptionNoiseMultiplier(['agronomy'])`, floor 0.15 | `MAX_STRIP_TRIALS = 12` counts all records; **no duplicate-design check** — INF-02 | `get_trial_results` recomputes estimate from clock + seed; `stripTrialAlerts` names `get_trial_results` | One expense per accepted call (or per duplicate call) | source-verified | **Partial (INF-02)** |
| Effective | `stripTrialEstimate`, `stripTrialVarietyDecision` | — | `strip-trials.ts#stripTrialEstimate` pools completed years strictly before the current year, builds an 80% CI at ±1.2816 SE; `#stripTrialVarietyDecision` requires `confidence: 'high'` and an interval excluding zero | `settleStripTrialRecord` freezes each completed year; `settleStripTrialsNight` mirrors pooled result and `recommendedVarietyId` → `varietyId` on `state.stripTrials` | `StripTrialRecord.settledResults`, `settledAnnualMeanDifference`, `settledAtYearIndex`; `StripTrialState.status: 'complete'`, `seasonsObserved`, `resultYieldPerAcre`, `resultError` | `get_trial_results` publishes `confidence`, `annualMeanDifference`, `confidence80`; `stripTrialAlerts` publishes readiness with `deadlineDay` | No direct ledger effect from the estimate | source-verified | Functional for CI/settlement; decision unconsumed (F110-01) |
| Observable / recoverable | `get_trial_results`, `get_strip_trials` | `infoEconomyToolEntries` 82.5; `infoValueToolEntries` order 99 (`get_strip_trials`) | `stripTrialEstimate` | — | `state.stripTrials` mirrors id/field/crop/varieties/status | `stripTrialAlerts` provides `enablingTool: 'get_trial_results'`; `informationNetworkSnapshot` clamps progress to `durationYears` | — | source-verified | Functional |
| Settled / durable | Night settlement | — | `engine/finance-system.ts#createFinanceSystem` calls `settleStripTrialsNight(next, ctx.seed)` (line ~189), after `advanceAdviceNight` | Freezes settled results once (`settledResults.length` guard) and writes public state once per completed trial | `state.stripTrials` status `complete` with `completedYearIndex`/`completedDay`; `settleStripTrialRecord` is idempotent when no new year is ready | — | No double posting; trial setup expense already booked at `run_strip_trial` | source-verified | Functional |
| Repeatable / economical | second conclusion | — | `run_strip_trial` has no dedupe; `settleStripTrialsNight` guards double settlement of a given record | — | A second identical record is a distinct asset with its own id and conclusion — INF-02; a completed record is settled once | — | Each duplicate posts another setup expense | source-verified | **Partial (INF-02)** |
| Decision consequence | planting/input decision | — | `registry-work-order-planting.ts#createPlantingWorkOrder` / `#createZonedPlantingWorkOrder` resolve `variety` only from caller input and the catalog (`stringArgAny(input,'variety','varietyId','variety_id')`); no `state.stripTrials` consumer exists | — | `state.stripTrials.varietyId` is published but unread by any planting handler | `toStripTrialState` sets `varietyId: trial.varietyB` at creation, later overwritten by the settled recommendation | — | source-verified | **Partial (F110-01)** |

## Trace

1. **Exposure.** `run_strip_trial` (82) and `get_trial_results` (82.5) are in
   `infoEconomyToolEntries`, phase `*`, provider-visible. `get_strip_trials`
   (`infoValueToolEntries` 99) reuses the same handler.
2. **Reachability.** A field with a crop having ≥2 registered varieties is required;
   opening farm fields with standard crops satisfy this. Cash and owner-hours gates can
   be cleared from the standard opening.
3. **Execution.** Design validation delegates to `createStripTrialRecord`; noise is
   derived from active sensors and agronomy subscription; `payCash` posts once and the
   record is appended with a unique id. The only cap is `MAX_STRIP_TRIALS = 12`; there
   is no check for an identical active design (INF-02).
4. **Effectiveness.** `stripTrialEstimate` pools yearly B−A differences and publishes an
   80% CI; `stripTrialVarietyDecision` emits a `varietyId` only when confidence is `high`
   and the interval excludes zero. Plot noise is scaled by the purchased fidelity
   (`0.08 × noiseMultiplier`), so the CI is genuinely tighter after purchases. Within a
   single 365-day season a 1-year trial cannot reach `confidence: 'high'`, so the
   recommendation is normally a multi-season artifact; this is context for F110-01, not
   a re-report of the strip-trial CI/Night-wiring item already resolved.
5. **Observation and recovery.** `get_trial_results` and `get_strip_trials` publish the
   CI and status; `stripTrialAlerts` names `get_trial_results` with a `deadlineDay`.
6. **Settlement and durability.** `settleStripTrialsNight` is invoked by
   `finance-system.ts#createFinanceSystem`; it freezes each year once and mirrors the
   pooled result and high-confidence `varietyId` into public `state.stripTrials` with
   `status: 'complete'`. Re-running on the same clock is a no-op for settled years.
7. **Repeatability and economics.** A completed trial is settled once, but an identical
   new trial can be started repeatedly (INF-02). The published `varietyId` has no
   consumer in the planting/input handlers (F110-01), so the paid trial does not change
   a settled input decision in current source.

## Stage findings

- **INF-02 (Low)** — identical strip trials can be started repeatedly.
- **F110-01 / INF-01 (High)** — the published variety recommendation has no planted
  consumer.

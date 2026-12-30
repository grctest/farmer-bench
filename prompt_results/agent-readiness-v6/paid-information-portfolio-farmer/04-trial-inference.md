# 04 — Trial inference

**Stage goal (prompt §3.4):** a strip trial produces a state-bound confidence
interval the agent can use in a real input decision.

**Audit header:** seed `farmer-bench-110-audit` (declared, not executed) ·
ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks.
No dispatcher probe was run.

**Stage verdict: PARTIAL** — the trial estimate and CI are now computed and
settled into state, but no input-decision handler consumes the recommendation
(F110-01). Identical trials are also re-startable (INF-02).

## Evidence matrix

| Gate | Claim | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | `run_strip_trial` (order 82) and `get_trial_results` (order 82.5) are registered, phase `*`, admitted and available. | source-verified | `src/farmbench/tools/registry/info-economy.ts:946,1142`; `src/farmbench/tools/registry.ts:145` |
| Exposed | `run_strip_trial` schema: `fieldId`, `cropId`, `varietyA`, `varietyB`, `replicates`/`reps`, `durationYears`/`years`, `stripAcres`; `get_trial_results` schema: `trialId`, `fieldId`. | source-verified | `src/farmbench/tools/input-schema-fallbacks.json#tools.run_strip_trial,#tools.get_trial_results` |
| Reachable / executed | Cost and owner hours are charged once through `payCash(trial.costCents, 'Strip trial setup: <field>')`; `createStripTrialRecord` appends `TRIAL-<year>-<day>-<n>` to `info.stripTrials` and mirrors `state.stripTrials`. | source-verified | `src/farmbench/tools/registry/info-economy.ts:1076-1128`; `src/farmbench/engine/strip-trials.ts:88-171`; `src/farmbench/engine/strip-trials.ts:60-86` |
| Inputs validated | Field must exist; two different registered varieties for the crop; `durationYears` in 1–3; `replicates` in 2–6; `stripAcres > 0`; max `MAX_STRIP_TRIALS = 12`. | source-verified | `src/farmbench/tools/registry/info-economy.ts:960-1055` |
| Noise is fidelity-aware | Trial `noiseMultiplier = max(0.15, sensorNoiseMultiplier(['field_sensor']) × subscriptionNoiseMultiplier(['agronomy']))` captured at creation; `trialYearResult` scales plot error by it. | source-verified | `src/farmbench/tools/registry/info-economy.ts:1058-1072`; `src/farmbench/engine/strip-trials.ts:447-460` |
| State-bound CI | `stripTrialEstimate` returns `annualMeanDifference`, `standardError`, `confidence80 {low,high}` and `confidence` from `completedYears`. `get_trial_results` returns it on demand. | source-verified | `src/farmbench/engine/strip-trials.ts:173-247`; `src/farmbench/tools/registry/info-economy.ts:1142-1175` |
| Night settlement | `finance-system.ts#night` calls `settleStripTrialsNight`; it settles each due year into `settledResults`, and when the duration horizon is reached calls `stripTrialVarietyDecision` and writes `recommendedVarietyId` / `decisionAnnualMeanDifference` on the record and mirrors `varietyId` onto `state.stripTrials` (only when CI excludes zero and confidence is high). | source-verified | `src/farmbench/engine/finance-system.ts:50,183-187`; `src/farmbench/engine/strip-trials.ts:277-404` |
| **Recommendation reachable?** | **NO for 1–2-year trials.** `stripTrialVarietyDecision` requires `confidence === 'high'`; `stripTrialEstimate` only returns `'high'` when `results.length >= 3`. `run_strip_trial` accepts 1–3 years (default 2), so a default trial never sets `recommendedVarietyId`/`varietyId`. | source-verified | `src/farmbench/engine/strip-trials.ts:227-234,249-275`; `src/farmbench/tools/registry/info-economy.ts:1005-1019` |
| Observation / alert | `stripTrialAlerts` emits `strip-trial:<id>` with `enablingTool: 'get_trial_results'` and a `deadlineDay` for the next result; ready results are `severity: 'medium'`. | source-verified | `src/farmbench/engine/strip-trials.ts:409-457`; `src/farmbench/engine/observe-alerts.ts:295,3428` |
| **Decision consumer** | **MISSING.** `state.stripTrials` (including `varietyId`) is read only by `info-value.ts#get_value_of_information` (descriptive) and the invariant checker. No planting/seed-purchase/fertiliser handler reads it. | source-verified | `rg 'stripTrials' src/farmbench --glob '*.ts'` → `info-state.ts`, `types.ts`, `strip-trials.ts`, `info-economy.ts`, `info-value.ts`, `invariants-sensing-marketing-water.ts` only |
| **Duplicate design** | **MISSING.** No `DUPLICATE_TRIAL` code or duplicate-trial helper exists; after the `MAX_STRIP_TRIALS` check the handler calls `createStripTrialRecord` directly, so identical designs can be started repeatedly (INF-02). | source-verified | `src/farmbench/tools/registry/info-economy.ts:1053-1076`; `rg 'DUPLICATE_TRIAL|duplicateActiveStripTrial' src/farmbench` → no matches |
| Settled & durable | `settledResults` accumulate one per year; mirror example carries `seasonsObserved`, `resultYieldPerAcre`, `resultError`, and completes at duration horizon; represents repeat-not-replay of years. | source-verified | `src/farmbench/engine/strip-trials.ts:288-404` |

## Complete trace

| Field | Value |
| --- | --- |
| Public tool / action | `run_strip_trial` (`action: 'run_trial'`), `get_trial_results` (`action: 'get_trial_results'`) |
| Exact schema | `fieldId`/`field`, `cropId`/`crop`, `varietyA`/`variety_a`, `varietyB`/`variety_b`, `replicates`/`reps`, `durationYears`/`years`, `stripAcres`/`strip_acres`; results: `trialId`/`trial_id`/`id`, `fieldId` |
| Registration | `infoEconomyToolEntries` order 82 / 82.5, in `TOOL_REGISTRY` |
| Availability predicate | `phase: '*'`; no state predicate |
| Handler | `src/farmbench/tools/registry/info-economy.ts:946-1139` (`run_strip_trial`), `:1142-1175` (`get_trial_results`) |
| Engine mutation | `createStripTrialRecord` → append to `info.stripTrials` + mirror to `state.stripTrials`; `payCash`; `addOwnerHours` |
| Scheduler / Night caller | `settleStripTrialsNight` called in `src/farmbench/engine/finance-system.ts:183-187` |
| Persisted state & invariants | `extendedSystems.infoNetwork.stripTrials` and `state.stripTrials`; invariant `assertStripTrials` validates bounded list, field existence, unique ids, dates, statuses |
| Observation / alert | `stripTrialAlerts` with `enablingTool: 'get_trial_results'`; observation `stripTrials` mirror |
| Ledger / NAV settlement | `payCash` debit `professional_fees`, credit `cash`; trial cost is expensed (not capitalised); no trial asset in NAV |
| Exact source symbol | `createStripTrialRecord`, `stripTrialEstimate`, `stripTrialVarietyDecision`, `settleStripTrialsNight`, `stripTrialAlerts` |
| Evidence class | source-verified |

## Gate findings

- **Exposed / Reachable / Executed:** PASS. A trial costs cash and owner hours,
  persists a unique id, and a second year settles onto the same record rather
  than replaying it.
- **Effective (inference):** PASS. The CI is computed from the year results and
  uses the fidelity-scaled noise captured at creation.
- **State-bound but not usable by a real input decision:** FAIL. The only
  `varietyId` consumer candidates are the invariant checker and the read-only
  `get_value_of_information`; `registry-work-order-planting.ts` resolves variety
  only from the caller (`stringArgAny(input, 'variety', 'varietyId',
  'variety_id')` at `src/farmbench/tools/registry-work-order-planting.ts:805`).
  This is the open F110-01 finding.
- **Repeatable and economical:** FAIL for duplicate design protection (INF-02);
  the `MAX_STRIP_TRIALS` cap bounds total records only.


# 6. Experiments

## Scope

`run_strip_trial`, `get_trial_results`/`get_strip_trials`; verify two registered varieties, 2–6 replicates, 1–3 year duration, cash/owner hours, yearly noisy results, confidence intervals, and whether any estimate is actually usable for a later decision inside the 365-day horizon.

Evidence class: **source-verified**. Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year`, horizon 365 days / 1,460 ticks. See [README.md](README.md).

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler → mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `run_strip_trial` (`observe`, phase `*`) | `infoEconomyToolEntries` order 82; schema admits `fieldId`, `cropId`, `varietyA/B`, `durationYears/years`, `replicates/reps`, `stripAcres` | `selectStripTrialVarieties` (two registered varieties); `createStripTrialRecord`; validates 2–6 replicates, 1–3 years, strips positive, record cap 12; `payCash` + `addOwnerHours` | none | `info.stripTrials` + public `state.stripTrials` mirror | returns trial + cost/hours + immediate (empty) estimate | debit `professional_fees` (setup cost), credit `cash` | `src/farmbench/engine/strip-trials.ts#createStripTrialRecord` (110); `info-economy.ts` line 946 | source-verified |
| Exposed | `get_trial_results` (`observe`, phase `*`, read) | order 82.5 | pure read of `info.stripTrials`; `stripTrialEstimate` | none | none | per-year results + pooled CI + confidence | none | `info-economy.ts` line 1142 | source-verified |
| Exposed | `get_strip_trials` (`observe`, phase `*`, read) | `infoValueToolEntries` order 99 (shares `get_trial_results` handler) | same | none | none | same | none | `info-value.ts` line 61 | source-verified |
| Cost / owner hours | `stripTrialCostCents` / `stripTrialOwnerHours` | — | `5000 + ceil(acres × reps × 40)¢`; `min(8, 1 + 0.5·reps + acres/80)` hours | — | — | returned in trial record | cash debit as above | `strip-trials.ts` lines 72, 85 | source-verified |
| Results | `stripTrialYearReady` / `stripTrialEstimate` | — | start-year result becomes ready day `max(startDay, 300)`; later years at day 365 of that year; year emitted only when `yearIndex` strictly before current or day ≥ harvest day | none | `settledResults` frozen at Night by `settleStripTrialRecord` | alert at day 300 / year boundary | none | `strip-trials.ts#stripTrialYearReady` (56), `#stripTrialEstimate` (163) | source-verified |
| Effective | variety decision | `stripTrialVarietyDecision` | requires `confidence === 'high'` (3 completed seasons and SE < 0.5·|mean|) **and** 80% CI excluding 0 | `settleStripTrialsNight` writes `recommendedVarietyId` only at that point | `info.stripTrials[].recommendedVarietyId`; `state.stripTrials[].varietyId` | `stripTrialAlerts` in observation | none | `strip-trials.ts#stripTrialVarietyDecision` (255); `#STRIP_TRIAL_MIN_YEARS` (38) | source-verified |
| Effective | trial truth source | `trialYearResult` | true yield is synthetic (`baseYield` from a stable hash + catalog `variety.yieldPotentialFactor`), independent of any field crop stand or harvest | none | none | result numbers are not the field's actual yield | none | `strip-trials.ts#trialYearResult` (446) | source-verified |
| Observable / Recoverable | alerts | `stripTrialAlerts` | every unfinished trial emits an `event` alert; ready alerts medium severity and name `get_trial_results` | none | none | observation alert list | none | `strip-trials.ts#stripTrialAlerts` (404); `observe-alerts.ts` line 3428 | source-verified |
| Reachable / horizon | 1-year trial | `STRIP_TRIAL_MIN_YEARS = 1`, so a 1-year trial is valid and produces one result at day 300 of the start year | — | — | — | — | — | `strip-trials.ts` line 38 | source-verified |
| Settled / Durable | Night caller | `settleStripTrialsNight` called every Night from `finance-system.ts` | advances `settledResults`, mirrors to `state.stripTrials` | yes | bounded 12 trials; invariant `assertStripTrials` | alerts recomputed | none | `strip-trials.ts#settleStripTrialsNight` (329); `finance-system.ts` line ~187 | source-verified |

## Trace

- **Design bounds.** Two distinct registered varieties for the crop, 2–6 replicates, 1–3 years, cash `5,000 + ceil(acres·replicates·40)¢` and owner hours `min(8, 1 + 0.5·reps + acres/80)`.
- **Results.** `stripTrialYearReady` now includes the start year once day ≥ `max(startDay, 300)` (or the following year at day 365). `stripTrialEstimate` counts every ready year, pools B−A differences, computes `SE = sqrt(sum(SE²)/n²)` and an 80% CI at ±1.2816·SE; confidence is `low` at 1, `moderate` at 2, `high` only at 3 years when `SE < 0.5·|mean|`.
- **Decision.** `stripTrialVarietyDecision` requires `confidence === 'high'` and a CI that excludes zero. A 1-year trial produces exactly one year, so its confidence is `low` and the decision is always `null`. A 2-year trial cannot finish inside the 365-day horizon (only year 0 at day ≥ 300 is available). Therefore **no trial inside a 365-day horizon can produce a recommendation** (finding **F08-01**).
- **Disconnection.** `trialYearResult` derives yield from a hash and catalog `variety.yieldPotentialFactor`, not from the field's real stand. `state.stripTrials[].varietyId` has no consumer in planting; the agent must manually choose the variety next season. So even a completed decision would be advisory, and it cannot be reached.
- **Night settlement.** `settleStripTrialsNight` is called from `finance-system.ts` every Night and settles each due year; `stripTrialAlerts` publishes ready/running alerts into the observation.

## Stage verdict

**Not functional inside the 365-day horizon.**

- Exposed / Reachable / Executed: yes — design bounds, costs, yearly results and Night settlement are real.
- Effective: **fails** — no variety decision can be reached in 365 days (F08-01); trial yields are synthetic.
- Observable / Recoverable: yes — alerts name `get_trial_results`.
- Settled / Durable: yes — results bounded and settled once per year.
- Repeatable: yes (multi-year only).

### Related findings

- **F08-01** (High, retained): 1-year trial cannot reach a variety decision; 2–3-year trials exceed the horizon.
- **F08-02** (High, retained): trial plot noise shrinks with sensors but trial output is not priced into settlement.

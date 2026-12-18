# Stage 6 — Experiments

**Verdict: Partially functional.**

A strip trial can be designed and paid for with two registered varieties, 2–6 replicates and a 1–3 year duration, and it returns yearly noisy results with an 80% confidence interval. Inside a 365-day horizon only the start-year season can report at all, so the engine's own variety decision (which requires high confidence = 3+ seasons) can never fire (PAF-02), and the settled public seam carrying that decision has no reader (PAF-04). A catalog-only variety also falls back to a synthetic hash response (PAF-15).

## Evidence matrix

| Claim | Public tool / action | Handler / engine symbol | Evidence class | Result |
| --- | --- | --- | --- | --- |
| Two registered varieties required | `run_strip_trial` | `selectStripTrialVarieties` union of catalog + engine ids; `< 2` → `UNKNOWN_CROP`; same/unknown → `VALIDATION_ERROR` | source-verified | Pass |
| 2–6 replicates | `run_strip_trial` | `STRIP_TRIAL_MIN_REPLICATES = 2`, `STRIP_TRIAL_MAX_REPLICATES = 6` | source-verified | Pass |
| 1–3 year duration | `run_strip_trial` | `STRIP_TRIAL_MIN_YEARS = 1`, `STRIP_TRIAL_MAX_YEARS = 3` | source-verified | Pass |
| Cash and owner hours charged | `run_strip_trial` | `stripTrialCostCents = 5,000 + ceil(acres × reps × 40)`; `stripTrialOwnerHours = min(8, 1 + 0.5×reps + acres/80)` | source-verified | Pass |
| Cap on trials | `run_strip_trial` | `MAX_STRIP_TRIALS = 12` | source-verified | Pass |
| Yearly results are noisy | engine | `trialYearResult`: 5% weather draw + 8% × noise plot error | source-verified | Pass |
| Confidence interval published | `get_trial_results` | `stripTrialEstimate` pooled SE and 80% interval at 1.2816 | source-verified | Pass |
| Start-year season included | engine | `stripTrialYearReady` → `clock.day >= max(startDay, 300)` in the start year | source-verified | Pass |
| Multi-season results possible in horizon | engine | a second season needs `clock.yearIndex > startYearIndex`; a 365-day run ends in the start year (or before day 365 of year 1) | source-verified | **Fail for 2+ seasons** (max one result per 365-day horizon) |
| High confidence reachable in horizon | engine | `confidence: high` requires `results.length >= 3` **and** SE < 0.5 × absolute mean | source-verified | **Fail** (PAF-02) |
| Variety decision reachable in horizon | engine | `stripTrialVarietyDecision` returns null unless `confidence === 'high'` | source-verified | **Fail** (PAF-02) |
| Estimate is usable by the agent in horizon | `get_trial_results` | one-season estimate with `confidence: 'low'` and an 80% interval is returned and readable | source-verified | Usable as advisory only |
| Settled decision is observable | `get_strip_trials` | reads `info.stripTrials` and recomputes `stripTrialEstimate`; `state.stripTrials` (status/seasonsObserved/varietyId) has no reader | source-verified | **Fail** (PAF-04) |
| Trial response uses real variety traits | engine | `trialYearResult` looks varieties up in `varietiesForCrop` only; a catalog-only id falls back to `stableHash` ±10% | source-verified | **Fail** (PAF-15) |
| Trial acreage is priced | `run_strip_trial` | `stripAcres` is accepted but `createStripTrialRecord` prices `field.acres` | source-verified | **Fail** (PAF-09) |
| Alerts are actionable | observation | `stripTrialAlerts` names `get_trial_results` with deadline day and days-until-result | source-verified | Pass |

## Full trace

### 1. Discovery

`run_strip_trial` (info-economy order 82, phase `*`), `get_trial_results` (82.5, `*`) and `get_strip_trials` (info-value order 99, `*`, a renamed duplicate of `get_trial_results`) are registered once. `stripTrialAlerts` feeds `observe-alerts.ts` and therefore the observation tail.

### 2. Reachability

The opening farm can run a trial on `F-001` if the crop has at least two registered varieties (engine or catalog). Cost is `5,000 + ceil(40 × reps × 40)` cents at 3 reps = 9,800 cents, well inside opening cash; owner hours ~2.5 against a 16-hour cap. No prerequisite order or equipment is required. The trial can be purchased on day 1 even with no crop planted (`cropId` falls back to the stand or `''`, and `registeredIds.length < 2` then rejects with `UNKNOWN_CROP`; a crop must be named or planted).

### 3. Execution

`run_strip_trial`:
- selects the variety pair from the union of catalog and engine ids, preferring purchased seed as the treatment arm;
- validates duration, strip acres, replicates, cap, cash, owner hours;
- computes `noiseMultiplier` from field sensors (field_sensor kind) and agronomy subscriptions, floor 0.15;
- builds the record (`costCents`, `ownerHours`, `startYearIndex`, `startDay`), posts cash, adds owner hours, appends to `info.stripTrials`, and mirrors a public `StripTrialState` (with `stripAcres`) onto `state.stripTrials`;
- returns an immediate estimate (usually empty before the harvest day).

### 4. Settlement

`settleStripTrialsNight` runs in the finance Night chain (`finance-system.ts` line ~189). For each record it settles any year whose `stripTrialYearReady` is true (start year at max(startDay, 300), later years when the year has passed), pools the mean difference, and, once `settledResults.length >= durationYears`, mirrors status `complete`, `seasonsObserved`, `resultYieldPerAcre`, `resultError` and optionally `varietyId` onto `state.stripTrials`. `stripTrialVarietyDecision` is called there and needs `confidence === 'high'` and an 80% interval excluding zero.

### 5. Observation

`get_trial_results`/`get_strip_trials` return `stripTrialEstimate` rows (completed years, pooled mean, SE, 80% interval, next result year, confidence). The observation's info snapshot reports trial progress clamped to duration. Alerts fire from `stripTrialAlerts`.

### 6. Ledger and NAV

Setup cost debits cash (`professional_fees` default account). Trial results move no cash or inventory; they are information. There is no NAV asset for a trial.

### 7. Invariants

The sensing invariant bounds strip-trial collections at 400 entries and validates dates; `state.stripTrials` rows are checked as a bounded array. No invariant rejects a trial whose duration exceeds the run horizon.

### 8. Repeatability and horizon arithmetic

- A 1-year trial started on day d reports once at `max(d, 300)` of year 0.
- A 2- or 3-year trial reports year 0 at `max(d, 300)`, then year 1 at day 365 of year 1, then year 2 at day 365 of year 2.
- A scored run is 365 days. Starting day 1, it ends at day 365 of year 0: exactly one result. Starting day 200, it ends at day 199 of year 1: still one result (year 1 is not complete). Starting day 320, it ends at day 319 of year 1: one result.
- Therefore `results.length` is at most 1 in every horizon, confidence is `low` at best, and `stripTrialVarietyDecision` returns null by source arithmetic. Even the maximum 3-year design cannot reach the decision inside the benchmark horizon.
- The decision, when it could fire in a longer run, writes `state.stripTrials[].varietyId`, which no tool reads.

## Issues

- **PAF-02** (High): variety decision unreachable in horizon (prior F08-01).
- **PAF-04** (Medium): settled seam unobservable.
- **PAF-09** (Medium): strip acres ignored for pricing.
- **PAF-15** (Medium): catalog-only varieties get a hash-based response.

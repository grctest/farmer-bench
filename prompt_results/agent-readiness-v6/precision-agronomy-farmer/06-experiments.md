# 06 Experiments (strip trials) — precision agronomy

**Stage verdict: Partially functional (source-verified).** Estimate is now visible in-year (prompt-note F08-01 half-fixed), but no decision-grade recommendation is reachable inside 365 days.

| Aspect | Source | Evidence |
|---|---|---|
| Tools | `run_strip_trial` (info-economy order 82), `get_trial_results` (82.5) + alias `get_strip_trials` (info-value) | source-verified |
| Registration/validation | Handler: field exists; `selectStripTrialVarieties` needs ≥2 registered varieties for crop else `UNKNOWN_CROP`; A≠B registered else `VALIDATION_ERROR`; replicates floor-checked 2–6; duration floor-checked 1–3 years (`STRIP_TRIAL_MIN/MAX_YEARS`); cap `MAX_STRIP_TRIALS=12` else `LIMIT_REACHED` | source-verified |
| Cost/hours | `stripTrialCostCents(field.acres, replicates)` = 5,000 + ceil(acres×replicates×40); `stripTrialOwnerHours` = min(8, 1+0.5×rep+acres/80); cash gate (`INSUFFICIENT_FUNDS`), owner-hours gate (`NO_OPERATOR`) before `payCash` | source-verified; **F08-06:** caller `stripAcres` is stored on the public trial state but never used for cost/hours — whole-field acres always price the trial |
| Engine record | `createStripTrialRecord` throws on same variety, out-of-range duration/replicates, empty id; noise multiplier captured at creation = sensors(field_sensor)×agronomy-subscription, floored 0.15 | source-verified |
| Year results | `trialYearResult`: base yield 120–179 by field:crop hash, response = variety yieldPotentialFactor difference (or hash fallback ±10%), weather N(0,0.05), plot error 8%×noiseMultiplier/replicate; SE from paired differences; 80% CI ±1.2816σ | source-verified |
| **In-year availability (F08-01 re-check)** | `stripTrialYearReady`: later years at day 365; **start year at `max(startDay,300)`**. `stripTrialEstimate` now includes ready years (`if (!stripTrialYearReady) continue`) — prompt-note claim "skips a 1-year trial's only season" is **no longer true for the estimate**: a 1-year trial started ≤day300 yields `completedYears:1, confidence:'low'` from day 300 | source-verified (historical lead partially resolved) |
| Decision grade | Confidence `high` requires ≥3 years **and** SE < |mean|×0.5; `stripTrialVarietyDecision` returns a variety only for high confidence with 80% CI excluding 0. Inside a 365-day horizon: 1yr → low, 2yr → moderate (decision null), 3yr → beyond horizon. `recommendedVarietyId` is written by Night settlement only at completion+decision | source-verified — decision unreachable in-horizon (remaining half of F08-01, High) |
| Night settlement | `settleStripTrialsNight` (finance-system Night line 203): `settleStripTrialRecord` freezes due years, mirrors to public `state.stripTrials` at completion (`status:'complete'`, resultYieldPerAcre, resultError, varietyId if decided). Also settles soil-test nitrate credits (chained) | source-verified live caller |
| Alerts | `stripTrialAlerts`: running trials with result deadline (`startYear+settled` ×365 + harvestDay), enabling `get_trial_results`; ready state severity medium | source-verified (prompt-named new symbol present) |
| Ids | `TRIAL-<year>-<day>-<records.length+1>` — unique while records retained (cap 12, never pruned in handlers read) | source-verified; F08-08 Low |

## Horizon arithmetic
Trial started day 1, duration 1: first estimate day 300 (low confidence, usable as information but no recommendation). Duration 3: years ready at day300 (yr0), day365 yr1 (clock rolls), yr2 in year 3 — outside a 365-day scored run. Even the day-300 low-confidence estimate arrives after any same-season planting decision for that crop (planting windows passed), so in-horizon *decision* value is limited to next-season planning outside the scored horizon.

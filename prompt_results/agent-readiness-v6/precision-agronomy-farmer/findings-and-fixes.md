# Findings and fixes — precision agronomy farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F08-01 — High — `stripTrialEstimate` skips every year with `clock

**Finding (source-verified).** `stripTrialEstimate` skips every year with `clock.yearIndex <= yearIndex` (`strip-trials.ts:157-161`); a 1-year trial started in year 0 reports `completedYears:0`, null mean/SE/CI for the whole season. `settleStripTrialRecord` uses the same `>` boundary (`:272-281`), and `settleStripTrialsNight` mirrors results only once `settledResults.length >= durationYears` (`:312-329`), so no estimate can inform an in-season decision. `STRIP_TRIAL_MIN_YEARS` is now `1` (`:33`), so 1-year trials are allowed but unusable in-year.

**Fix.** Support intra-year completion for `durationYears === 1`: derive the result at the trial's planned harvest day within the same year (keep the `>` boundary for multi-year trials), and let `settleStripTrialsNight` mirror the one-year result on that day.

**Positive regression scenario (proposed).** Start a 1-year trial on day 1, advance to day 365, assert non-null `annualMeanDifference` and `confidence80`.

**Negative regression scenario (proposed).** Start a 2-year trial and assert no result until year 1 completes.

### F08-03 — Low — No strip-trial alert exists: `observe-alerts

**Finding (source-verified).** No strip-trial alert exists: `observe-alerts.ts` has no trial source, and the no-result branch sets `nextResultYearIndex` to the already-elapsed start year (`strip-trials.ts:175`), giving no actionable next-result deadline or enabling tool. `noticeEnablingTool` has no trial code.

**Fix.** Add a `stripTrialAlerts` source in `observe-views-slices.ts` publishing pending/available results with `enablingTool:'get_trial_results'`, and set `nextResultYearIndex` to `yearIndex + 1` while the current year's result is pending.

**Positive regression scenario (proposed).** Day 364 of a 1-year trial shows a pending-result alert with the next lookup tool.

**Negative regression scenario (proposed).** After results appear, assert the alert clears and `get_trial_results` returns the estimate.

## Resolved since the prior audit

- **Prior imagery/sensor drift resolved** — `imagery.ts#orderImagery` multiplies by `weatherSensorMultiplier`; does **not** resolve F08-02 (noise still advisory, not priced).

- **Prior VRI/management-zone reachability resolved** — `setVariableIrrigation`/`settleVariableIrrigation` live callers confirmed; no shadow `variable_rate_apply` registration.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/strip-trials.ts#stripTrialAlerts`, `src/farmbench/engine/strip-trials.ts#stripTrialYearReady`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Changed files: `src/farmbench/engine/strip-trials.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/info-sensors.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/tools/registry/info-economy.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.

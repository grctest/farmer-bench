# Findings and fixes - precision-agronomy farmer

Prior-audit notes are historical leads; each was re-checked against current source.

## PA-01 - Strip-trial variety decision is unreachable in one season (High)

- **Evidence class:** source-verified (source arithmetic proves an impossibility).
- **Where:** `src/farmbench/engine/strip-trials.ts#stripTrialVarietyDecision` (249) returns null unless `estimate.confidence === 'high'`; `stripTrialEstimate` assigns `high` only at three settled years. `STRIP_TRIAL_MAX_YEARS` is 3 but a run is 365 days, so at most one year can settle.
- **Why:** the persona's experiment product can never pay back or inform a decision inside the horizon, even though the trial charges cash and owner hours.
- **Fix:** allow a decision basis for one- and two-year trials with an explicit `confidence` label (e.g. `basis: 'strip_trial_low_confidence'`) gated to advisory-only use, or shorten the minimum to one year when the 80% interval excludes zero.
- **Positive regression:** a one-year trial whose interval excludes zero returns a decision with `basis` naming its confidence.
- **Negative regression:** a noisy one-year trial whose interval spans zero returns null and no decision is published.

## PA-02 - Paid information changes only observation noise (Medium)

- **Evidence class:** committed-artifact.
- **Where:** `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` and `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` are consumed by the prompt/observation projection; no settlement path reads them (lat.md information-programs#Sensors and subscriptions states the compact info slice is `advisory projection` with `settlementInput: false`).
- **Why:** spending cash and owner hours on sensors cannot be credited in score except through better agent choices, and no committed evidence shows those choices improve.
- **Fix:** keep the advisory label, but add an economic readout (expected value of reduced uncertainty) or a counterfactual lens so the purchase is measurable; do not silently claim yield benefit.
- **Positive regression:** a sensor-equipped run and a control run on one seed produce identical field truth, with only the observation noise differing, and the lens reports the delta.
- **Negative regression:** with no sensor, the observation is unchanged from today.

## PA-03 - Direct VRI accepts unverified caller multipliers (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` (136-165) validates zone membership, uniqueness and factor in [0.5, 1.5], but not that the factor derives from imagery, soil test or sensor evidence.
- **Why:** the paid `apply_imagery_prescription` path is optional; an agent can set the maximum factor directly, so the information purchase is dominated and water allocation is caller-controlled within the band.
- **Fix:** require a `basisRef` (imagery order id, soil test id or sensor id) or stamp `callerSupplied: true` and cap direct factors to [0.8, 1.2], with the full band reserved to engine-derived prescriptions.
- **Positive regression:** an imagery-derived prescription can reach 1.5; a bare caller rate is capped or marked.
- **Negative regression:** an unknown zone or duplicate zone still returns `VALIDATION_ERROR`.

## PA-04 - No economic evidence that information spending pays (High)

- **Evidence class:** committed-artifact (absence).
- **Where:** no precision-agronomy attempt in committed evidence; mixed reference unprofitable on seeds 1-3.
- **Fix:** add a paired information-investment lens (spend vs. no-spend on one seed) with a committed delta.
- **Positive regression:** the lens prices at least the sensor and imagery costs and reports a strictly positive or explicitly negative delta.
- **Negative regression:** a no-information arm is byte-identical to today.

## Not confirmed / not re-reported

- Imagery/sensor drift (weather multiplier) and the management-zone/VRI reachability half were resolved per the prompt.
- `stripTrialYearReady` now includes the start year (line 49, used at 181/284/296).

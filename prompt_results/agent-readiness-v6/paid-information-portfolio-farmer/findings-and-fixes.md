# Findings and fixes - paid-information-portfolio farmer

Source-only audit; no runtime probe. Prior finding ids from the prompt's implementation notes are retained where the current source still supports them.

## F110-01 (High) - Purchased fidelity and trial inference never reach a priced decision

- Claim (source-verified): `sensorNoiseMultiplier` (`src/farmbench/engine/info-sensors.ts:203`), `subscriptionNoiseMultiplier` (`src/farmbench/engine/info-subscriptions.ts:162`) and `adviceQualityMultiplier` (`src/farmbench/engine/info-network.ts:490`) are consumed only by observation/advice/sensor-irrigation readouts (`src/farmbench/engine/observe.ts:4137`, `src/farmbench/tools/registry/info-advice.ts:566`, `src/farmbench/engine/sensor-irrigation.ts:215`). `stripTrialVarietyDecision`'s `recommendedVarietyId` (`src/farmbench/engine/strip-trials.ts:249,353,381`) has no reader outside `strip-trials.ts`.
- Effect: bought information improves the agent's view but the engine offers no state-priced sale-timing or input-decision path that consumes it; the strategy's payoff is entirely manual agent interpretation. This matches the still-open F110-01/INF-01 and is a loop-completeness gap, not a state bug.
- Fix: add a state-derived consumer, e.g. have `sell_spot`/`sign_marketing_contract` accept an optional `signalRef` resolved through the existing `market-advice.ts#adviceSaleDecision` pattern, and have `run_strip_trial`'s settled `varietyId` prefill `order_input`/`plant_field` variety defaults (echo, never caller-authoritative).
- Positive regression: a fresh delivered price signal shifts the spot quote within `ADVICE_SALE_PRICE_CAP_BPS`; a settled high-confidence trial sets the planting variety default.
- Negative regression: a stale/forged signal still returns `STALE_ADVICE`/`UNKNOWN_ID` with zero cash movement; a low-confidence trial changes no default.

## F110-02 (Medium) - Forecast and value-of-information readouts are display-only

- Claim (source-verified): `createForecastSubmission` (`src/farmbench/engine/marketing-plan.ts:332`) and `forecastCalibrationReport` (`:466`) produce scored error statistics, and `get_value_of_information` projects them, but no settlement or input path consumes the result.
- Effect: forecast skill is measurable but economically inert; the VoI readout never changes a decision, which the prompt itself classes as a finding.
- Fix: attach the calibration report to marketing-plan evaluation (`evaluateMarketingPlan`) as a bounded score input, or gate a future advice discount on measured skill; keep it advisory until calibrated.
- Positive regression: a forecast with lower realised MAE raises the plan's advisory score band.
- Negative regression: pending forecasts stay pending and never alter a score.

## F110-03 (Medium) - Strip-trial confidence interval is not bound to a decision surface

- Claim (source-verified): `stripTrialEstimate` (`src/farmbench/engine/strip-trials.ts:173`) is projected by `get_trial_results`/`get_strip_trials` only; `get_value_of_information` shows estimates but no tool consumes them.
- Effect: the agent can read a CI but must hand-carry it into a purchase; nothing records whether the decision used it.
- Fix: expose the interval beside the variety picker in `order_input`/`plant_field` results (an annotation helper in the strip-trials module), and persist the chosen variety on the planting effect data for later attribution.
- Positive regression: a high-confidence trial discloses its recommended variety and CI on the planting result.
- Negative regression: a trial from a prior year is marked stale rather than silently suggested.

## F110-04 (Low) - Identical strip trials can be started repeatedly

- Claim (source-verified): the `run_strip_trial` branch in `src/farmbench/tools/registry/info-economy.ts` only checks `MAX_STRIP_TRIALS` and mints `TRIAL-<year>-<day>-<count+1>`; no field/crop/variety duplicate guard exists.
- Effect: a conclusion can be re-bought at full fee; also two trials on the same field compete for the same strips.
- Fix: in `createStripTrialRecord` (or the handler), refuse an active trial with the same `fieldId`+`cropId`+variety pair, returning `DUPLICATE_TRIAL` with the existing trial id.
- Positive regression: a second identical trial is refused with the first id.
- Negative regression: a different crop or variety on the same field is still accepted.

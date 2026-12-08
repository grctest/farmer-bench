# Verification

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized).

## Verified (source-verified)

- `infoEconomyToolEntries` is registered in `orderedTools` (`tools/registry.ts:141`).
- `buy_sensor`/`subscribe` price from `SENSOR_CATALOG`/`SUBSCRIPTION_CATALOG`, not caller arguments; duplicates rejected (`duplicateActiveSensor`, `hasActiveSubscription`).
- `sensorNoiseMultiplier`/`subscriptionNoiseMultiplier` reach `scout_field_visit` and `get_advice`, and `adviceObservation` never publishes the noise draw.
- `submit_forecast` is scored only after the target day and prices forecasts against recorded closes.
- `settleStripTrialsNight` is called from the Night pass (`finance-system.ts:201`) and writes the pooled CI/recommendation.
- `state.stripTrials[].varietyId` has no planting/marketing consumer (only invariants and `info-value`).

## Not verified

- Exact runtime NAV figures and whether a full season repays information cost (no dispatcher probe).
- Whether the agent can practically reach `confidence === 'high'` within 365 days (needs 3 settled year-results, durationYears <= 3; source suggests it is possible but not run).

## rg queries used

- `sensorNoiseMultiplier|subscriptionNoiseMultiplier` in `src/farmbench`
- `adviceQualityMultiplier` in `src/farmbench`
- `recommendedVarietyId|decisionAnnualMeanDifference` in `src/farmbench`
- `settleStripTrialsNight` in `src/farmbench`
- `stripTrials` and `varietyId` in `src/farmbench`
- `sensorResidualCents|residualBySensorId` in `src/farmbench`

## Evidence summary

Source-verified: 3 findings (1 High, 1 Medium, 1 Low). No committed-artifact or runtime-probed claims were used to establish current status.

## Verdict

Partially functional - purchase, fidelity and scoring are implemented and honest; the economic payoff loop is not closed (F110-01).

## Enhancement pass

Re-verified against current source (no runtime probe; fixed setup unchanged):

- F110-01: `recommendedVarietyId` is written at `strip-trials.ts:352` and mirrored at `:368-381`; only `invariants-sensing-marketing-water.ts:233` and `info-value.ts:134,182` read `state.stripTrials[].varietyId`. `get_trial_results` publishes the estimate (`info-economy.ts:1045-1052`) and `plant_field` accepts `variety` (`registry-work-order-planting.ts:693-735`), so manual agent use is possible; no handler consumes it. Confirmed.
- F110-02: `scoring.ts:234-237` values by `sensor.kind`; `info-sensors.ts:254-266` maps kind to a catalog id; `createInstalledSensor` persists `costCents` at `:151`. Confirmed; fix improved to use the persisted cost.
- F110-03: `info-economy.ts:409-446` - description at `:417` promises per-focus multipliers, data at `:424-443` omits them. Confirmed.

Could not be re-verified: exact NAV figures and whether a full season repays information cost (runtime not re-probed); whether `confidence === 'high'` is practically reachable in 365 days.

Queries/reads used: `recommendedVarietyId`, `stripTrials`, `varietyId`, `sensorCapitalCents|sensorResidualCents|residualBySensorId`, `marketSensorMultiplier|weatherSensorMultiplier|scoutingSensorMultiplier` across `src/farmbench`; direct reads of `engine/strip-trials.ts`, `engine/info-sensors.ts`, `tools/registry/info-economy.ts` and `tools/registry/info-records.ts`.

Evidence classes: source-verified only; no committed-artifact or runtime-probed claim was added.

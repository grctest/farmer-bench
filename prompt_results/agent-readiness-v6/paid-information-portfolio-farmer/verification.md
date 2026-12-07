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

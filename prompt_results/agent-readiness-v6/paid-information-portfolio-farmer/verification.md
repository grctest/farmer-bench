# Verification - paid-information-portfolio farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days.

## Probed?

No. No dispatcher probe was authorized; runtime behavior is **not re-probed**. No full test suite, check chain or live model provider was run. Claims are **source-verified**.

## Verified (source-verified)

- State-bound, catalog-priced sensor/subscription purchase and duplicate refusal (`src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`, `#publishedSensorNoiseMultiplier`; `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions`; `src/farmbench/tools/registry/info-economy.ts`).
- Fidelity multipliers and their consumers (`info-sensors.ts#sensorNoiseMultiplier`; `info-subscriptions.ts#subscriptionNoiseMultiplier`; `info-network.ts#adviceQualityMultiplier`; `info-economy.ts`; `info-advice.ts`; `observe.ts#buildObservation`).
- Forecast resolution (`src/farmbench/tools/registry/info-economy.ts#submit_forecast`; `src/farmbench/engine/observe-alerts.ts#resolvedForecastOutcomes`).
- Strip-trial record, estimate, recommendation and Night settlement (`src/farmbench/engine/strip-trials.ts`; `src/farmbench/engine/finance-system.ts`).
- Variety yield factor shared by trial response and planting (`src/farmbench/engine/varieties.ts`; `src/farmbench/tools/registry-work-order-planting.ts`).
- NAV single authority (`src/farmbench/engine/scoring.ts#computeNav`).

## Not verified

- Any runtime noise draw, advice value, trial interval, recommended variety or NAV figure.
- Whether a fixed-seed 365-day run reaches terminal state without harness faults.
- Economic viability: spend on information versus realised benefit.

## Queries used

- `grep "sensorNoiseMultiplier|subscriptionNoiseMultiplier|adviceQualityMultiplier"`.
- `grep "stripTrials|stripTrialVarietyDecision|settleStripTrialsNight"`.
- `grep "yieldPotentialFactor"`.
- `grep "pruneExpiredSubscriptions|duplicateActiveSensor"`.
- Direct reads of the cited files and `lat.md/information-programs.md`, `lat.md/precision-agronomy.md`.

## Environment limitations

None. No Input/output error was encountered.

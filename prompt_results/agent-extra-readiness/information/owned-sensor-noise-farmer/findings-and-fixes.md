# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: two sensor stores with different readers and only one invariant

- Where: `src/farmbench/tools/registry/info-economy.ts` `buy_sensor` writes both `extendedSystems.infoNetwork.sensors` (`InstalledSensor[]`) and `state.sensors` (`SensorState[]` via `src/farmbench/tools/registry/info-records.ts#toSensorState`).
- Readers: `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (weather advice, market advice, scouting, strip trials, imagery) reads the info list; `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` and `src/farmbench/engine/scoring.ts#sensorCapitalCents` read the mirror.
- Invariant: only `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` line 71 (`assertSensors(state.sensors)`) checks the mirror; nothing cross-checks the info list or the two lists against each other.
- Why it matters: one missing or stale record silently splits fidelity from NAV; a snapshot that keeps the mirror but drops the info list still scores the capital while weather advice loses its benefit.
- Fix: add a hub invariant that every active `infoNetwork.sensors` record has a mirror row with the same id/sensorId/expiry (and vice versa), or make `sensorIrrigationAdvice`/`sensorCapitalCents` read the same `infoNetwork.sensors` authority.

## F2 — LOW: sensor NAV drops from full cost to zero at expiry

- Where: `src/farmbench/engine/scoring.ts#sensorCapitalCents` (lines 362–380) adds `definition.costCents` while in lifetime and nothing after `compareInfoDates(current, expires) > 0`.
- Fix: depreciate linearly or by condition over the catalog lifetime (or value it as `sensorResidualCents(kind) * remainingLifeShare`) so NAV declines instead of cliff-edging.

## F3 — LOW: `forecastWeatherWithConfidence` has no sensor parameter

- Where: `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`; tightening happens in `src/farmbench/tools/registry/observe.ts` (lines ~540–570) and `src/farmbench/tools/registry/info-advice.ts#publishedForecast`.
- Fix: either accept an optional fidelity multiplier inside the function or document the caller contract on the function so a new call site cannot publish untightened bands.

## F4 — LOW: expired sensor capital is never retired from the ledger

- Where: `src/farmbench/tools/registry/info-common.ts#payCash` debits the asset account `equipment`; `sensorCapitalCents` removes the NAV but no posting disposes the asset.
- Fix: post a disposal/write-down entry when a sensor expires (or fold the sensor asset into an accumulated-depreciation account) so the balance sheet does not carry dead hardware.

## F5 — LOW: the observation does not disclose the owned-sensor noise factor

- Where: `src/farmbench/engine/observe.ts` info view publishes `noiseMultiplier` from `subscriptionNoiseMultiplier` only; `informationNetworkSnapshot` lists sensors but no combined sensor multiplier.
- Fix: publish `sensorNoiseMultiplier` (and, for irrigation, `moistureNoiseMultiplier`) beside the subscription value so the agent can weigh a purchase before spending.

## Suspected seam verdict

The suspected seam ("scored as capital while the multiplier never reaches advice or forecasts") is **not confirmed**: `sensorNoiseMultiplier` reaches `sensorIrrigationAdvice` (through the mirror) and the weather-forecast bands (through the callers), and `sensorCapitalCents` is a real NAV bucket. The real defects are the split stores (F1) and the valuation cliff (F2).

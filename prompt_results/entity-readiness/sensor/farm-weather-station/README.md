# Farm weather station (`farm_weather_station`) — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — farm-wide install, catalog-derived price, honest weather/forecast fidelity and real decision reach are live; the same published accuracy is degraded on the moisture-advice path. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: default farm with cash; buy one station without a field id, read weather advice/imagery/observation, then persist through Night. Horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/information-programs.md`, `lat.md/weather.md`, `lat.md/catalog-domains.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher, `bun test`, check chain or provider. Runtime **not re-probed**.

## Live authority (source-verified)

`engine/info-sensors.ts#SENSOR_CATALOG:71-82` (`farm_weather_station`: 65,000¢, `weather_station`, `coverageAcres: null`, 0.5), `#createInstalledSensor:119`, `#sensorNoiseMultiplier:161`, `#weatherSensorMultiplier:204`, `#sensorKindsForFocus:177`, `#sensorResidualCents:224`. Consumers: `tools/registry/info-advice.ts:464`, `tools/registry/observe.ts:528`, `engine/imagery.ts:171`, `tools/registry/field-work.ts:555`; tools `tools/registry/info-economy.ts#buy_sensor:255-377`/`#get_sensors:378-403`; `tools/registry/info-records.ts#toSensorState:28-50`.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| WST-01 | Medium | Published 0.5 accuracy is applied honestly to weather/advice but degraded to 0.7 in irrigation advice |
| WST-02 | Low | Catalog row is a TS constant, not the loader-backed sensor catalog with provenance |
| WST-03 | Low | Station influence reaches `buildDayPrompt` only through the observation snapshot, not a direct prompt field |

## Now-fixed items

Farm-wide install without field binding, catalog-derived id/price with caller values ignored, honest weather/forecast/imagery fidelity, NAV residual at cost, and persistence through tick/year boundary all reproduce as implemented.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-catalog-acquisition.md](stage-01-catalog-acquisition.md) | PASS with WST-02 |
| 2 | [stage-02-farm-wide-binding.md](stage-02-farm-wide-binding.md) | PASS |
| 3 | [stage-03-error-band.md](stage-03-error-band.md) | PARTIAL — WST-01 |
| 4 | [stage-04-decision-reach.md](stage-04-decision-reach.md) | PASS with WST-03 |
| 5 | [stage-05-settlement-recurrence.md](stage-05-settlement-recurrence.md) | PASS |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** Duplicate-install gap (MD-01/YM-02) remains open; economics not runtime-probed.
- **Resolved since prior audit:** 1 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 1 finding group(s): MD-01/YM-02.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

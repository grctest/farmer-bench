# Owned-sensor-noise farmer - fresh audit

Lens: buying a sensor tightens live noise and the advice that depends on it,
and the capital is scored.

Method: source-only audit against `lat.md` (non-test docs) and the current
source tree. No app run, no dispatcher probe, no live provider: every claim is
file/symbol-verified with a live-caller chain, and runtime behavior (including
the fixed-seed A/B) is marked **not re-probed** because the batch rules forbid
running the suite or the game. Persona: an AI agent on a fixed seed that buys a
sensor, reads tightened measurements, drives irrigation advice and inspects NAV.

Target: `prompt_results/agent-extra-readiness/information/owned-sensor-noise-farmer/`

## Verdict

Buying a sensor is a real cash debit that tightens several live multipliers, and
the capital is bucketed into NAV. But the sensor-service seam is partly dead:
the drift notice points at a non-existent `recalibrate_sensor` tool, drift and
accuracy never reach irrigation advice, and expired sensors keep tightening that
advice forever. The exact "hidden" moisture is also published by `get_fields`,
so the irrigation noise conceals nothing.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | works |
| 2 Purchase | [02-purchase.md](02-purchase.md) | works |
| 3 Ownership state | [03-ownership-state.md](03-ownership-state.md) | works, mirror has no expiry |
| 4 Noise tightening | [04-noise-tightening.md](04-noise-tightening.md) | works for info reads |
| 5 Advice fidelity | [05-advice-fidelity.md](05-advice-fidelity.md) | partial - drift/expiry ignored, truth public |
| 6 Forecast confidence | [06-forecast-confidence.md](06-forecast-confidence.md) | works at tool level |
| 7 NAV scoring | [07-nav-scoring.md](07-nav-scoring.md) | works, cliff at expiry |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | partial - A/B not re-probed |

Findings: [findings-and-fixes.md](findings-and-fixes.md).

## Shared context

- Sensor catalog / multipliers: `src/farmbench/engine/info-sensors.ts`
- Purchase tool: `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`
- Irrigation advice / drift / recalibration:
  `src/farmbench/engine/sensor-irrigation.ts`
- NAV: `src/farmbench/engine/scoring.ts#sensorCapitalCents`
- Forecast: `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`
- Design docs: `lat.md/information-programs.md#Sensors and subscriptions`,
  `lat.md/land-water.md#Farm utilities`, `lat.md/scoring.md#NAV and outcomes`,
  `lat.md/weather.md#Forecasts`

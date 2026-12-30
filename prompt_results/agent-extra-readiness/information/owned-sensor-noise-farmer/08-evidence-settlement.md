# 08 — Evidence and settlement

Question: does the fixed-seed A/B show an advice/decision change plus correct scoring, or is the purchase cosmetic?

## Harness

All probes use `createRun({ seed: '1' })` + `createSession` + `invokeTool` from `src/farmbench/runner/dispatcher.ts`, i.e. the fixed-seed public tool surface. No live model provider was invoked. Scripts and captured outputs are under `probes/`.

## A/B result summary (seed 1)

| Observation | Without purchase | With `soil_moisture_probe` | Evidence |
|---|---|---|---|
| Cash | `10,000,000` | `9,976,000` | `probe-sensor-ab.seed1.out` |
| `sensorNoiseMultiplier` | `1` | `0.62` | `:noise` |
| `sensorIrrigationAdvice.advisedMm` | `0` | `3` | `:advice` |
| `sensorIrrigationAdvice.noiseMultiplier` | `1` | `0.62` | `:advice` |
| `sensorIrrigationAdvice.confidencePct` | `0` | `38` | `:advice` |
| `schedule_irrigation` | `NO_IRRIGATION_NEEDED` | `WELL_CAPACITY_EXCEEDED` (suggested `0.42`) | `:irrigationDecision` |
| NAV `sensors` bucket | `0` | `24,000` | `:nav` |
| Holding NAV | `22,137,700` | `22,137,700` | `:nav` |
| Owned after 4 phase ticks (day 2) | — | `1` sensor still active | `:persistence` |

Weather station A/B (`probe-sensor-ab.seed1.out` → `forecast`): `get_weather_forecast` `tMaxC` band `10.4–14.8` → `11.5–13.7`; observation `weather.forecastOutlook` unchanged at `11.5–13.7`.

Settlement A/B (`probe-sensor-settlement.seed1.out`): `probe + weather_station` (`89,000c`) → holding NAV flat (`22102280`), forced NAV `-44,500` (50% sensor haircut), terminal payout `-44,500`, reconciliation balanced.

## Is the purchase cosmetic?

**No for the core loop.** The purchase changes:

1. the live noise multiplier (`1 → 0.62`),
2. the field observation's `irrigationAdvice` (`advisedMm 0 → 3`, `confidencePct 0 → 38`),
3. the decision branch of `schedule_irrigation` (`NO_IRRIGATION_NEEDED` → `WELL_CAPACITY_EXCEEDED`),
4. the `get_weather_forecast` confidence bands (halved with a weather station), and
5. the NAV `sensors` bucket (`24,000c`) and forced-liquidation payout.

It is **partially cosmetic / blocked** in two places:

- The weather station's fidelity never reaches the paid weather advice path because `get_advice` rejects weather topics (`F-01`, `probe-weather-advice.seed1.out`).
- Observation-published forecast bands ignore the owned weather station (`F-02`), so only `get_weather_forecast` reflects the purchase.
- The sensor-advised irrigation depth exceeds well capacity; the work order is only created after the agent follows `suggestedMm` through `irrigate_field` (`F-03`, `probe-sensor-irrigation-order.seed1.out`).

## Verdict

**Works with defects.** The A/B proves a real advice/decision change and correct NAV scoring at fixed seed 1. Three defects bound the claim: blocked weather advice, un-tightened observation forecast bands, and the capacity-gated sensor-advised order. See [findings-and-fixes.md](findings-and-fixes.md).

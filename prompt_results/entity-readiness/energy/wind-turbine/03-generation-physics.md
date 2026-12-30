# 03 — Generation physics

## Stage verdict

**Fully functional** (source-verified). Wind generation uses the published
capacity × PR × 8760 × wind-multiplier formula, is quantized to whole kWh and
cents, is driven by the persisted structure condition factor, and cannot be
supplied or overridden by the caller.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Wind formula | `settleEnergyContracts`: `Math.round(capacityKw * performanceRatio * 8760 * windMultiplier)` | source-verified |
| Solar helper not credited to wind | `energyKwhForDay` (diversified-enterprises.ts:124) is called only in the `technology === 'solar'` branch at :1160 | source-verified |
| Condition factor | `energyCapacityFactor(condition) = clamp(condition/100, 0, 1)`; applied as `conditionFactor` to wind and solar | source-verified |
| Meter persisted | `site.lastSettledKwhGenerated`, `lastSettledConditionFactor`, `lastSettledWindMultiplier`, `lastSettledYearIndex` | source-verified |
| Integer kWh / cents | all kWh rounded with `Math.round`; cents are integer arithmetic | source-verified |
| Caller-proof | `settle_energy_contracts.invoke` takes `(state)` only and passes state-derived weather; no kWh argument is read | source-verified |
| Unit tests committed | `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` ("wind generation follows the weather-derived multiplier into cash") | committed-artifact |

## Trace

`settle_energy_contracts.invoke` (registry/diversification.ts:289) computes
`observedWeather(day) = regimeWeatherForDay(state, day)` for days 1..365,
`seasonSolarMj = energySeasonSolarMjTotal(...)`, and `windMultiplier =
windResourceMultiplier(windSeasonMeanMs(...))`, then calls
`settleEnergyContracts(state, clock, {solarMjSeasonTotal, windMultiplier})`.

In `settleEnergyContracts` (diversified-enterprises.ts:1061) the wind branch is:

`baseKwh = Math.round(capacityKw × performanceRatio × 8760 × windMultiplier)`
then `kwh = Math.round(baseKwh × conditionFactor × operatingFraction)`.

`energyKwhForDay` is reachable only in the solar branch (:1158-1160), so a wind
site can never be paid the solar irradiance curve. No public tool exposes the
kWh or multiplier inputs; the only caller of the engine function is the
registry handler (plus tests).

## Gaps

- None that affect the wind formula. (`lastSettledSolarMjTotal` is still written
  for wind sites; it is informational and not used for wind payment.)

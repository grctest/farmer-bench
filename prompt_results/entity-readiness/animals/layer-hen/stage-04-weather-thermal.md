# Stage 4 - Weather and thermal conditions: good and bad

**Verdict: Partially functional** (source-verified; not runtime-probed; unchanged after enhancement - LH-F02 is invalidated but LH-F04a remains).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Heat intake | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` (humidity uplift, airflow relief, density penalty), consumed live by `src/farmbench/engine/livestock-tick.ts` via `heatFactorForHerd` (intake/feed-need and thermal mortality inputs) | source-verified |
| Species heat recovery | `SPECIES_HEAT_RECOVERY_SHARE.layer = 0.35` (`livestock-ration.ts`) | source-verified |
| Thermal mortality | `thermalMortality` is an input to `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`) | source-verified |
| Photoperiod/molt | `src/farmbench/engine/poultry.ts#layerLayMultiplier` (light curve 10 h -> 14 h stimulatory), `#layerAgeFactor`, `#layerProductionFactor`; seasonality via `layerFeedIndex` | source-verified |
| Heat -> egg output | `productUnitsPerHead` for layers consumes `yieldMultiplier`, which is `effectiveYieldMultiplier`: it includes the heat-derived `thermalFactor` (`livestock-tick.ts:876-883`, passed at `:1584`) plus `baselineHeatFactor = heatIntakeFactor(tMaxC)` for unmanaged flocks (`:836-839`) | source-verified |
| Agent forewarning | `src/farmbench/engine/observe-alerts.ts` publishes the layer flock readout (`poultryFlockObservation` includes photoperiod, days-to-molt, molt recovery, enabling action) | source-verified |

## Trace

Night weather (`tMaxC`, humidity) -> `heatFactorForHerd` -> feed intake / thermal load -> health, condition, mortality. Layer egg units take the `layerProductionFactor` path (light x shell x age) inside `productUnitsPerHead`, multiplied by the heat-adjusted `yieldMultiplier`, so heat reaches eggs both directly and through health/condition/welfare.

## Findings

### [INVALIDATED] LH-F02 - Heat does not directly reduce lay rate (Medium)

The prompt's required behaviour is "a hot spell reduces intake and egg output and raises mortality". Intake and mortality are live (above), but the egg multiplier ignores the thermal factor entirely: `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` layer branch. A heat-stressed flock at 100% health lays exactly as many eggs as a cool one until health or condition decays.

- Fix: multiply the layer branch by `heatFactorForHerd(...).factor` (or a poultry-specific lay-heat curve) in `productUnitsPerHead`, passing the already-computed heat factor from `advanceHerdForTick` (`livestock-tick.ts`) rather than recomputing.
- Positive regression: fixed-seed heatwave day (tMax >= 35C, RH >= 80) with healthy layer flock -> egg units strictly below the temperate-day value.
- Negative regression: tMax <= 25C -> egg units bit-identical to the current baseline.

**Invalidated in the enhancement pass (source-verified).** The layer branch's `yieldMultiplier` is not a plain constant: `effectiveYieldMultiplier` already multiplies the heat-derived `thermalFactor` (`heatFactorForHerd`, applied when `tMaxC >= 32`) at `src/farmbench/engine/livestock-tick.ts:876-883` and passes it at `:1584`; unmanaged layers additionally carry `heatIntakeFactor(tMaxC)` at `:836-839`. The heatwave-day positive regression is therefore already satisfied through the existing multiplier, and no code change is needed.

### LH-F04a - Forced molt does not rejuvenate the age curve (Medium)

`src/farmbench/engine/poultry.ts#startForcedMolt` records `moltDay`/`moltYearIndex`, drops shell quality by 6 and charges 2,500 cents; `#layerProductionFactor` suppresses lay to 0.15 while molting; `#advanceLayerProgramNight` clears the molt after `MOLT_RECOVERY_DAYS` (45) and restores 4 points of shell quality. The age factor (`#layerAgeFactor`) is not reset, so after recovery the flock returns to the same declining curve instead of a post-molt peak. The dip is real and recoverable, but the economic upside of molting is only the avoided age decline - there is no post-molt production rebound.

- Fix: in `poultry.ts#layerAgeFactor`, incorporate a `moltCycleCount` offset (e.g. treat mature age as `matureDays - moltCount * POST_MOLT_RESET_DAYS` bounded below) or store a per-batch `layCurveStartOrdinal` reset at molt recovery in `#advanceLayerProgramNight`.
- Positive regression: molt at mature day 200 -> multiplier after 45 days exceeds the pre-molt multiplier.
- Negative regression: without a molt, the curve is unchanged.

Re-verified: `src/farmbench/engine/poultry.ts:429-463`, `:524-531`, `:636-684`, `:486-504` - source-verified.

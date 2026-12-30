# 03 — Night integration

## Scope

Does the Night pass blend outside relative humidity and allow drift past the 78% mould threshold?

## Design intent

`lat.md/crops.md#Greenhouse climate and IPM` states that `advanceGreenhouseNight` integrates outside weather, drifts humidity, charges mode-scaled energy, and that `greenhouseDiseaseFactorForDay` blends inside humidity with live outside RH at an exchange rate of 0.35 when venting and 0.12 otherwise. `MOLD_HUMIDITY_THRESHOLD` is 78%. `lat.md/weather.md#Daily weather` and `#Field weather` are the outside inputs.

## What works (source-verified)

- `advanceGreenhouseNight` (`greenhouse-climate.ts:470-520`) reads `weatherForStateRead({ seed, climate, yearIndex, day })` (regime-aware) and updates humidity as
  `clamp(30, 98, h + (target − h)·0.25 + (outsideRH − h)·exchange + (faulted ? 6 : 0))`, where exchange is 0.35 for `vent` and 0.12 otherwise. There is no upper clamp at 78, so the model can drift past the mould threshold.
- `greenhouseDiseaseFactorForDay` (`greenhouse-climate.ts:247-270`) applies the same exchange rate to blend stored inside humidity with the day's outside RH before calling `greenhouseDiseaseFactor`, which raises the multiplier above 1 only when blended RH > 78.
- Disease factor is capped at 1 + (RH−78)/20 and reduced by 0.15 per active greenhouse release (max 0.5).
- `fieldWeather` and `dailyWeather` are the weather authorities the docs cite; `weatherForStateRead` is the single regime-aware resolver.

## What is broken or missing for an AI agent

1. **MEDIUM — two different weather sources in one seam.** The night drift and inside temperature use `weatherForStateRead` (regime + event aware), but `greenhouseDiseaseFactorForDay` (`:256`), `greenhouseSettlementDiseaseFactor` (`:286`) and `greenhouseEnergyFactorForDay` (`:309`) call raw `dailyWeather`. On seed 1 year 0 (a drought year) they differ on **365/365 days** (e.g. day 1 raw RH 82.7 vs live 80.9, raw tMax 9.6 vs live 11.6). So the seam blends drought weather for one value and neutral weather for the disease/energy value. Fix in F3.
2. **The 78% threshold is rarely crossed in default play.** Across seed 1 weather using the exact recurrence, vent mode (target 70) peaks at 75.16% in the drought year (year 0), 77.89% in neutral years, and 78.94% in the wet year (year 2 — 2 days above). Closed and heat modes stay ≤74.0% every year. Raising the target to 80 (allowed by the tool) gives 7 days above 78 in year 0. So "drift past 78" is permitted by the math but needs a target above ~72 or a wet year. Agents should understand that default 70 will almost never raise the mould alert.
3. **The Night clock freeze blocks the recurrence in the live dispatcher.** The recurrence above is engine-level; the dispatcher cannot advance past day 1 Night with a climate seam (F1).

## Runtime probe (seed 1)

`probes/probe-night-integration.seed1.ts` → `probes/probe-night-integration.seed1.out`

| Mode (year 0 drought, target 70) | Max humidity | Days > 78 |
|---|---|---|
| vent (exchange 0.35) | 75.16% | 0 |
| closed (exchange 0.12) | 71.97% | 0 |
| heat (exchange 0.12) | 71.97% | 0 |
| vent, target 80 | 79.33% | 7 (first day 35) |

| Year / mode (target 70) | Regime | Max humidity | Days > 78 |
|---|---|---|---|
| year 0 vent | drought | 75.16% | 0 |
| year 1 vent | neutral | 77.89% | 0 |
| year 2 vent | wet | 78.94% | 2 |
| year 3 vent | neutral | 77.89% | 0 |
| year 4 vent | cool | 78.59% | 1 |

Disease examples (seed 1, day 200): RH 90 in closed mode → 1.4152; same in vent mode → 1.061; with 4 releases → 1.0; heat settlement with 10 degree-hours → 1.00417; closed → 1.0.

## Verdict for this stage

**Partial.** The humidity blend and mould threshold are real and reachable (especially in a wet year or with target > 72), but the live Night loop is frozen (F1) and the disease/energy helpers disagree with the drift's weather source (F3). The default 70 target rarely approaches 78 in a single season.


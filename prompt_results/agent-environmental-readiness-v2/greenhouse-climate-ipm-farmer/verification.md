# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree, plus fixed-seed (seed 1) dispatcher/engine probes stored in `probes/`.

## Evidence classes

- `source-verified` — symbol and logic read in the current tree and matching `lat.md` docs.
- `runtime-probed` — executed probes with seed 1; outputs stored beside the scripts.

## Prompt source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate` | yes | yes | yes | 3 |
| `src/farmbench/engine/greenhouse-climate.ts#setGreenhouseClimate` | yes | yes | yes | 3 |
| `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactorForDay` | yes | yes | yes | 4 |
| `src/farmbench/engine/greenhouse-climate.ts#greenhouseSettlementDiseaseFactor` | yes | yes | yes | 5 |
| `src/farmbench/engine/greenhouse-climate.ts#CLIMATE_ENERGY_CENTS` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 97 |
| `src/farmbench/engine/weather.ts#fieldWeather` | yes | yes | yes | 23 |
| `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` | yes | yes | yes | 3 |
| `src/farmbench/engine/pests.ts#pestAdvisoryPressure` | yes | yes | yes | 3 |
| `src/farmbench/engine/phenology.ts#solarGddModifier` | yes | yes | yes | 2 |

## Additional symbols cited in this report

| Anchor | Present | Notes |
|---|---|---|
| `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse` | yes | 3-arg + seed; dispatcher probe exercised |
| `src/farmbench/engine/greenhouse-climate.ts#releaseGreenhouseBeneficials` | yes | --- |
| `src/farmbench/engine/greenhouse-climate.ts#chargeGreenhouseEnergyOrNotice` | yes | internal |
| `src/farmbench/engine/greenhouse-climate.ts#greenhouseEnergyFactorForDay` | yes | internal |
| `src/farmbench/engine/automation.ts#runNightAutomations` | yes | root cause of F1 at `:893` |
| `src/farmbench/engine/protected-cultivation.ts#advanceProtectedNight` | yes | clock-overwrite receiver |
| `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | yes | shared Night caller (`:576`) |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | settlement consumer |
| `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` | yes | `manage_greenhouse` |
| `src/farmbench/engine/observe-views.ts` | yes | field greenhouse block at `:5762`; alerts at `:7631` |

## Source files cited

- `src/farmbench/engine/beneficials.ts` — present
- `src/farmbench/engine/greenhouse-climate.ts` — present
- `src/farmbench/engine/pests.ts` — present
- `src/farmbench/engine/phenology.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/tools/registry/field-work-advisory.ts` — present
- `src/farmbench/engine/automation.ts` — present
- `src/farmbench/engine/protected-cultivation.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/tools/registry/greenhouse.ts` — present
- `src/farmbench/engine/observe-views.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md#Greenhouse climate and IPM` | yes |
| `lat.md/weather.md#Daily weather` | yes |
| `lat.md/weather.md#Field weather` | yes |
| `lat.md/precision-agronomy.md#Beneficial insects` | yes |
| `lat.md/crops.md#Crop development` | yes |
| `lat.md/tool-catalog.md#Crop and animal expansion` | yes |

## Probe runs (seed 1)

All probes exit 0 and their stdout is stored next to the script.

| Probe | Result summary |
|---|---|
| `probe-orientation.seed1.ts` | enable + status + observation; no energy-rate field; flat 900¢/night shown on structure profile |
| `probe-mode-night.seed1.ts` | heat mode OK; 4,800¢ energy posting; forged `humidityPct` ignored; bad mode/target rejected; Night clock stalled |
| `probe-night-clock-stall.seed1.ts` | climate disabled reaches day 2; climate enabled stays at `day 1 night` with repeated 4,800¢ charges |
| `probe-night-integration.seed1.ts` | 365-day recurrence: vent target 70 max 75.16 (year 0), 78.94 (year 2 wet, 2 days >78); target 80 gives 7 days; 365/365 weather-source mismatch |
| `probe-scouting-release.seed1.ts` | scout 1,000¢ (count 13), repeat `PREREQUISITE`; release 72,000¢; duplicate/incompatible/cap refusals; alert at count 20 |
| `probe-sticky-distribution.seed1.ts` | count ≥20 on 0% / 3.29% / 7.95% of days for 0 / 10 / 30 degree-hours |
| `probe-heat-carry.seed1.ts` | heat 10 dh: disease 1.00417, quality −0.0034; setpoint 40 + 30 dh: −0.0101; max degree bump 0.0125 |
| `probe-short-cash.seed1.ts` | unpaid energy emits `GREENHOUSE_ENERGY_UNPAID`, posts 0; mode stays heat; humidity still drifts |

## Summary

- Prompt anchors checked: 11
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes executed: 8
- Blocking finding: F1 (Night clock freeze with a climate-enabled greenhouse)


## Implementation verification (2026-12-30)

The stored `probes/*.out` files above are preserved as pre-fix evidence and were not rewritten. The fixes were verified with targeted test runs only (no repo-wide suite, no golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/engine/greenhouse-climate.test.ts` | **24 pass, 0 fail** (includes the eight new `greenhouse environmental-readiness regressions` F1–F8) |
| `bun test tests/unit/entity-readiness/equipment-greenhouse.test.ts` | **25 pass, 0 fail** |
| `bun test tests/unit/engine/crop-animal-expansion.test.ts tests/unit/engine/greenhouse-ipm-wiring.test.ts` | **19 pass, 0 fail** |

Regression coverage added in `tests/unit/engine/greenhouse-climate.test.ts`:

- `F1 night pass keeps the advanced clock and bills once` — public dispatcher `end_phase` from evening reaches `day 2 morning` with one `Greenhouse energy: F-001` posting.
- `F2 unpaid heat night falls back to closed mode` — mode `closed`, `degreeHours` 0, `GREENHOUSE_ENERGY_UNPAID` notice.
- `F3 weather override drives disease and energy helpers` — explicit `DailyWeather` drives energy/disease helpers.
- `F4 status and observation publish the mode-scaled energy rate` — `energyRateCentsPerNight` on both reads.
- `F5 sticky-card pressure spans the achievable degree-hour range` — 0 dh ≤ 10, 30 dh ≥ 20.
- `F6 short-cash scouting fails closed with a scout notice` — `INSUFFICIENT_FUNDS`, `GREENHOUSE_SCOUT_UNPAID`, count unchanged.
- `F7 greenhouse release mirrors the field record expiry` — climate expiry equals `releasedYearIndex * 365 + untilDay`.
- `F8 observation disease factor scales by protected cover share` — 1-acre cover on 40 acres yields a sub-1.05 factor.

Intentional behavior change: flat `advanceProtectedNight` no longer rewinds the clock, so leaving Night on a non-climate protected structure no longer needs a second `end_phase`. Golden/reference hashes were not regenerated; record this difference if golden comparisons are rerun.

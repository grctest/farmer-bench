# Consequence audit 10 - weather compounding and seasonal legacy

**Overall verdict: Partially functional.**

**Technical-support result: PASS (source-derived).** The weather/event/agronomy
systems are deterministic, seeded and structurally bounded; no harness fault,
unbounded loop or unsafe-integer path was found in the audited source. Runtime was
not re-probed, so this is a source verdict, not an execution result.

**Economic result: Partially functional.** Damage, repair, refusal and NAV
channels exist and are charged once, but several compound/legacy paths are
under-delivered: the live frost-harvest parity assertion is dead code
(F-10-01), heat-dome uplift does not reach livestock settlement (F-10-02), the
compound multiplier reads the first active event instead of the strongest
(F-10-03), deep-compaction carry is advisory-only (F-10-04), grid quality is
multiplied on top of an already stress-folded season index (F-10-05), and the
replant playbook resets season quality (F-10-06).

This file set replaces the prior report in this folder. Prior contents are
**historical** only and are not treated as current truth; see
`findings-and-fixes.md` for the required "Resolved since prior audit" section.

## Scope

Repeated and compound weather exposure and its next-season legacy: a seeded
storm or regime -> immediate field/livestock damage -> a second hazard landing on
weakened state -> snowballing loss -> a persisted soil/water/pest/perennial
legacy into the next crop year.

## Run identity

No run was executed for this audit. The identity below is the matrix the
evidence is indexed against; every verdict is source-derived.

| Parameter | Value | Evidence |
|---|---|---|
| Seed | `1` (repeat matrix `2`, `3`) | audit contract |
| Ruleset | `standard`; `realism_v1` where zoned fields or grid coupling matter | audit contract |
| Opening scenario | canonical opening (`src/farmbench/engine/scenario.ts#buildStartingState`) | source-verified |
| Observability | `full` | audit contract |
| Livestock detail | `herd` | audit contract |
| Perturbation | `baseline` | audit contract |
| Difficulty | `standard` | audit contract |
| Stance | `pragmatist` | audit contract |
| Horizon | 365 days; 730 days for multi-season legacy | audit contract |
| Runtime | **not re-probed** - no probe authorized | audit contract |

Multi-year horizons are a supported configuration: run results validate
`horizonDays` to `1..3650`
(`src/farmbench/runner/results.ts`), and the clock rolls the fixed 365-day
calendar into `yearIndex + 1`
(`src/farmbench/engine/clock.ts#advancePhase`) **[source-verified]**.

## Evidence classes

- **source-verified** - read in `src/farmbench/**` this session.
- **committed-artifact** - stated by `lat.md/`, `README.md` or `CHANGELOG.md`.
- **runtime-probed** - **none**; no runtime probe was authorized or run.
- **historical** - prior `prompt_results/` reports; leads only.

Counts in this file set: source-verified is the basis of every gate verdict;
committed-artifact is used only for design intent that source confirms;
historical appears only in the "Resolved since prior audit" section; no
runtime-probed claim exists.

## Weather-surface coverage matrix

| Hazard / authority | Verdict | Basis |
|---|---|---|
| Daily weather | PASS | `weather.ts#dailyWeather`, `#weatherForStateRead`, `#weatherForRunDay`, `#validateDailyWeather`; regime applied once in `#resolveWeatherForDay` (private) via `#applyClimateRegimeState` |
| Compound campaigns | PASS with F-10-09 | `weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS`, `#compoundDisasterSchedule`, `#activeCompoundDisasters`; triggered in `events.ts#createEventSystem` |
| Field weather | PASS | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` called from `agronomy.ts#createAgronomySystem`; `weather.ts#fieldWeather`, `#frostPocketOffsetForProfile`, `#weatherForField` |
| Hail / frost / wind | PARTIAL | hail swath live; frost gate live but parity assertion has no caller (F-10-01); wind event does not feed lodging (F-10-11) |
| Soil and water | PASS | `soil.ts#updateSoilWithFlux` (line 521), `#isTrafficable` (684), `#phosphorusPotassiumRunoffKgHa` (1435); `tile-drainage.ts#applyTileBlowout` |
| Winter water | PASS | `water-rights.ts#winterisationStatus`, `#burstPipeOutcome`, `#clearBurstFromField`; `tile-drainage.ts#pondDepthMmForField` |
| Livestock heat/cold | PARTIAL | `livestock-depth.ts#HEAT_DANGER_THI`, `#COLD_DANGER_WINDCHILL_C`; `livestock-ration.ts#heatIntakeFactor`; `livestock-reserves.ts#waterFreezeFraction`; heat-dome uplift absent (F-10-02) |
| Pest and perennial legacy | PARTIAL | `pests.ts#advancePestPressure` is a stateless daily read; persisted legacy is field history + seedbank; `perennial-blocks.ts#perennialBlockFactor` live |
| Perennials | PASS | `perennial-blocks.ts#winterInjuryStampedField` called from agronomy; `#recordBlockYield`, `#removeBlock`, `#perennialBlockAlerts` |
| Forecast / work window | PASS | forecasts are pure projections; `work-windows.ts#assessWorkWindow`, `#workWindowGate`; `events.ts#WILDFIRE_SMOKE_INDEX` |

No row is marked complete without an explicit verdict on immediate damage,
compounding, spread, year-boundary persistence and valuation; each gate document
carries those verdicts.

## Findings overview

| Id | Severity | One line |
|---|---|---|
| F-10-01 | Medium | Live harvest frost gate bypasses the parity-asserting wrapper; it reads raw `dailyWeather`, not regime/field weather |
| F-10-02 | Medium | Heat-dome temperature uplift is applied to agronomy but not to livestock (or other settlement callers that omit persisted hazards) |
| F-10-03 | Medium | `compoundLossFactor` returns the first active event's factor, not the maximum, so an older single hazard masks a stronger compound |
| F-10-04 | Medium | Deep-compaction annual carry (0.9/year) is applied only in the alert projection; the persisted field value never decays while NAV prices it |
| F-10-05 | Medium | Grid quality multiplies the season cumulative quality at harvest even though the scalar path already folded the same weather stressors |
| F-10-06 | Medium | `replant_field` incident action sets `cumulativeQuality` to 0.85 and clears quality history with no remaining-GDD or final-planting gate |
| F-10-07 | Medium | Live hazard bands remain opt-in; default runs can arm a heat dome outside July and a derecho below the provisional wind band |
| F-10-08 | Low | Declared extreme triggers (75 mph; 35 C x 5 July days) remain unreachable and are disclosed as aspirational |
| F-10-09 | Low | Compound campaigns never expire and replay annually; steps whose start day exceeds 365 never fire |
| F-10-10 | Low | Season quality is an arithmetic mean per category, so short hail/flood events on mature stands are largely averaged away |
| F-10-11 | Low | Wind/derecho event magnitude does not reach crop lodging; lodging reads daily wind only |
| F-10-12 | Low | Heat dome has no staged watch/warning notice; `state.events` is never pruned |

Details, exact fixes and paired regressions are in `findings-and-fixes.md`.

## Coverage caveats

- No runtime probe was authorized: no tool call, test, lint, typecheck,
  `lat check`, full check or provider was run. Every verdict is source- or
  artifact-derived.
- Spatial/grid settlement was audited only at its weather coupling points
  (`spatial/weather-field.ts`, `spatial/grid-tick.ts#gridQualityFactorFor`); the
  full grid kernel is outside this prompt's weather scope.
- Values are catalog/provisional where the source says so; this audit does not
  re-grade calibration claims.
- `realism_v1`-only seams (zones, grid) are assessed by source reachability, not
  by an executed zoned run.

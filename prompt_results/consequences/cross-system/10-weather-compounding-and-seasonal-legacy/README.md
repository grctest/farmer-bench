# Consequence audit 10 - weather compounding and seasonal legacy

## Scope
Repeated and compound weather exposure and its next-season legacy: a seeded storm or regime -> immediate field/livestock damage -> a second hazard landing on weakened state -> snowballing loss -> persisted soil/water/pest/perennial legacy into the next crop year.

## Run identity
Seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `individual`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for multi-season legacy). Runtime **not re-probed**; no tests/lint/typecheck/`lat check`/provider run.

## Evidence classes
**source-verified** from `src/farmbench/**` read this session; **committed-artifact** from `lat.md/`/`CHANGELOG.md`; **historical** prior audits only. No **runtime-probed** claims.

## Overall verdict: Partially functional
Weather is seeded and replayable (`src/farmbench/core/rng.ts#uniform`; `src/farmbench/engine/weather.ts#dailyWeather`), field microclimate and soil settlement are live (`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`), compound campaigns exist (`src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS`, `#compoundDisasterSchedule`, `#activeCompoundDisasters`), frost gates are parity-asserted (`src/farmbench/engine/weather.ts#assertFrostHarvestGateParity` called by `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`), and hail swaths are spatially derived (`src/farmbench/engine/weather.ts#hailSwathIntensity`, `#hailDamageForField`). The main gap is that live hazard-band enforcement is opt-in, so a default run can arm a heat dome outside July or a derecho below the provisional wind band; the declared extreme triggers are also unreachable under the live generator (disclosed as aspirational).

## Technical-support result
Sound in the sampled paths; no crash or unbounded integer found.

## Economic result
Partially sound: extreme events can fire outside their physical bands in default runs, which misprices exposure severity.

## Coverage caveats
Sampled weather seams; no runtime replay.

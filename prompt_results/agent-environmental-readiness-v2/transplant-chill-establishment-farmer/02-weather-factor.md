# Stage 2 - Weather factor

Does `transplantWeatherFactor` derive establishment from the seeded night cold, rather
than from a caller bonus?

**Verdict: YES, with a resolver mismatch.** The factor is seeded and caller-independent,
but it does not read the run's persisted climate regime.

## Source path

`src/farmbench/engine/transplants.ts#transplantWeatherFactor` (lines 342-351):

```
const weather = weatherForRunDay({ seed, day, yearIndex });
if (weather.tMinC <= 0) return 0.9;
if (weather.tMinC <= 5) return 0.95;
return 1;
```

`useTransplantBatch` (lines 389-395) multiplies it with the batch health factor:

```
const effectiveHealthFactor = healthFactor * weatherFactor;
```

and writes both `transplantBonusPct` (scaled) and `transplantHealthPct`
(`effectiveHealthFactor * 100`) onto the destination field (lines 400-413). No caller
argument enters the factor: the `plant_transplants` tool passes only `fieldId`, `batchId`
and an optional frost override (`src/farmbench/tools/registry/crop-animal-expansion.ts`,
lines 889-931). A caller-supplied `forecastMinC` is explicitly ignored by the planting
frost gate (`src/farmbench/tools/registry-work-order-planting.ts`, lines 122-131).

## Resolver mismatch

`weatherForRunDay` delegates to `weatherForStateRead` (`src/farmbench/engine/weather.ts`,
lines 1974-1986), but `transplantWeatherFactor` passes neither `climate` nor
`climateCatalog`. `resolveWeatherForDay` then resolves the regime from
`climateRegimeForYear(seed, yearIndex, undefined)` (lines 1988-2019), which:

- uses the hard-coded fallback bands (drought 0.12, wet 0.12, heat 0.10, cool 0.11) instead
  of the catalog-backed distribution (`src/farmbench/catalog/data/climate/regimes.json`:
  neutral 0.50, drought 0.12, wet 0.10, heat 0.08, cool 0.06, variable 0.04);
- ignores the persisted `state.climate.regime` and its whiplash-suppressed history built by
  `advanceClimateState` (lines 1224-1260);
- ignores the `variableRegimeEnabled` opt-in.

The same blind spot exists in the nursery disease path:
`src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactorForDay` calls
`dailyWeather(seed, day)` with the default `normal` regime (line 243), so batch health can
also diverge from the run's weather. Meanwhile the agronomy tick uses the persisted regime
(`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`), so the agent
can pay a chill penalty that the fields themselves do not experience, or miss one they do.

## Threshold behavior

The factor is stepwise and `tMinC`-only: three bands, no wind, no daytime temperature, no
frost-pocket adjustment. A 5.1 C night and a 4.9 C night differ by 5%, while 5.1 C and
-3 C differ by one band (TCE-05). It also uses regional weather, not
`weatherForField`/`frostPocketOffsetForProfile` (TCE-04).

## References

- `lat.md/weather.md#Daily weather` (seeded daily weather, single regime-aware resolver).
- `lat.md/crops.md#Tillage strategy and field plans` (nursery batches, hand-off).

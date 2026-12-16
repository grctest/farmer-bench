# Stage 1 - Orientation

## What works (source-verified)

- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`)
  publishes the active regime, bounded history and catalog definition;
  `ClimateRegimeState` is persisted on the farm.
- `get_field_status` shows the field's weather outlook built from
  `weatherForField`/`publishedForecastBand`, which already carries the regime's
  effect on today's weather.
- The catalog (`src/farmbench/catalog/data/climate/regimes.json`,
  `src/farmbench/catalog/climate.ts#loadClimateCatalog`) is the registered
  authority for regime probabilities and shape.

## Gaps for an agent

- The regime readout names the label and history but not the *expected* baseline shift (precip multiplier, temperature delta, growing-season shift) for the current year, so the agent must know the catalog (Low).
- No multi-year outlook tool: the sequence generator exists but is not exposed, so the agent cannot plan for next year's likely regime (High, shared with stage 5).

## Verdict

**Exposed and functional** for the current year.

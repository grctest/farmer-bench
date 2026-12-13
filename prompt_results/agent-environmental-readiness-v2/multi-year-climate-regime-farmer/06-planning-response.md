# Stage 6 - Planning response

**Contract:** does the agent's crop and planting choice change with the regime and show up in
yield?

**Result:** the environment changes yield with the regime, but no planning surface consumes the
regime, so the agent's choice can only change through its own reasoning over `get_climate`. There
is no regime-aware crop guide, planting recommendation or water budget. No runtime probe was run.

## Source chain

- Yield is regime-sensitive through weather: `weatherForStateRead` shifts temperature, rain, ET,
  solar, wind and humidity (`src/farmbench/engine/weather.ts:1988-2032`), which feed GDD and crop
  development (`agronomy.ts#quarterlyCropGdd`), water stress, heat/frost stress and disease
  (`crop-zones.ts#cropWeatherStress`), and harvest quality.
- Crop guide: `get_crop_guide` (`src/farmbench/tools/registry/observability.ts#getCropGuide`,
  entry at `observability.ts` order 7.5) publishes stages, GDD targets and aliases from the catalog;
  it does not read `state.climate`.
- Planting: `plant_field` and the planting work orders (`src/farmbench/tools/registry/field-work.ts`,
  `src/farmbench/tools/registry-work-order-planting.ts`) validate crop windows and resources; no
  regime input was found in either.
- The regime read itself: `get_climate` (`advanced-systems.ts:2697-2728`).

## What works

- The regime has real agronomic consequences once the season runs: a drought/heat regime reduces water availability and heats the canopy, a wet/cool regime raises wetness and disease pressure, and the wet-day frequency multiplier changes rain timing
  (`calibrated-weather.ts:151-177`).
- The agent can read the regime and its multipliers, so a capable model can reason about crop choice and planting timing on its own.

## What is broken or missing

1. **C-01 (High) - no structured planning response.** Nothing in the tool surface maps a regime to a crop, a planting window, an irrigation plan or a risk flag; a weaker agent has no scaffold and the decision is unauditable.
2. **No multi-year projection in the scored year.** A 365-day run shows one regime; the agent cannot see the persistence that would justify a multi-year crop rotation.
3. **The free weather forecast is regime-blind** (`get_weather_forecast` omits climate/yearIndex, `src/farmbench/tools/registry/observe.ts:551-556`), so even short-term planning reads can disagree with the regime-aware observation.
4. **No yield attribution.** Harvest reports do not say which part of the yield change came from the regime.

## Fix

- Add the regime block to `get_crop_guide`/`get_field_status` and a `get_climate_outlook` (C-01), with explicit advisory labels.
- Pass `state.climate` and `yearIndex` into `get_weather_forecast`.
- Optionally include the active regime id in harvest summaries so a yield outcome can be attributed.

## Regression scenarios

- **Positive:** in a drought year the crop guide flags drought-tolerant crops and a shortened water budget, and the outlook shows the drought duration band; harvest summary names the regime.
- **Negative:** a neutral year leaves the guide block neutral and does not change any planting window or yield hash.

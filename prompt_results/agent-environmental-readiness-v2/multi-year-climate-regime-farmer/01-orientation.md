# Stage 1 - Orientation

**Contract:** `get_field_status`, `get_climate`; the agent should see the current year's regime
label and the catalog-backed outlook.

**Result:** the current regime label, its remaining duration, bounded history and catalog
definition are visible through `get_climate`, and the observation carries a compact regime view.
There is no forward outlook beyond the active regime, and `get_field_status` carries no climate
information. No runtime probe was run.

## Source chain

- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:2697-2728`) returns
  `{ regime, history, definition, lastUpdateYearIndex, lastUpdateDay }`:
  - `regime` is `state.climate?.regime` (kind, regimeId, severity, started/ends year+day,
    precipitation multiplier, temperature delta, growing-season shift);
  - `history` is the last 12 expired regimes (`weather.ts:1239-1242`);
  - `definition` is the matching catalog row by `regimeId`
    (`src/farmbench/catalog/data/climate/regimes.json`).
- `get_observation` (`src/farmbench/tools/registry/observe.ts:315`) includes a compact `climate`
  view (`src/farmbench/engine/observe-views.ts:3872-3885`) with `regimeId`, `kind`, `severity`,
  `endsYearIndex`, `endsDay` and `enabledExtremePack`, plus today's weather
  (`observe-views.ts:1805-1828`) and the wet/dry forecast band (`:1887-1901`).
- `get_field_status` (`src/farmbench/tools/registry/observability.ts:497`) publishes soil, water,
  stand and pest data but no climate regime.

## What works

- An agent can answer "what regime am I in, how long does it last, and what does the catalog say it
  does" from `get_climate` alone.
- Year zero is not empty: `advanceClimateState` resolves a real catalog regime on the first tick
  (`weather.ts:1224-1275`), so the label exists on day 1.
- The observation's compact view is enough to notice a regime boundary (`endsYearIndex/endsDay`)
  without a large payload.

## What is broken or missing

1. **C-01 (High) - no outlook.** The agent sees the active regime and its catalog definition, but no
   projection of coming years, no probability of the next regime, and no mapping from regime to
   crop/timing advice. `history` looks backwards only (`advanced-systems.ts:2719-2723`).
2. **C-05 (Low) - stale description.** The `get_climate` description still promises "an empty regime
   when the run is still in neutral year zero" (`advanced-systems.ts:2706`), while year zero now
   draws a real catalog regime.
3. **`get_field_status` is climate-blind.** The stage contract names it, but nothing in its rows
   reflects the regime; an agent must call `get_climate` separately.
4. **The observation drops history and the catalog definition**, so the two regime surfaces expose
   different detail (`observe-views.ts:3873-3885` vs `advanced-systems.ts:2715-2726`).

## Fix

- Add a read-only `get_climate_outlook` (or `get_climate years: N`) that projects
  `climateRegimeSequence(seed, N, catalog, variableRegimeEnabled)` and returns each year's kind,
  duration band and probability, plus the catalog definition. Keep it advisory: never auto-change a
  planting.
- Add a regime block to `get_crop_guide`/`get_field_status` naming the active regime and its
  wet/normal/dry implication.
- Reword the `get_climate` description.

## Regression scenarios

- **Positive:** in a drought year `get_climate_outlook` reports `drought` for the current year and the likely following year, and the crop guide flags drought-tolerant options with a shortened water budget.
- **Negative:** in a neutral year the outlook returns neutral and the guide block is neutral; no state mutation, no new RNG draw, and no golden hash change.

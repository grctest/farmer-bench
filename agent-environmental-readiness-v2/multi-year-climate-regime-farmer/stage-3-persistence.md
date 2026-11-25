# Stage 3 — Persistence (multi-year-climate-regime farmer)

**Stage question:** does climate state advance across years with wet/dry persistence and whiplash suppression?

Verdict: **Functionally wired** for a multi-year run, with one inert field and one duplicate resolution seam.

## What works

- `advanceClimateState` (`src/farmbench/engine/weather.ts#advanceClimateState:890-934`) keeps a regime until `endsYearIndex`/`endsDay` pass (`:896-903`), rolls expired regimes into a bounded history (`.slice(-12)`, `:904-907`), and records `lastUpdateYearIndex`/`lastUpdateDay`.
- Whiplash suppression is **live**: the last two history labels plus the candidate are mapped with `climateToWeatherRegime` and tested with `isWhiplashSequence` (`weather.ts:909-924`; `src/farmbench/engine/calibrated-weather.ts#isWhiplashSequence:94-108` rejects `dry→wet→dry` and `wet→dry→wet`). A whiplash candidate is rewritten to a neutral regime with neutral multipliers (`:916-923`). This is a real state mutation, not a notice.
- Persistence has two layers: per-regime duration drawn from catalog `min_years`/`max_years` (`weather.ts#climateRegimeStateForYear:852-864`) and daily wet/dry Markov spells from `WET_DRY_MARKOV` via `wetProbability` (`weather.ts#dailyWetStatesForSeed:228-260`; `calibrated-weather.ts#WET_DRY_MARKOV:138-148`). Both are imported and called in the live generator.
- `createClimateSystem` is ordered *before* the scheduler specifically so an expired regime cannot leak into the scheduler on a boundary tick (`weather.ts#createClimateSystem:936-979`; `src/farmbench/engine/simulation` ordering in `systems.ts:161`, `lat.md/simulation#Tick ordering`).

## What is broken / missing

1. **`growingSeasonShiftDays` is inert (Medium-High).** It is defined in the shape table (`weather.ts:781-829`), read from the catalog (`:850`), persisted (`:881`) and accepted by `applyClimateRegimeState` (`:1406`) but never consumed by phenology or timing curves; grep finds no physics reader. The "season baseline shift" half of the persona's edge is cosmetic.
2. **Duplicate, catalog-blind resolution (Medium).** `createAgronomySystem` calls `advanceClimateState(state.climate, clock, seed)` again *without* the catalog (`src/farmbench/engine/agronomy.ts#createAgronomySystem:577-581`). In practice the climate tick's regime is already active so it returns early, but it is a second resolution seam that could diverge at a boundary and cannot see catalog data.
3. **Scored horizon is one year (context).** `docs/reference/scripted-year-baseline.json` records `years: 1`, so persistence/whiplash only manifest in the optional `--years 2` path (`README.md:45`) or multi-year driver, not in the published reference year. This is not a code defect but limits what an agent can exploit in a scored run.

## How to fix

- Implement `growingSeasonShiftDays` in `src/farmbench/engine/phenology.ts#gddForDay` / `src/farmbench/engine/timing-curves.ts` and echo the shifted window in `get_field_status`.
- Remove the agronomy `advanceClimateState` call and read settled `state.climate`; if kept, pass `options.climateCatalog`.
- Publish a `years: 2..3` climate scenario with a seeded assertion that `get_climate().history` is non-empty and contains no wet↔dry whiplash.

Cross-refs: [[lat.md/weather#Climate regimes]], [[lat.md/simulation#Tick ordering]], [[lat.md/state-model#Core and extensions]].

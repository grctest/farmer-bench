# Audit v2 — the multi-year-climate-regime farmer

**Verdict: Partially ready.** Core gap: catalog-backed wet/drought/heat regimes are now live, persistent and whiplash-suppressed in daily weather, but `cool` is unreachable (catalog probability 0), the named coherent-sequence helper is dead code, there is no forward outlook or regime-control tool, and no fixed-seed climate counterfactual proves profit.

Lens: catalog-backed multi-year wet/dry/heat/cool regimes and whiplash suppression shifting the season baseline, audited end-to-end through the public tool surface over a 365-day season (analysis only; no code, no `lat.md`, no live provider).

## Stage documents

1. [Orientation](stage-1-orientation.md) — `get_field_status`, `get_climate`, catalog outlook visibility.
2. [Regime selection](stage-2-regime-selection.md) — catalog draw vs. one-off random label.
3. [Persistence](stage-3-persistence.md) — duration bounds and whiplash suppression across years.
4. [Weather application](stage-4-weather-application.md) — regime shifts on daily temperature/rainfall.
5. [Advanced tools](stage-5-advanced-tools.md) — regime controls on the public surface.
6. [Planning response](stage-6-planning-response.md) — crop/planting choice and yield.
7. [Profit](stage-7-profit.md) — fixed-seed consequence and NAV.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with resolved-since-prior-audit notes.

## Key design docs (read first)

`README.md`, `lat.md/weather.md#Climate regimes`, `lat.md/catalog-domains.md`, `lat.md/information-programs.md`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`, `lat.md/architecture.md`, `lat.md/simulation.md`, `lat.md/state-model.md`, `lat.md/scoring.md`.

## Key symbols traced

- `src/farmbench/engine/weather.ts#climateRegimeForYear` (716), `#climateRegimeSequence` (759), `#advanceClimateState` (890), `#createClimateSystem` (944), `#applyClimateRegime` (983), `#applyClimateRegimeState` (1401), `#weatherForRunDay` (1465), `#weatherYear` (1265).
- `src/farmbench/engine/calibrated-weather.ts#isWhiplashSequence` (94), `#coherentRegimeSequence` (111), `#WET_DRY_MARKOV` (138).
- `src/farmbench/catalog/climate.ts#loadClimateCatalog` (9); `src/farmbench/catalog/data/climate/regimes.json`.
- `src/farmbench/engine/systems.ts#catalogSystemOptions` (69), `#createStandardSystems` (157).
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` (569, weather at 584).
- `src/farmbench/tools/registry/advanced-systems.ts#climateTool` (1667, registration at 1773).
- `src/farmbench/engine/observe-views.ts#climateView` (1053); `src/farmbench/engine/observe.ts#buildObservation` (climate block 933/1323).
- `src/farmbench/tools/input-schema-fallbacks.ts` (no regime/outlook keys).

## What works

Year 0 now gets a real regime; `catalogSystemOptions` supplies the climate catalog to `standard` runs; `advanceClimateState` applies whiplash suppression and bounded durations; `weatherForRunDay` is the single weather fold used by agronomy, events, bees, livestock, machinery and tools; `get_climate` exposes regime, history and catalog definition; `buildObservation` carries a climate view.

## What is broken / missing

`climate-cool` has `annual_probability: 0` and so is never drawn; `climateRegimeSequence`/`coherentRegimeSequence` have no production caller (whiplash is enforced instead by `isWhiplashSequence` in the tick); no forward multi-year outlook or regime-setting tool is exposed; `growingSeasonShiftDays` is persisted but never applied; no climate lifecycle driver, NAV counterfactual or profitability floor; seed 1 of the published reference year loses ~$4.7k.

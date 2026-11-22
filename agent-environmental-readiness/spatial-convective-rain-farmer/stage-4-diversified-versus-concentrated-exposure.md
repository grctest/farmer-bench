# Stage 4 — Diversified versus concentrated exposure

The persona's whole thesis is that spreading fields across the farm lowers correlated flood/dry risk at settlement. There is **no spatial-exposure state, no comparison tool, and no correlated-risk settlement path** to support this. The only "diversification" tools are enterprise (agritourism, field-to-energy), and the rain that does reach soil is independent per field, so any risk reduction from many fields is an incidental law-of-large-numbers effect, not the calibrated distance-decay mechanism the persona is meant to exploit.

## What works

- Per-field rain genuinely differs and reaches yield: `fieldWeather` (`weather.ts:348-394`) is called per field in the agronomy tick (`agronomy.ts:551-556`) and its precip mutates `soil.waterMm` via `updateSoilWithFlux` (`:694-702`), which feeds `waterStress` (`soil.ts:438-445`) and yield factors ([[lat.md/crops#Yield and harvest]]). So a field-level water difference *can* settle into a different lot yield.
- Tile drainage and controlled drainage do change water response by field (`agronomy.ts:570-606`, `tile-drainage.ts#drainedWaterloggingFactor`, [[lat.md/land-water#Drainage]]); `install_tile` and `manage_water_ops` are real tools with `enablingTool: 'install_tile'` notices (`water-operations.ts:334,374`). These are the nearest existing "spatial risk" levers, but they are irrigation/drainage hardware, expressly out of the persona's scope except where a rain decision changes them.
- The realism grid does store per-cell moisture `layers.moistureMm` (`grid-tick.ts:436-446`) with rollups ([[lat.md/spatial-realism#Grid truth]]), so a *future* exposure metric would have somewhere to read from.

## What is broken or missing for an AI agent

- **F-06 — no exposure concept exists.** There is no field `locationM` in state/observation (stage 1), no `correlationGroup`, no spatial-exposure field, and no diversified-vs-concentrated comparison tool. `diversificationToolEntries` (`tools/registry.ts:28,168`) registers agritourism/energy/digester tools, not spatial rain. A grep for `diversif|correlated|exposure|concentrat` in `src/farmbench` finds only enterprise diversification, `owner-exposure` (a labour-safety record), and a scenario description (`runner/scenario-library.ts:248`), none of which measures rain exposure.
- **F-01/F-02 — the risk being diversified is the wrong shape.** Because `convectiveRainCorrelation` is unwired and `fieldWeather` rain is independent per field (`weather.ts:366`), neighbours do **not** share a storm. Concentrating fields therefore does not concentrate flood/dry risk; the calibrated 8.5 km mechanism the persona would trade on is absent, so a "diversified footprint" has no defined advantage over a concentrated one.
- **F-04 — no observability to compare.** `get_field_status` has no position or rain (stage 1); `get_weather_forecast` ignores `field_id` and returns one regional forecast (`tools/registry/observe.ts:418-495`); no alert source in `buildObservation` (`observe.ts:936-969`) reports correlated exposure. The agent cannot even construct the comparison, let alone act on it.
- **F-05 — no consequential flood/dry settlement.** Heavy rain cannot drown a stand: the drown gate reads static `soil.saturation >= 0.99` (`agronomy.ts:1058`, constants `soil.ts:89-130`), and `floodActive` is an event flag rather than a rain outcome. Daily rain is ≤~12 mm (stage 2), so even the water-stress channel barely differentiates fields. A diversified footprint cannot buy downside protection against an event the sim cannot produce.
- **No enabling tool / no decision surface.** No dispatcher rejection or opportunity names a spatial action (stage 1), and `get_profit_levers` / `visibleProfitOpportunities` (`observe.ts#buildObservation`, [[lat.md/tools#Observations]]) carry no spatial-rain lever.

## How to fix

1. Add a `FieldExposureState` seam with real positions and a computed `correlatedExposurePct` (fraction of acreage whose rain is correlated above a threshold via `convectiveRainCorrelation`), updated when the layout or storm cells change.
2. Add `get_field_layout` / `get_rain_exposure` read tools and a `set_field_layout` action (or a per-field `zoneId`/`correlationGroup` argument on planting) so an agent can choose diversified vs concentrated footprints and see the resulting exposure before settlement.
3. Surface exposure in `get_observation` with an `enablingTool` and in `get_field_status` rows, including per-field `rainMmLast48h` and a `floodRisk`/`dryRisk` flag derived from the correlated draw.
4. Wire the correlated draw into soil water and the drown/kill gates (stages 2–3) so concentrated exposure produces a measurable yield downside and diversification a measurable upside.
5. Add a seeded counterfactual that plants the same acreage as one tight cluster vs several far-apart clusters and asserts lower variance / higher minimum NAV for the diversified arm.

## Evidence

Source-verified: `weather.ts:348-394`; `agronomy.ts:551-556,570-606,694-702,1058`; `soil.ts:89-130,438-445`; `grid-tick.ts:436-446`; `tools/registry.ts:28,168`; `tools/registry/observe.ts:418-495`; `observe.ts:936-969`; `water-operations.ts:334,374`; caller greps for `diversif|correlated|exposure|concentrat`. Refs: [[lat.md/spatial-realism]], [[lat.md/precision-agronomy]], [[lat.md/land-water#Drainage]], [[lat.md/crops#Yield and harvest]].

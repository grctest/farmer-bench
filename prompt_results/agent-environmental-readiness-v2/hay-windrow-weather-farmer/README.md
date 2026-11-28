# Audit: hay-windrow-weather farmer (v2, re-run against current source)

**Verdict: works end-to-end for the exposed forage seam; findings are exposure and evidence gaps.** Cut moisture derives from seeded weather, Night curing/spoilage/combustion run on real ticks, the bale gate refuses wet hay, respects capacity and mints one provenance `hay` lot, and a fixed-seed year produces real feed/cash/loss deltas. Forged moisture labels cannot enter.

**Lens:** rain, humidity and heat during cutting and curing; windrow drying, bale moisture, storage spoilage and wet-bale combustion. Out of scope: home life/succession and unrelated tech trees; no constants changed.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads. Evidence: **[source-verified]**, **[runtime-probed]** (Node 26 `--experimental-strip-types`), **[committed-artifact]**. No live provider, no full CLI run (`bun` unavailable).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Cut window](stage-2-cut-window.md)
3. [Night cure](stage-3-night-cure.md)
4. [Baling gate](stage-4-baling-gate.md)
5. [Outcome](stage-5-outcome.md)
6. [Findings and fixes](findings-and-fixes.md)

## Key design docs

- `lat.md/crops.md#Forage enterprise` — cutting, baling and storage choices.
- `lat.md/weather.md#Daily weather` / `#Forecasts` — seeded rain/humidity/heat and pre-cut forecast.
- `lat.md/crops.md#Yield and harvest` — field loss and quality reaching the lot.
- `lat.md/environmental-systems.md#Environmental readiness integration` — environmental quality reaching scoring.

## Key source symbols (current line numbers)

`forage.ts#FORAGE_CROPS` (51), `#FORAGE_COMPATIBLE_STANDS` (85), `#FORAGE_STORAGE` (101), `#FORAGE_STORAGE_CAPACITY_KG` (115), `#FORAGE_COMBUSTION_MAX_LOSS_SHARE` (125), `#cutForage` (~340-393), `#advanceCuring` (396), `#advanceForageNight` (427), `#baleForage` (651), `#applyForageWorkOrderCompletion` (948), `#forageAlerts` (1145); `tools/registry-work-order-forage.ts#forageToolEntries` (31); `labor-system.ts:693` Night caller; `runner/lifecycle-drivers-environmental.ts:1426` (unrelated forage lens).

## Bottom line

- **Works:** all five stages exposed, reachable and consequential; weather-derived moisture, state-derived quality, bounded combustion loss; capacity refusal leaves the windrow intact; forged labels rejected.
- **Broken/missing for an agent:** tool exposes only `alfalfa`/`cover_mix` although the engine accepts clover/vetch/cereal_rye stands; no dedicated forage counterfactual; provisional cut-moisture bands; over-dry hay not docked; combustion risk opaque in status.
- **Resolved since prior run:** none of the five formal findings were fixed.

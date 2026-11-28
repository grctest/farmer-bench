# Hive-siting-environmental-hazards farmer — agentic-readiness audit (re-run vs current source)

**Verdict: Mostly ready, with a relocation seam and proof gaps.** Stock-route, water-point and sprayer-route hazards are scored and exposed; drift deposition is weather/site-dependent and poisons colonies. Remaining gaps: no published fixed-seed siting counterfactual, `manageBeesPlace` can leave a hazardous `siteKind` in the seam after relocation (reposition path now fixed), stock/water hazards ignore neighbour proximity, and current hazard/drift factors are absent from `get_apiary_quality`.

**Lens/persona.** Stock routes, water points and sprayer traffic make sites lethal; siting scores and drift exposure should decide relocation. Honey-only apiary, `--seed 1`, public tools, no live provider.

## Evidence legend
- **[S] source-verified** — direct read of current `src/` and non-test `lat.md/`.
- **[R] runtime-probed** — Node v26 type-stripping on current pure functions.
- **[C] committed-artifact** — baseline JSON as committed.

## What works ([S] unless noted)
- `apiary-quality.ts#assessHiveSiting:675-725` scores `stock_route` (hazard 0.25), `water_point` (0.2) and `spray_adjacent` (0.15×proximity, driftExposureFactor=proximity); exposed via the `assess_hive_siting`/quality surface. A water-point hazard **is** represented (older concern no longer reproduces).
- `driftDepositionFactor` (`weather.ts:1340`) is used in `bees.ts:1000-1014` with seeded field geometry, wind and siting exposure; poisoning applies at `:1021-1051`.
- `nearestSensitiveNeighbour` (`community.ts:612`) feeds `assessHiveSiting` proximity (`bees.ts:979-987`).
- **Relocation fix verified:** `manageBeesReposition` now writes `siteKind: site` (`registry-livestock-bees-actions.ts:1140,1249`) — the older "hazardous siteKind survives relocation" claim is fixed for the reposition path.

## What is broken or missing
1. **High** — No profitable fixed-seed hazard-aware siting season: [C] seeds 1–3 `profitable:false`; [S] `ENVIRONMENTAL_LENSES:13-19` has no siting lens.
2. **Medium (partially resolved)** — Hazardous `siteKind` can survive *placement*: [S] `manageBeesPlace:168-187` sets `placement` but its seam patch (`briefing.seam`/`seamFromPlan`) omits `siteKind`, and `upsertApiarySeam` merges over the prior seam (`registry-apiary-upkeep.ts:96-111`); `bees.ts:980-987` reads `seam.siteKind`, not `placement`. (Reposition path now fixed — F41-02 narrowed.)
3. **Medium** — Stock/water hazards ignore neighbour proximity: [S]/[R] `proximity` is computed at `apiary-quality.ts:679-682` but only `spray_adjacent` uses it (`:711-712`); stock (`:683-692`) and water (`:694-703`) are flat.
4. **Low** — Current hazard not in `get_apiary_quality`: [S] `foundation.ts:609-663` omits `sitingHazardFactor`/`driftExposureFactor` carried by `ApiaryObservation:948+`.

## Stage documents
[1 Orientation](stage-1-orientation.md) · [2 Siting score](stage-2-siting-score.md) · [3 Water and neighbours](stage-3-water-and-neighbours.md) · [4 Placement and relocation](stage-4-placement-and-relocation.md) · [5 Drift exposure](stage-5-drift-exposure.md) · [6 Honey impact](stage-6-honey-impact.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols
`lat.md/community-welfare.md`, `lat.md/weather.md`, `lat.md/compliance-trade.md`; `apiary-quality.ts#assessHiveSiting`, `#SITING_STOCK_HAZARD`, `#SITING_SPRAYER_ROUTE`, `bees.ts#createApiarySystem`, `weather.ts#driftDepositionFactor`, `community.ts#nearestSensitiveNeighbour`, `registry-livestock-bees-actions.ts#manageBeesPlace`, `#manageBeesReposition`.

## Method / constraints
Design docs read first; every gap re-verified against current source. No live provider, no source/tests/config/`lat.md` modified, no golden artifacts touched.

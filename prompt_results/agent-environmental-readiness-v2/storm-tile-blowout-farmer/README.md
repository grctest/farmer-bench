# Storm-tile-blowout farmer — agentic readiness audit (v2, re-run)

## Verdict

**Blowout probability, capacity loss, nightly wiring and repair tools are live; four gaps remain, and the profit lens is still a 1-day proxy.** Storm-conditioned blowout risk is real, a blowout throttles effective drainage to 15%, the nightly agronomy loop emits one `TILE_BLOWOUT` notice and queues a `repair_tile` order, and tools restore capacity at a cost. Still broken: the committed profit lens prices soil N/P/K rather than tile blowout; a direct `repair_tile` call can charge twice via the queued work order; sediment loss is unpriced; blowout clears the outlet setting and repair never restores `waterwayCondition` (runtime-confirmed).

Evidence labels: **source-verified**, **runtime-probed** (read-only Node TS-strip calls), **committed-artifact**. No live provider; nothing outside this folder modified.

## Lens

Storm-driven tile blowouts and erosion only: do storms cause real capacity loss and repair orders, or advisory notices? Out of scope: nutrient recommendations, pest control, marketing except where drainage changes them.

## Key design docs (read first)

`lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/crops.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source symbols (source-verified)

- `tile-drainage.ts#tileBlowoutProbability` (`:451`), `#stormTileBlowoutProbability` (`:503`), `#applyTileBlowout` (`:555-571`), `#repairTileBlowout` (`:574-582`), `#effectiveDrainageCoefficientMmPerDay` (`:178`), `#waterwaySedimentLossKgHa` (`:601`), `#waterwaySedimentLossForField` (`:626`).
- `agronomy.ts:866` calls `settleFieldWeatherAndSoil`; `agronomy-field-weather.ts:125-198` computes probability, rolls `uniform` (`:146-152`), emits one `TILE_BLOWOUT` notice (`:156-169`) and queues `repair_tile` with `repairCostCents` (`:182-195`).
- `tools/registry/infrastructure.ts#repair_tile` (`:885-943`) repairs and posts cost without cancelling the queued order; `crop-interventions.ts#applyTileRepairCompletion` (`:157-206`) posts cost again on completion.
- `observe-views.ts:2232-2274` publishes probability, coefficient and sediment; `observe-alerts.ts:947-948` points to `repair_tile`.
- `runner/lifecycle-drivers-environmental.ts:961-964` registers this id as `soilLens('storm-tile-blowout-farmer', 'soil.N/P/K', ...)`; `scenario-library.ts:791` (`days = 1`).

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Storm signal](stage-2-storm-signal.md) · 3. [Blowout](stage-3-blowout.md) · 4. [Repair](stage-4-repair.md) · 5. [Nightly wiring](stage-5-nightly-wiring.md) · 6. [Sediment](stage-6-sediment.md) · 7. [Profit](stage-7-profit.md)

## What works (source-verified + runtime-probed)

- Storm-conditioned probability: **runtime-probed** dry/windy 0.0284 vs storm 0.1632; cap 0.95.
- Real capacity loss: blowout factor 0.15 in `effectiveDrainageCoefficientMmPerDay`; condition/waterway cuts and repair cost.
- **Runtime-probed:** blowout sets `outletBlocked:false`, `waterwayCondition 1→0.7`, `tileCondition 1→0.6`; repair restores `tileCondition→0.9` but leaves `waterwayCondition 0.7`.
- Nightly wiring with one notice and a `repair_tile` work order; tools registered with fallback schemas.

## What is broken / missing for an AI agent

1. **High** — profit lens prices soil fertility, not tile blowout (`lifecycle-drivers-environmental.ts:961-964`; `scenario-library.ts:791`).
2. **Medium-High** — direct repair can charge twice via the queued work order (`infrastructure.ts:885-943`; `crop-interventions.ts:157-206`).
3. **Medium** — sediment loss is unpriced (`tile-drainage.ts:601-641`; scoring prices N/compaction/stone only).
4. **Medium** — blowout clears `outletBlocked` and repair leaves `waterwayCondition` degraded (runtime-confirmed).
5. **Low** — nightly roll relies on RNG-coordinate coincidence and never passes `yearsSinceInstall`.

## Previously-reported items that no longer reproduce

None: all five prior findings still reproduce against current source.

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

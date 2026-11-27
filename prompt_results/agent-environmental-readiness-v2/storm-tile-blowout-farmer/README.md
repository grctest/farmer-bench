# Storm-tile-blowout farmer — agentic readiness audit (v2)

## Verdict

**The drainage mechanic is live end-to-end; the committed profit evidence is the wrong mechanic.** Storm-conditioned blowout probability, condition/capacity loss, nightly roll with notice and repair work order, a priced repair tool and sediment quantification are all real and reachable. The published lens for this persona, however, varies soil N/P/K — not tile condition or blowout — over one day. A separate defect allows a direct `repair_tile` call to leave the queued repair work order live, enabling a second charge.

Method: docs first (root `README.md`, non-test `lat.md/`), then direct source reads. Pure-function probes were run with Node's TS stripper; no live provider was invoked; nothing outside this folder was modified. Claims are labelled **source-verified** / **runtime-probed**.

## Lens

Storm-driven tile blowouts and erosion only: do storms cause real drainage-capacity loss and repair work, or are they advisory? Out of scope: nutrient recommendations, pest control, marketing.

## Key design docs

- `lat.md/land-water.md#Drainage` — tile capacity, blowout, sediment.
- `lat.md/weather.md#Field weather#Per-field weather and soil settlement` — nightly tile hazard roll.
- `lat.md/crops.md#Soil` — erosion and trafficability.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — drainage/repair tools and fallback schemas.

## Key source symbols (verified present)

- `src/farmbench/engine/tile-drainage.ts#tileBlowoutProbability` (`:451`), `#stormTileBlowoutProbability` (`:503`), `#applyTileBlowout` (`:555`), `#repairTileBlowout` (`:574`), `#tileBlowoutRepairCostCents` (`:545`), `#effectiveDrainageCoefficientMmPerDay` (`:178`), `#waterwaySedimentLossKgHa` (`:601`), `#waterwaySedimentLossForField` (`:626`).
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (`:68`; blowout roll `:125-198`), called by `src/farmbench/engine/agronomy.ts:866`.
- `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` (`:156-184`).
- `src/farmbench/tools/registry/infrastructure.ts#repair_tile` (`:885`, order 60.02); `tools/registry/field-work.ts#install_tile` (`:885`).
- `src/farmbench/engine/observe-views.ts:2232-2274` — blowout probability/coefficient/sediment in `get_field_status`.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#soilLens` (`:409`), lens entry (`:961-964`).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Storm signal](stage-2-storm-signal.md)
3. [Blowout](stage-3-blowout.md)
4. [Repair](stage-4-repair.md)
5. [Nightly wiring](stage-5-nightly-wiring.md)
6. [Sediment](stage-6-sediment.md)
7. [Profit](stage-7-profit.md)

## What works

- Storm intensity (rain and wind) multiplies base blowout probability up to 0.95; runtime probe: dry+windy 0.045 vs heavy rain+wind 0.142.
- A blowout sets `tileBlowout`, cuts `tileCondition` to 60% and `waterwayCondition` to 70%, reducing the effective drainage coefficient by 85% (`blowout = 0.15`).
- Nightly roll is wired through the standard agronomy system, emits `TILE_BLOWOUT` and queues a `repair_tile` work order; the work-order completion and the public tool both restore capacity at a priced cost.
- Observation publishes the probability, coefficient and sediment loss with `install_tile`/`repair_tile` enabling tools.

## What is broken / missing

- **High:** profit lens is soil-fertility proxy (`lifecycle-drivers-environmental.ts:961-964`), 1 day, never mentions tile state.
- **Medium:** direct `repair_tile` does not cancel the queued `repair_tile` work order, so work-order completion can charge the repair twice.
- **Low:** `waterwaySedimentLossKgHa` is a pure helper; no ledger posting attaches sediment loss directly.

Full ranking and fixes: [findings-and-fixes.md](findings-and-fixes.md).

# Stage 6 — Planning response

The final operational question before profit: does a regime-aware crop/planting choice exist and show up in yield? The physics link exists — the regime reaches `weatherForRunDay`, which feeds GDD and soil water — but there is no planning tool that reads the regime, no regime-aware driver, and no counterfactual proving the choice changes yield. In a scored year the regime is neutral, so every plan is identical regardless of climate strategy.

## What works

- Regime-shifted weather reaches agronomy through `weatherForRunDay` (`src/farmbench/engine/agronomy.ts:515-520`; `src/farmbench/engine/weather.ts:949-971`). Because GDD and soil water derive from that weather (`src/farmbench/engine/phenology.ts#gddForDay`, `src/farmbench/engine/soil.ts#updateSoilWithFlux`, [[lat.md/crops#Crop development]]), a forced wet/heat regime in a multi-year run would alter development and stress factors.
- Planting and work-order settlement are real: `plant_field` work orders bind a machine/operator or queue (`src/farmbench/tools/registry-work-order-planting.ts`, [[lat.md/tool-domains#Work-order tools]]) and settle into stands via `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts`, [[lat.md/crops#Yield and harvest]]). An agent can execute a chosen planting date.
- `get_crop_guide` and `record_crop_plan` exist (`src/farmbench/tools/registry/advanced-systems.ts`, `src/farmbench/engine/crop-plan.ts#recordCropPlan`) as planning surfaces, and `get_profit_levers` publishes labelled opportunities (`src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`, [[lat.md/tools#Observations]]).

## What is broken or missing for an AI agent

- **F-06 — no planning tool reads the regime.** A tools-wide grep for `regime|outlook` returns only `get_climate` (and an unrelated scheduler comment); `get_crop_guide`, `record_crop_plan`, and `get_profit_levers` take no climate input. `state.climate` consumers are limited to `weather.ts:596-602`, `agronomy.ts:508-517,1241-1243`, `bees.ts:616`, `livestock.ts:336`, `livestock-tick.ts:362`, and `scouting.ts:104`. There is no `expectedPrecip`/`expectedTemp` field that a plan could be based on, so the agent must reason about the regime entirely on its own from the raw multipliers.
- **F-01 — no plan can differ in a scored year.** With the regime null for all 365 days (Stage 1/4), the crop/planting choice that a regime-aware agent makes is numerically identical to a naive agent's: both see neutral weather. No yield delta is attributable to climate strategy.
- **F-05 — the one explicit planning lever is dead.** `growingSeasonShiftDays` is stored but never applied (Stage 4), so the documented way to choose a planting date relative to a shifted season has no physical consequence. Planting-date yield factors do exist (`src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor`, [[lat.md/engine-support#Timing and task assignment]]), but they are driven by the literal planting day, not by a regime-shifted optimum.
- **No regime-aware driver or counterfactual.** `src/farmbench/runner/scripted.ts` has no `climate|get_climate|regime` references, and the lifecycle drivers only vary crop rotation across years (`lifecycle-drivers.ts:906+`, CROPS_ONLY_ROTATION), not climate response. `docs/reference/` publishes a single `scripted-year-baseline.json` with `years:1`. There is no wet-vs-neutral yield/NAV comparison to prove the mechanic is consequential. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- `weatherYear` (`weather.ts:849-855`) is the exported helper an agent/program would naturally use for a pre-season outlook, but it ignores regimes entirely (Stage 1), reinforcing the blind-planning failure.

## How to fix

1. Add a climate-aware planning tool (or extend `get_crop_guide`/`record_crop_plan`) that takes `get_climate` output and returns a regime-conditioned planting window and crop shortlist, using `growingSeasonShiftDays` once F-05 is implemented; carry the chosen regime into the plan record so it is auditable.
2. Make `growingSeasonShiftDays` shift the crop's effective optimum planting day in `timing-curves.ts#plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, and echo the shifted window in `get_field_status`.
3. Add a `climate_response` lifecycle driver that under the same seed runs a wet-aware plan and a neutral-naive plan in a multi-year horizon and publishes both yields/NAVs; assert the wet-aware arm wins when it should.
4. Replace `weatherYear`'s neutral loop with a regime-aware generation path (or deprecate it) so any external planner sees the same weather the simulation applies.

## Evidence

Source-verified: `agronomy.ts:515-520`; `weather.ts:949-971,849-855`; `timing-curves.ts#plantingDateYieldFactor`; `crop-plan.ts#recordCropPlan`; `scripted.ts` (no climate references); `lifecycle-drivers.ts:906+`; `state.climate` caller list across `src/`; `docs/reference/scripted-year-baseline.json` (`years:1`). Runtime driver probe unavailable (environment EIO), see folder README.

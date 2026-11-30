# transplant-chill-establishment-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Chill is priced at hand-off, the weather factor reaches the field stand, real hand-off tools exist and the establishment bonus reaches yield/NAV; the prior dead-seam suspicion stays resolved. Four gaps remain (1 High, 2 Medium, 1 Low): transplantWeatherFactor is regime-blind, observation exposes only counts, no paired counterfactual exists, and population is conflated with the bonus.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: cold nights at transplanting cut the establishment bonus banked when a nursery plug is moved into the field

## Design docs read first

`lat.md/crops.md#Tillage strategy and field plans` — transplanting and field plans. `lat.md/crops.md#Planting timing and weather losses` — cold checks and replant. `lat.md/weather.md#Daily weather` — night temperature. `lat.md/enterprise-economics.md#Ancillary income` — nursery batch value. root `README.md`.

## Key source symbols (source-verified)

- transplants.ts#transplantWeatherFactor (:206), #useTransplantBatch (:214), #TRANSPLANT_CROPS (:15)
- crop-operations.ts#applyFieldOperationCompletion; crop-completion-harvest.ts yieldPotential path
- water-operations.ts#frostHarvestGateForField (:681); phenology.ts#stageForStandGdd (:563); weather.ts#cropCoefficient
- scoring.ts#computeNav

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Weather Factor](stage-2-weather-factor.md) · 3. [Hand Off](stage-3-hand-off.md) · 4. [Stage Consequence](stage-4-stage-consequence.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 4 (1 High, 2 Medium, 1 Low); 1 resolved since the prior audit

1. **High** — transplantWeatherFactor is regime-blind.
2. **Medium** — Observation exposes only counts.
3. **Medium** — No paired counterfactual lens.
4. **Low** — Population vs bonus conflated.
- **Resolved:** Weather factor not applied to field stand / no hand-off tool / bonus not reaching yield.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

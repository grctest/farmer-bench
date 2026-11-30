# hive-water-stress-forage-dearth-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Daily colony water draw, the health/nectar stress factors, the enabling water action and the observation helper are live in current source; those prior items stay resolved. Four gaps remain (1 High, 3 Medium): refill is still free and non-idempotent, the consolidated readout omits the waterStressed flag, the dearth predicate is bloom-calendar-based rather than drought-weather-based, and no paired watered counterfactual lens exists.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: a colony's daily water draw and a drought-driven nectar dearth jointly cut honey gain and colony health

## Design docs read first

`lat.md/livestock.md#Apiary` — colony state, ration and water. `lat.md/livestock-systems.md#Species-specific husbandry` — bee husbandry. `lat.md/weather.md#Daily weather` — heat and drought. `lat.md/enterprise-economics.md#Apiary quality` — honey grade and value. root `README.md`.

## Key source symbols (source-verified)

- bees.ts#consumeColonyWater (:118), #COLONY_WATER_L_PER_TICK=1 (:72), #COLONY_WATER_STRESS_HEALTH_PER_TICK=0.5 (:76), #COLONY_WATER_STRESS_NECTAR_FACTOR=0.5 (:78), #colonyWaterObservation (:131)
- bees.ts#colonyWaterHaulCostCents (:149), #WATER_HAUL_CENTS_PER_L=2 (:80), #DROUGHT_DEARTH_SEVERITY=0.6 (:79)
- apiary-quality.ts; tools/livestock/registry-livestock-bees-actions.ts; observe-views.ts; scoring.ts#computeNav

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Draw](stage-2-draw.md) · 3. [Stress](stage-3-stress.md) · 4. [Refill](stage-4-refill.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 4 (1 High, 3 Medium); 1 resolved since the prior audit

1. **High** — Refill is free and non-idempotent.
2. **Medium** — Consolidated readout omits waterStressed flag.
3. **Medium** — Dearth predicate is bloom-calendar-based.
4. **Medium** — No paired watered counterfactual lens.
- **Resolved:** Reserve consumption / stress factor / enabling water action / observation helper.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

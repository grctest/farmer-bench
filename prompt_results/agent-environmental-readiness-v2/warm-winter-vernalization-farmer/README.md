# warm-winter-vernalization-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**The suspected dead/advisory seam is resolved: Night chill credit gates GDD and reaches yield, with the calibrated planting haircut live. Three gaps remain (2 Medium, 1 Low): field status omits accumulated chilling hours/requirement, buildObservation has no vernalization/shortfall fields, and no paired warm-winter counterfactual lens exists.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: a warm winter fails the chilling requirement so a winter crop never joints and heads, independent of calendar GDD

## Design docs read first

`lat.md/crops.md#Crop development` — GDD, photoperiod and vernalization. `lat.md/crops.md#Planting timing and weather losses` — planting windows and winter survival. `lat.md/weather.md#Daily weather` — soil temperature and cold-season weather. `lat.md/spatial-realism.md` — per-cell temperature where realism is enabled. root `README.md`.

## Key source symbols (source-verified)

- agronomy.ts#chillingHoursSincePlanting (:733), #WINTER_WHEAT_CHILLING_HOURS=600 (:233)
- phenology.ts#vernalizationProgress (:954), #vernalizationSatisfied (:976), #VERNALIZATION_REQUIRED_CHILLING_HOURS (:134), #stageForStandGdd (:563), #solarGddModifier (:1061)
- timing-curves.ts#CALIBRATED_PLANTING_WINDOWS (:326); crop-completion.ts haircut caller; tools/registry/observability.ts
- observe.ts#buildObservation

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Chilling Accrual](stage-2-chilling-accrual.md) · 3. [Development Gate](stage-3-development-gate.md) · 4. [Provisional Haircut](stage-4-provisional-haircut.md) · 5. [Recovery](stage-5-recovery.md)

## Finding count: 3 (2 Medium, 1 Low); 1 resolved since the prior audit

1. **Medium** — get_field_status omits accumulated hours and requirement.
2. **Medium** — buildObservation has no vernalization/shortfall fields.
3. **Low** — No paired warm-winter counterfactual lens.
- **Resolved:** Suspected dead/advisory seam (satisfaction flag/haircut never consulted).

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

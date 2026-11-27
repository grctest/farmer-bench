# Stage 1 — Soil N pool orientation

**Verdict: EXPOSED, REACHABLE, FUNCTIONAL (partial pool view).**

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:435-`) exposes `soilNitrateKgHa` from `field.soil.nitrateNitrogenKgHa` (`src/farmbench/engine/observe-views.ts:1659-1661`), plus `waterFilledPoreSpace` (`:1751-1752`), `pondDepthMm` (`:1753-1760`), `tileInstalled`/`tileConditionPct`/`effectiveDrainageMmPerDay` (`:1811-1821`) and `nitrogenProcessFlux` (`:1863-1886`).
- Opening pools are calibrated by texture: `src/farmbench/engine/soil.ts#SOIL_NITROGEN_BASELINES` (`:101-`) supplies `nitrateNitrogenKgHa` and `ammoniumNitrogenKgHa` ranges, and `createSoil` (`:189-215`) seeds their midpoints plus `activeOrganicNitrogenKgHa`.
- **Gap:** the view shows nitrate but not ammonium or active-organic-N, so an agent cannot compute a full pool budget from tools alone; `soil.ts#nitrogenProcessFlux` internally reports leaching but the observation omits it (`:1866-1885`).

Design intent: `lat.md/crops.md#Soil` — "SOIL_NITROGEN_BASELINES and dailyNitrogenMineralizationKgHa plus dailyDenitrificationLossKgHa move nitrogen."

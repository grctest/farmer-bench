# 06 — Yield stress and prevented planting

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/crops.md#Soil`, `#Yield and harvest`, `lat.md/enterprise-economics.md#Insurance`: water stress reduces yield; prevented-planting claim available.

## Observed implementation

- `src/farmbench/engine/soil.ts:620-627` — `waterStress(soil)` returns `clamp(1 - (waterMm - wiltingPoint)/(fieldCapacity - wiltingPoint), 0, 1)`; returns 1 when capacity ≤ wilting point.
- `src/farmbench/engine/yield.ts:293-309` — `etDeficitYieldFactor(cropId, etActual, etPotential, stage)` uses the canonical Ky relation: `max(0, 1 - kyForCropStage * (1 - min(1, etActual/etPotential)))`.
- `src/farmbench/engine/insurance-engine.ts:248` — `preventedPlantingCentsForCrop`; `src/farmbench/tools/registry/insurance.ts:459-461` registers `claim_prevented_planting`.
- `src/farmbench/engine/observe.ts:2280` — `buildObservation` publishes water/deadline views to the agent.

## Assessment

Stress→yield math is explicit and the insurance tool exists. No runtime probe confirmed a dryland yield reduction or a paid prevented-planting claim.

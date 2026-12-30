# Stage 5 — Consequence

> Does `compactionYieldFactor` and the cell infiltration modifier reach final yield and cash, with the same persisted value used by every reader?

## What the docs promise

- `lat.md/crops.md#Yield and harvest` — yield is potential reduced by water, nitrogen, heat, frost, lodging and pests; harvest settle derives biological yield from `yieldPotentialPerAcre × cumulativeQuality`.
- `lat.md/enterprise-economics.md` — `soilGradingQualityFactor` is the class/compaction/stone yield fold; `compactionYieldFactor` floors at 0.75.
- `lat.md/spatial-internals.md#Cell kernels` — `waterCellTick` computes `infiltration *= 1 - 0.5 * compaction01`.
- `lat.md/spatial-realism.md#Grid truth` — closed grid quality reaches scoring through `gridQualityFactorFor`.

## Compaction → grading factor → cash (source-verified)

Harvest settlement (`src/farmbench/engine/crop-completion-harvest.ts`, `applyHarvestCompletion`) calls:

```ts
const gradingFactor = soilGradingQualityFactor({
  soilClass: undefined,
  compaction: field.compaction ?? 0,
  deepCompaction: field.deepCompaction,
  rootingDepthCm: field.rootingDepthCm,
  stoneLoad,
  cropId: crop.id,
  lime,
  waterFilledPoreSpace: dynamicWaterFilledPoreSpace(field.soil),
  saturation: field.soil.saturation,
});
```

and then applies it to the lot:

```ts
const settledValueFactor = quality.valueFactor * gradingFactor * ...;
valueCentsPerUnit: Math.round(crop.base_price.amount_cents * settledValueFactor) - dockageCentsPerUnit;
```

`harvestToInventory` writes the lot at that unit value; `settledLotPriceCents` is the single settlement path that turns the lot into cash. So the compaction factor reduces realized **price per unit**, not quantity. The same `soilGradingQualityFactor` call is used by the field observation's `yieldLimiters` (`observe-views.ts:4471`) and its yield projection, so the read and settlement agree.

Probe pure values:

| compaction | `compactionYieldFactor` |
|---|---|
| 0 | 1.000 |
| 0.25 | 0.850 |
| 0.417 | 0.750 |
| 0.5 | 0.750 |
| 1.0 | 0.750 |

`soilGradingQualityFactor(B class, no stones, compaction 0)` = `0.85`; compaction `0.9` (with WFPS 0.5) = `0.6375` → ratio `0.75`. Deep compaction 0.6 at 60 cm rooting = `0.8092`; at 120 cm rooting = `0.8347` (rooting extension recovers ~3% of the factor).

## The editorial value readers agree

- Settlement: `field.compaction` (via `soilGradingQualityFactor`).
- Field observation `yieldLimiters`: same helper on the same persisted `field.compaction`.
- Observation `compactionProjection.yieldFactor`: `compactionYieldFactor(field.compaction)` — the same `compaction` value (note: projection omits the clay/rooting/stone/lime legs, it is only the compaction leg).
- `get_field_status`: `compaction: field.compaction ?? 0`.
- `settledValueFactor` includes `gradingFactor` **once**, so no double-count between the field-level and harvest-level computations.

## Cell infiltration modifier

`src/farmbench/engine/spatial/kernels.ts#waterCellTick`:

```
infiltrated = min(precip, cap) * (1 - 0.5 * compaction01)
```

Probe `consequence.infiltration` (20 mm event, water 140 mm, FC 200, WP 80):

| compaction01 | infiltration mm | runoff mm | water after |
|---|---|---|---|
| 0 | 20 | 0 | 158 |
| 0.9 | 11 | 9 | 149 |

Ratio `0.55` — the modifier is live in the kernel, and `grid-tick.ts:1033` mirrors `field.compaction` into `layers.compaction01` on every dirty-chunk write.

**Limit:** the grid raster's water state is never written back to `field.soil.waterMm` (no `fields:` write in `applyGridTickToState`). Trafficability, the scalar water stress/ET path, irrigation guidance and the scalar `soilGradingQualityFactor` all read the scalar `field.soil`, so compaction's infiltration penalty has no effect there. Its only route to settlement is the grid quality channel (`waterQuality` → `qDay` → `gridQualityFactorFor`, which multiplies `cumulativeQuality` and `biologicalYieldPerAcre` at harvest, both whole-field and zoned). In a normal-rain year that qDay channel is unlikely to be water-limited, so the infiltration modifier effectively never changes cash.

## What works

- `compactionYieldFactor` is bounded and monotone; the 25% floor is enforced (`0.75`).
- The persisted `field.compaction` value is the one read by harvest settlement, observation, `get_field_status` and the grid mirror — no divergent reader.
- `soilGradingQualityFactor` folds class, compaction, stone, deep/rooting and lime in one place and is shared by harvest and observation.
- `waterCellTick` implements the documented infiltration penalty deterministically.

## What is broken / missing for an agent

1. Because no live till/zoned-plant pass writes compaction (see [03-compaction-debit.md](03-compaction-debit.md)), the `compactionYieldFactor` consequence is unreachable in a real run — the factor is wired but never exercised.
2. The infiltration modifier is confined to the grid raster and does not affect the scalar water/trafficability truth an agent plans against.
3. `deepCompaction`/`rootingDepthCm` enter `soilGradingQualityFactor` but their only relief path (deep rip) is not reachable through the public tool schema.
4. `compactionProjection.yieldFactor` publishes only `compactionYieldFactor(field.compaction)`, while settlement also applies `wetUplift`, deep/rooting, stone and lime legs — the read is a lower-bound/incomplete number when those seams are non-neutral.

## Fixes

- Make the compaction write path live (fixes in [03-compaction-debit.md](03-compaction-debit.md)) so this consequence stage is reachable.
- Feed the compaction-reduced infiltration back into the scalar field water (or make the grid the single moisture authority and read `gridMoistureMean` into trafficability), otherwise the modifier is cosmetic.
- Publish the full `soilGradingQualityFactor` breakdown beside `compactionProjection` (or label the projection as the compaction-only leg) so the observation number matches settlement.

## Evidence

- `runtime-probed`: `probes/probe-wet-traffic-compaction.seed1.out` → `purePhysics.yieldFactor`, `purePhysics.gradingFactor`, `consequence`.
- `source-verified`: `src/farmbench/engine/crop-completion-harvest.ts` (`applyHarvestCompletion`, `settledValueFactor`, `valueCentsPerUnit`), `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor`, `#compactionYieldFactor`, `src/farmbench/engine/observe-views.ts` (`harvestExplainView`, `projectFieldBlocks`), `src/farmbench/engine/spatial/kernels.ts#waterCellTick`, `src/farmbench/engine/spatial/grid-tick.ts` (`layers.compaction01` mirror, `gridQualityFactorFor`).
- `lat.md` anchors: `crops.md#Yield and harvest`, `enterprise-economics.md`, `spatial-internals.md#Cell kernels`, `spatial-realism.md#Grid truth`.

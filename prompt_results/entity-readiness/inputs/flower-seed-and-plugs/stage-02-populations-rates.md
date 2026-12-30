# Stage 2 — Seed populations and planting rates

## Scope

Verify `seedPopulationForCrop` and `seedRateSeedsPerAcre` return a real population row for
each flower crop; that a seeds-per-unit / plug-tray figure is published; that
`varietiesForCrop` / `rankVarieties` expose distinct flower varieties; and that the
population reaches the persisted stand via `createCropStand` rather than staying a catalog
claim.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Population band rows | PASS | `src/farmbench/catalog/seed-populations.ts#SEED_POPULATION_BANDS` has `cut_flowers` 30k–80k and `sunflower_flowers` 12k–35k seeds/ac (planted basis) |
| Rate → seeds/ac | PASS | `#seedRateSeedsPerAcre` passes `seeds/ac` through; flower crop JSON `planting.seed_rates` are `seeds/ac` |
| Load-time validation | PASS | `src/farmbench/catalog/crops.ts#parseCropCatalog` calls `assertSeedPopulations`; both flowers resolve accepted |
| Published per-unit figure | PARTIAL | seed SKUs price per `seeds` (1 seed = 1 unit); plug SKUs price per `cell` with a 50-cell tray note, but no seeds/cells-per-unit field is published (FLW-07) |
| Distinct varieties | PARTIAL | `src/farmbench/catalog/data/varieties/varieties.json` has 2 per flower crop; engine `src/farmbench/engine/varieties.ts#varietiesForCrop` returns `[]` for flowers (engine table has no flower rows). `rankVarietiesCanonical` merges catalog rows |
| Population → `createCropStand` | **FAIL on default zoned path** | whole-field path sets `effectData.targetPopulationPerAcre` (1) and `crop-completion.ts#applyPlantCompletion` forwards it to `createCropStand` (line 1135); the zoned path (`createZonedPlantingWorkOrder`, line 1884+) never computes or passes it |
| Catalog variety usable at order | PASS | `order_input` derives `seedCropId` from `seed-<crop>` and checks `catalogVariety.crop_id`; flower catalog varieties match |
| Wall-clock/unit sanity | PASS | `45000 × 0.82 = 36,900` final stand seeds/ac, inside 30k–80k; `18000 × 0.86 = 15,480`, inside 12k–35k |

## Trace

1. `src/farmbench/catalog/data/crops/cut_flowers.json` / `sunflower_flowers.json`: one
   `seeds/ac` rate plus `typical_final_stand_fraction`.
2. `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` loops
   `crop.planting.seed_rates`, calls `#seedRateSeedsPerAcre`, computes `finalStand =
   planted × typical_final_stand_fraction`, checks the band. `assertSeedPopulations` is
   called at catalog load.
3. `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (lines
   1097-1114) computes `flowerTargetPopulation` and `effectiveTargetPopulation` ONLY in the
   whole-field branch; the function branches to `createZonedPlantingWorkOrder` at line 874
   whenever `field.zones` is non-empty.
4. `src/farmbench/engine/scenario.ts` attaches two zones to every opening field
   unconditionally, so the default opening field always takes the zoned branch and the
   flower target is never set.
5. `createZonedPlantingWorkOrder` builds `effectData` at lines 2179-2225 and `plantZone` /
   `replantZone` in `src/farmbench/engine/crop-zone-commit.ts` (lines 1234, 1281) never
   receive `targetPopulationPerAcre`.
6. `src/farmbench/engine/phenology.ts#createCropStand` only stamps `emergedPlantsPerAcre`
   when `input.targetPlantsPerAcre` is given; otherwise the stand has no population target,
   so emergence and replant advice have no baseline.

## Findings

- **FLW-02 (High)** — the flower population band does not reach the persisted stand on the
  default zoned planting path (the zoned path ignores `targetPopulationPerAcre`).
- **FLW-07 (Medium)** — plug SKUs publish a `cell` unit and a 50-cell tray note but no
  `seeds_per_unit`/cells-per-acre mapping, so a plug order cannot be translated into the
  seeds/ac band.
- **FLW-08 (Low)** — engine `varietiesForCrop`/`rankVarieties` return no flower rows; only
  the canonical catalog-merged ranker exposes them.

## Fixes

- Extract the flower target computation from `createPlantingWorkOrder` into a shared helper
  in `src/farmbench/tools/registry-work-order-planting.ts` and call it from
  `createZonedPlantingWorkOrder`, putting `targetPopulationPerAcre` into the zoned
  `effectData` and through `crop-zone-commit.ts` into `plantZone`.
- Add a `seeds_per_unit` (or `cells_per_tray`) field to the flower product rows and a
  `plantingRateForSku` helper in `src/farmbench/catalog/seed-populations.ts` that converts
  plug cells into a `seeds/ac` population before banding.
- Add flower rows to `src/farmbench/engine/varieties.ts` or make `varietiesForCrop` read
  the catalog bundle.

## Regression scenarios

- Positive: planting `cut_flowers` on an opening field (two zones) yields
  `stand.targetPlantsPerAcre ≈ 45000` (or the band basis) after completion.
- Negative: a plant order with `targetPopulationPerAcre` far outside the band is rejected
  (`VALIDATION_ERROR`); a stand with no persisted target does not silently pass an
  emergence check.

## Status

- Evidence class: **source-verified**
- Runtime probe: not performed
- Outcome: **Partially functional** (whole-field only; zoned default loses the target)

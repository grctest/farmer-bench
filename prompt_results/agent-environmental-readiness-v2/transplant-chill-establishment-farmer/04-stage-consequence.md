# Stage 4 — Stage consequence

## Scope

Does a chill-reduced population change stand quality and eventual grade through the planting settlement path?

## What the code intends (and where it reaches)

The intended chain is real in the source:

1. `useTransplantBatch` stores `transplantHealthPct` (or writes `transplantHealthFactor` into zoned order effect data) and `transplantBonusPct`.
2. `applyPlantCompletion` (whole field) multiplies `planterPopulationFactor` by `transplantHealthFactor` and feeds `yieldPotential` via `populationFactor`; `applyZoneDECommit` does the same for zones.
3. `plantingSeedbedFactor`/`establishmentBonusPct` multiply `yieldPotentialPerAcre` by `(1 + establishmentBonus)`; the whole-field and zoned paths both fold the bonus into seed quality (zoned) or the yield potential (whole field).
4. `yield.ts#yieldPotential` multiplies `catalogMaxYield × soilClass × plantingFitness × seedQuality × populationFactor`; `harvestedYield` carries it into the lot; `crop-valuation.ts#growingCropValueCents` feeds `scoring.ts#computeNav`.
5. `grainTestWeightBand(cropId, cumulativeQuality)` and `harvestGrade` derive test weight/grade; the bonus leg enters `cumulativeQuality`, while population enters yield directly.

`crop-operations.ts#applyFieldOperationCompletion` is **not** the planting settlement path: it returns early for non-tillage operations. The live path is `crop-completion.ts#applyPlantCompletion` and `crop-zone-commit.ts#applyZoneDECommit`.

## What is broken: the settlement never happens

Both runtime paths throw before any stand exists (`probes/probe-settlement-blocker.seed1.out`):

- **Default zoned field (F-001, 40 acres / 2 × 20-acre zones):** the active transplant order has `populationFactor: 0.0047619` and `transplantHealthFactor: 0.9`. The first `end_phase` after hand-off throws:
  `zone commit failed for order WO-001 zone Z-01 (plant): VALIDATION_ERROR: populationFactor must be within 0.2..1.5`.
  `applyZoneDECommit` calls `plantZone` → `validateZonePlant` (`src/farmbench/engine/crop-zones.ts`) which enforces the 0.2..1.5 range on every zone planting.
- **Standard whole-field clone (zones removed):** `applyCropWorkOrderCompletion` throws:
  `planting work order WO-001 has inconsistent seed data`.
  `applyPlantCompletion` computes `expectedPopulationFactor = seedUnits / (seedRate.quantity * order.acres)`; for a transplant order `seedUnits` is set to the full seed rate (`4,200,000`) while `effectData.populationFactor` is the cell ratio (`0.0047619`), so the equality check fails by construction.

Consequences:

- No `CropStand` is created, so no population, seed quality, yield potential or grade reaches harvest or NAV.
- Because `useTransplantBatch` already consumed the batch at hand-off and the field was never planted, the order's failure leaves the agent with a charged nursery batch and no stand.
- The 20,000-cell cap plus the 0.2 zone floor makes the default field unusable even before the whole-field validation bug: the only crop that gets close (pumpkin) yields 0.19 on a 20-acre zone, and every other crop is well below.

## Intended consequence (counterfactual arithmetic, not a settled run)

`probe-profit-consequence.seed1.out` evaluates the same formula with the cold factor 0.9 and the same-day warm factor 1.0:

| Metric (dry bean, 40 acres, 20k cells) | Cold hand-off | Warm night |
|---|---:|---:|
| `populationFactor` | 0.0042857 | 0.0047619 |
| `seedQuality` (incl. bonus) | 0.505 | 0.510 |
| `yieldPotentialPerAcre` | 3.6793 | 4.1286 |
| Full-field potential value (cents) | 4,121 | 4,624 |
| Test weight band (lb/bu) | 61.0 | 61.1 |

- The relative yield-potential loss is **10.88%**. Population reduces yield directly; the bonus leg (1% cold vs 2% warm for dry bean) also feeds seed quality, but the change in test weight (0.1 lb/bu) is too small to change harvest grade at this point in the season.
- In this codebase, harvest grade is driven by moisture/test weight and mature-crop stress, not by population directly; population's grade effect is indirect through `cumulativeQuality` (the bonus leg), while its main effect is on yield and therefore cash.

## Evidence

- `probes/probe-settlement-blocker.seed1.out`: both throws and their exact messages.
- `probes/probe-profit-consequence.seed1.out`: intended cold/warm arithmetic; bonus rounding table.
- Source: `src/farmbench/engine/crop-completion.ts` (`applyPlantCompletion`, `yieldPotentialPerAcre`), `src/farmbench/engine/crop-zone-commit.ts` (`applyZoneDECommit`), `src/farmbench/engine/crop-zones.ts` (`validateZonePlant`, `plantZone`), `src/farmbench/engine/yield.ts` (`yieldPotential`, `harvestedYield`), `src/farmbench/engine/crop-valuation.ts` (`growingCropValueCents`), `src/farmbench/engine/scoring.ts` (`computeNav`).

## Fixes

1. **Whole-field validation:** in `applyPlantCompletion`, when `effectData.transplantBatchSnapshot` is present, derive `expectedPopulationFactor` from `snapshot.cells / (seedRateSeedsPerAcre(crop) * order.acres)` (or compare against the snapshot cells) instead of `seedUnits / target`. Do not fail the seed-data check for a legitimately cell-scaled transplant order.
2. **Zoned floor:** in `validateZonePlant`, allow the transplant-batch population factor through the 0.2..1.5 check (or apply the zone population response to a base factor and clamp separately) so a cell-scaled transplant can settle. Keep the normal seed-planting floor for non-transplant orders.
3. **Batch sizing:** scale `MAX_TRANSPLANT_CELLS` by destination field/zone area, or define a transplant plant-population conversion rather than comparing plug cells 1:1 with seed-population units.
4. Add a regression test that completes a transplant planting order in both the whole-field and zoned paths and asserts the resulting `CropStand.populationFactor` and `yieldPotentialPerAcre` reflect the chill factor.

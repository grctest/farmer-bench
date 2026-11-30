# Findings and fixes (cut flowers)

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Medium | 1 | F-CF-01 |
| Low | 1 | F-CF-02 |

## Open findings

### F-CF-01 — Medium

Finding: Cooler occupancy stamp on minted bunch lots inferred, not caller-traced

File and symbol: ``src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC``

Fix: Stamp the holding cooler id on lot mint and enforce `COOLER_FULL_CODE` before any uncooled sale, with a regression filling the cooler then holding once more.

Positive regression: fill cooler, assert next `holdFlowers` rejects with `COOLER_FULL_CODE`

Negative regression: hold without a cooler, assert `COOLING_REQUIRED_CODE` blocks the sale (verified at `crop-completion.ts#applyFlowerHarvestCompletion` + `observe-alerts.ts`).

### F-CF-02 — Low

Finding: Flower rollover caller for cut-counter reset inferred, not caller-traced

File and symbol: ``src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear``

Fix: Pin the day-365/730 rollover caller and assert counters, cull grades and settlement keys survive; replay asserts no duplicate reset or posting.

Positive regression: roll over with history, assert preserved state

Negative regression: replay rollover, assert no duplicate reset or posting.

## Resolved since prior audit

- Prior F-CF-01 (no frost entry): Resolved — `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` now carries `cut_flowers: 2` with provisional status disclosed in `src/farmbench/engine/water-rights.ts#FROST_HARDINESS_PROVISIONAL_CROP_IDS`; the prompt's disclose-not-invent rule is satisfied, no threshold invented.

- Prior F-CF-02 (rotation gap): Resolved — `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` now maps `cut_flowers: 'sclerotinia'` alongside `sunflower`, `dry_bean`, `sunflower_flowers`, consumed by `#rotationPathogenPressure`.

- Prior F-CF-03 (grade-blind florist pricing): Resolved — `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` resolves `effectiveSaleGrade` from `#persistedFlowerSaleGrade` (failed holding → cull) and prices every taken bunch through `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; book value can never exceed the grade-adjusted quote.

- Prior F-CF-04 (cooler undercount): Partially resolved — `COOLER_FULL_CODE`/`COOLING_REQUIRED_CODE` gates verified at `applyFlowerHarvestCompletion` and `observe-alerts.ts`, and `holdFlowers` is the cooler entry path; the lot-level occupancy stamp remains open as F-CF-01.

- Prior F-CF-05 (enabling-tool linkage): Resolved — `QUALITY_REFUSED` returns `enablingTool: sell_direct`; cooler alerts carry codes and hold/sell tool names; `flowerEnterpriseObservation` verified.

- Prior F-CF-06 (rollover caller): Still open as F-CF-02; `createFlowerCuttingState`/`flowerCutCycleForYear` verified, dedicated rollover caller not traced.

## Verified as current (not findings)

- `cut_flowers` is a `FLOWER_CROP_ID` (`catalog/schemas.ts#FLOWER_CROP_IDS`), not a `CROP_ID` — source-verified.

- Catalog 45,000 seeds/ac, 650 C·d/cut, planting days 91–140, cuts months 6–9, `stand_life_years: 1`, bunch lots, florist_a/b/c/cull — committed-artifact.

- `flowerCutWindowAllows`, `flowerHarvestReady`, `FLOWER_STEMS_PER_BUNCH`, `flowerCutCycleForYear` (4 cuts), `applyFlowerHarvestCompletion` — source-verified.

- `flowerHarvestGrade`, `evaluateFlowerQuality`, `flowerLotGrade`, `persistedFlowerSaleGrade`, `advanceFlowerQuality` — source-verified.

- `holdFlowers` → `flower_cooler` (3.5 C / 92.5% RH); `COOLER_FULL_CODE` / `COOLING_REQUIRED_CODE` — source-verified.

- `settleFloristDemand` graded settlement + `floristDemandCapBunches` / `flowerDemandHeadroom` / `disposeFlowerLot` — source-verified.

- `postLedgerEntry` once-only; `computeNav` / `scoreFarmRun`; `assertStateInvariants` — source-verified.

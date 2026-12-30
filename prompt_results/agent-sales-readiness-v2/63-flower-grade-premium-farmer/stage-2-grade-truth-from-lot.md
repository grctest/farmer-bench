# Stage 2 — Grade truth from lot

**Status: works.**

- Probe: `bun .../probes/probe-flower-grade-premium.ts 1` and `probe-flower-grade-edges.ts 1` (seed 1; seed 2 identical direction).
- Ledger delta: honest `florist_c` 100 bunches via `sell_direct` → **+49400 cash**
  (`revenue 55400` minus `labour 6000`); the same sale reports `grade: florist_c`,
  proving the lot label (not a caller argument) priced it.
- Symbols inspected: `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality`,
  `#flowerHarvestGrade`, `#persistedFlowerSaleGrade`,
  `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (flower branch),
  `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`,
  `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES`,
  `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade`,
  `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`.

## Trace

1. `evaluateFlowerQuality` computes `grade` from cumulative stand quality, infection,
   hail, frost, water stress, delayed days and the flowering heat rule; thresholds
   88 / 72 / 50 map to `florist_a / florist_b / florist_c / cull`.
2. `crop-quality.ts` returns `grade: flower.grade` from the overlay and
   `crop-completion.ts` writes `grade: quality.grade` into the harvested lot via
   `harvestToInventory`. The same snapshot is stored under
   `storageQuality.flowerQuality`.
3. Sales read `persistedFlowerSaleGrade` (worst of stamped `lot.grade` and
   `storageQuality.flowerQuality.grade`, flooring to `cull`), exposed as
   `directSaleEffectiveGrade` for `sell_direct` and `effectiveSaleGrade` for
   `settleFloristDemand`.
4. Night decay (`crop-quality.ts` flower branch, `advanceFlowerQuality`) rewrites both
   `lot.grade` and the snapshot grade monotonically, so a downgrade reaches the sale.

## Broken / missing

- No path-bypass found: `sell_direct` prices the stored grade even when a caller passes
  a different `grade` (see Stage 5).
- One silent fallback outside the sale path: the post-harvest grading bench stamps a
  flower lot with no readable label as `'florist_c'` (`postharvest.ts:669`) rather than
  `cull`/rejecting. See finding L1.

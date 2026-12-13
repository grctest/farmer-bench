# Stage 6 - Seed expense and the enterprise budget

The seed expense must be source-derived on the correct unit basis, post once, and reach scoring.

**Verdict: Fully functional for seed SKUs (source-verified); no budget row for plugs.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Seed cost per acre is source-derived | Pass | source-verified | `src/farmbench/catalog/economics.ts#seedCostCentsPerAcre:89-120` finds `seed-<crop>` and multiplies rate x catalog price when units match |
| Flower units match | Pass | source-verified | Crop rate `seeds/ac` (`cut_flowers.json:33`) vs SKU unit `seeds`; cost is `45,000 x 8c = 360,000c/ac` and `18,000 x 12c = 216,000c/ac` |
| Gross revenue uses the bunch basis | Pass | source-verified | `#grossRevenueCentsPerAcre` prices `12,000 bunch/ac x 650c` and `5,400 x 900c` from the crop row |
| Indicators and provenance gaps | Pass | source-verified | `#cropEconomicIndicators`, `#provenanceGaps` |
| Expense posts once | Pass | source-verified | `src/farmbench/tools/registry-work-order-planting.ts#postPlantingSeedExpense:1655-1664`; settled marker `markPlantingSeedSettled:1674` |
| Reaches scoring | Pass | source-verified | Seed expense debits `seed`/cash or inventory; `src/farmbench/engine/scoring.ts#scoreFarmRun`/`#computeNav` read the resulting cash and inventory |
| Plug has a budget row | **No** | source-verified | `findSeedProduct` is hard-coded to `seed-${cropId}` (`economics.ts:239-244`), so `plug-*` is never priced |

## Full trace

- **Public tool:** `plant_field`; `get_crop_guide`.
- **Handler:** `registry-work-order-planting.ts`, `postPlantingSeedExpense`.
- **Mutation:** ledger and cash; `seedSettled` on the work order.
- **Night caller:** none; the expense posts at planting dispatch.
- **Observation:** `seedCostCents`, `seedSource` (`registry-work-order-planting.ts:1675-1682`).
- **Ledger effect:** `seed` debit / `cash` or `inventory` credit.
- **Source symbols:** `seedCostCentsPerAcre`, `grossRevenueCentsPerAcre`, `cropEconomicIndicators`, `provenanceGaps`, `postPlantingSeedExpense`.
- **Evidence class:** source-verified.

## Analysis

The seed SKU has an internally consistent budget: the population unit matches, the price is catalog-backed, and the bunch basis is used rather than a bushel basis. The plug SKU is invisible to the same function, so a farmer planning plugs sees no seed cost or margin row even though the tray has a catalog price.

## Stage findings

- **FLW-01 (High):** the plug has no budget identity.
- **FLW-05 (Low):** the numbers are provisional with no season evidence.

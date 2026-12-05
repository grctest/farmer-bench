# 84 / Stage 2 — Label table

Engine authority: `CROP_PROTECTION_LABELS`
(`engine/application-constraints.ts:696-769`, five SKUs) converted by
`protectionProductLabel` (`:804-840`). Catalog:
`src/farmbench/catalog/data/products/crop_protection.json` (five SKUs).

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| SKU parity | Catalog ids = label ids exactly: herbicide-broadleaf/grass, insecticide-generic, fungicide-generic, fungicide-blight | source-verified (both files read) | Pass |
| Rate/PHI/wind/buffer/stage | Per-SKU `maxRateLPerAcre`, `phiDays` (30/30/21/14/7), `maxWindMs`, `bufferM`, `stageCutoffStage`, `plantBackDays`, `annualMaxRateLPerAcre`, RUP only on insecticide-generic, `crops:['potato']` only on fungicide-blight | source-verified | Pass |
| Unit integrity | `protectionProductLabel` copies `maxRateLPerAcre → maxRateLbPerAcre` and annual likewise (`:815-818`); gate conditions set `rateLbPerAcre = rateLPerAcre` (`work-order-label-checks.ts:177,488`). Comparisons are L/ac-vs-L/ac internally, but the public engine `ProductLabel` type speaks lb/ac | source-verified | Partial — Low (F4) |
| REI data | No per-product REI in `ProtectionLabel`; converter hardcodes `reiHours: 12` for all (`:813`); completion hardcodes 12 again (Stage 6) | source-verified | Partial — uniform, disclosed |
| Catalog notes vs engine | Notes carry *recommended* rates below engine maxima (grass 1.0 vs max 1.5; insecticide 0.5 vs 0.75; fungicide 0.75 vs 1.0; broadleaf note says max 2.5 ✓). Gate uses engine max only — notes cannot override (verified: `createSprayWorkOrder` reads label table, never notes) | source-verified | Partial — **F3** |
| Under-rate floor vs note rates | `applySprayLabelChecks` flags `<85% of engine max` as under-rate violation (`work-order-label-checks.ts:207-213`). Following the catalog note rate for insecticide (0.5/0.75=67%) triggers it | source-verified | **F3 (Medium)** |

## Stage verdict: Partial

The five-SKU table is coherent and catalog notes cannot override engine
rules, but recommended-rate notes sit below the engine under-dose floor,
so a note-following agent is penalised for obeying the catalog.

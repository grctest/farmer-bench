# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Catalog | `animals.json`: `guardian_dog`, "Guardian dog", working-animal units, 40,000c/head (catalog price; read earlier in session) | source-verified |
| Limit | `WORKING_DOG_CAP = 4` (`src/farmbench/engine/livestock-constants.ts`), shared by buy side, housing/welfare denominator and guardian assignment | source-verified |
| Fifth dog | `buyLivestock` returns `WORKING_DOG_LIMIT_EXCEEDED` when over the cap (`registry-livestock-sales.ts`) | source-verified |
| No revenue identity | `speciesForLivestockProduct` has no case mapping any product to `guardian_dog` | source-verified |

## Findings

- GD-F03 (Low, resolved): the dog's lifecycle baseline exists in `calibrated-livestock.ts:87-92` (`daysToMarket` 0, FCR 3, mortality 0.0002, manure 0.5) with no growth-curve entry by design; the buy-side cap and shared constant are verified.

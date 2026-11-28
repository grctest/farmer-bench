# Stage 01 — Identity and catalog (P2O5/K2O)

**Intent.** Both products are validated catalog entries with state-derived price and units.

| Gate | Current source | Result |
|---|---|---|
| Catalog | `fertilizer.json` includes `fertilizer-p2o5` and `fertilizer-k2o`; `loadProductCatalog` validates | Pass |
| Engine identity | `fertilizer.ts#isFertilizerProductId` includes both; `#fertilizerNutrientApplication` maps them to phosphorus/potassium | Pass |
| Price/units | from catalog/`input-market.ts`; work order requires category fertilizer + unit lb | Pass |

**Evidence matrix:** catalog ids [source-verified Pass]; identity helper [source-verified Pass]; state-derived price [source-verified Pass].

**Findings:** none. **Regression:** + valid product dispatches; - unknown product/non-lb unit -> `UNKNOWN_ID`/`VALIDATION_ERROR`.

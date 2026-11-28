# Verification — nitrogen fertilizer

**Method / labels.** Direct reads of current `src/farmbench/` and designated `lat.md/` on 2026-11-28. Prior packs are **historical/committed-artifact**. No dispatcher probe, `bun test`, check chain or live provider (no authorization): nothing is **runtime-probed**. All findings are **source-verified**.

| Step | Current symbol | Evidence |
|---|---|---|
| Catalog | `catalog/data/products/fertilizer.json#fertilizer-n`, `products.ts#loadProductCatalog`, `schemas.ts#CROP_IDS` | source-verified |
| Tool registry | `tools/registry.ts#TOOL_REGISTRY`, `tools/registry/inputs.ts#order_input`, `registry-work-orders.ts#createFertilizerWorkOrder` | source-verified |
| Handler/mutation | `engine/input-market.ts#placeInputOrder`, `deliverInputOrder`, `postLedgerEntry` | source-verified |
| Application | `fertilizer.ts#isFertilizerProductId`/`#fertilizerNutrientApplication`, `soil.ts#applyNutrients`, `crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Enterprise | `yield.ts`, `nutrient-demand.ts`/`nutrient-sufficiency`, `scoring.ts` | source-verified |
| Observation | `get_input_market`, `buildObservation` scouting/inventory views | source-verified |
| Ledger/NAV/invariants | `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | source-verified |

| Stage | Verdict | Findings |
|---|---|---|
| 01 Identity/catalog | Functional | — |
| 02 Purchase/inventory | Functional | F-I4 |
| 03 Application mechanics | Functional | F-I1, F-I2, F-I3 |
| 04 Best/worst use | Functional with caller-label gap | F-I1, F-I2 |
| 05 Enterprise effect | Functional | — |
| 06 Observation/alerts | Functional | F-I4 |
| 07 Failure/recovery | Partial | F-I1, F-I2 |
| 08 Profit/repeatability | Not verifiable | F-I5 |

**Guard checks:** catalog product required (category `fertilizer`, unit `lb`, `isFertilizerProductId`); rate must be finite/positive or come from a planned prescription; top-dress past crop cut-off -> `TOP_DRESS_CUTOFF`; caller price keys ignored. **Limitation:** source proves defects, not dispatcher success or entity profitability; no runtime claim.

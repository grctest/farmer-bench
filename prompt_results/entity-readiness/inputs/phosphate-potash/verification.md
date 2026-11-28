# Verification — phosphate & potash fertilizer

**Method / labels.** Direct reads of current `src/farmbench/` and designated `lat.md/` on 2026-11-28. Prior packs **historical/committed-artifact**. No dispatcher probe, `bun test`, check chain or live provider (no authorization): nothing **runtime-probed**. All findings **source-verified**.

| Step | Current symbol | Evidence |
|---|---|---|
| Catalog | `fertilizer.json#fertilizer-p2o5`/`#fertilizer-k2o`, `products.ts`, `schemas.ts#CROP_IDS` | source-verified |
| Tool/handler | `order_input` (`inputs.ts`), `createFertilizerWorkOrder` (`registry-work-orders.ts` 900-1100) | source-verified |
| Purchase | `input-market.ts#placeInputOrder`/delivery, `postLedgerEntry` | source-verified |
| Application | `fertilizer.ts#isFertilizerProductId`/`#fertilizerNutrientApplication`, `soil.ts#applyNutrients`/`#applyNutrientFlux` | source-verified |
| Runoff | `soil.ts#PHOSPHORUS_RUNOFF_THRESHOLD_KGHA`/`#POTASSIUM_RUNOFF_THRESHOLD_KGHA`/`#phosphorusPotassiumRunoffKgHa`; caller `agronomy-field-weather.ts` 302 | source-verified |
| Enterprise/observation | `yield.ts`, `scouting.ts`, `buildObservation`, runoff observability tools | source-verified |
| Ledger/NAV/invariants | `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | source-verified |

| Stage | Verdict | Findings |
|---|---|---|
| 01 Identity/catalog | Functional | — |
| 02 Purchase/inventory | Functional | F-I4 |
| 03 Application mechanics | Functional | F-I1, F-I2 |
| 04 Best/worst use | Functional with caller-label gap | F-I1, F-I2 |
| 05 Enterprise effect | Functional (runoff live) | — |
| 06 Observation/alerts | Functional | F-I4 |
| 07 Failure/recovery | Partial | F-I1, F-I2 |
| 08 Profit/repeatability | Not verifiable | F-I5 |

**Guard checks:** catalog product required; rate finite/positive or prescribed; wrong crop/unit rejected; caller price ignored; runoff thresholds live with a nightly caller. **Limitation:** source proves defects, not dispatcher success or profitability; no runtime claim.

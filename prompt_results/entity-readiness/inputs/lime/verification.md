# Verification — lime

**Method / labels.** Direct reads of current `src/farmbench/` and designated `lat.md/` on 2026-11-28. Prior packs **historical/committed-artifact**. No dispatcher probe, `bun test`, check chain or live provider (no authorization): nothing **runtime-probed**. All findings **source-verified**.

| Step | Current symbol | Evidence |
|---|---|---|
| Catalog | `soil_amendment.json#lime` (1 of 5; unit `t`, unresolved note), `products.ts`, `schemas.ts#CROP_IDS` | source-verified |
| Tool/handler | `order_input` (`inputs.ts`), `createLimeWorkOrder` (`registry-work-order-lime.ts`), rate ceiling 10 t/ac (57-60) | source-verified |
| Purchase | `input-market.ts#placeInputOrder`/delivery, `postLedgerEntry` | source-verified |
| Application | `soil.ts#applyLime` (672-684), `#phQualityFactor` (690-697), `crop-operations.ts#applyLimeWorkOrder` (379-438), incorporation lag (1468+) | source-verified |
| Enterprise/observation | `yield.ts`, `scouting.ts`, `buildObservation`, pH views | source-verified |
| Ledger/NAV/invariants | `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | source-verified |

| Stage | Verdict | Findings |
|---|---|---|
| 01 Identity/catalog | Functional with premise/unit gap | F-L0 |
| 02 Purchase/inventory | Functional | F-I4 |
| 03 Application mechanics | Functional | F-L0, F-I4 |
| 04 Best/worst use | Functional (rate ceiling live) | F-L0 |
| 05 Enterprise effect | Functional | — |
| 06 Observation/alerts | Functional | F-I4 |
| 07 Failure/recovery | Functional | — |
| 08 Profit/repeatability | Not verifiable | F-I5 |

**Guard checks:** rate finite, positive and <= 10 t/ac -> else `VALIDATION_ERROR`; catalog-backed price/unit; surface credit 30% with pending incorporation; caller price ignored; rejected order posts nothing. **Limitation:** source proves defects, not dispatcher success or profitability; no runtime claim.

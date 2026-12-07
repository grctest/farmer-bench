# Stage 3: Basis rejection

A caller-supplied basis is ignored in favour of engine terms, with a clear report.

| Field | Value |
|---|---|
| Public surface | `settle_elevator`, `haul_load`, `get_elevator_matrix` |
| Schema args | `basisCentsPerBu`, `premiumCentsPerBu`, `priceCentsPerBu` (settle) |
| Handler | `settle_elevator` (`logistics.ts:1376`), `haul_load` (`logistics.ts:945`) |
| Engine terms | `engineBuyerTermsOverrides(state)` (`logistics.ts:330`) and `deriveBuyerTerms` (`logistics.ts:361`) |
| Evidence class | source-verified |

`rankHaulDestinations` merges only engine sources: persisted `buyerTermsOverrides`, standing-derived basis, and catalog premium (`logistics.ts:462-466`). No registry tool passes a caller `overrides` object, so a caller cannot inject basis into the ranking.

At settlement the caller marks are read but never used. The comment and code at `logistics.ts:1543-1551` state the lot settles to the engine market price; caller basis/premium are reported in `ignoredArgs` (`logistics.ts:2049-2053`). The legacy no-lot calculator keeps the caller price but is `PREVIEW_ONLY` and posts no ledger entry (`logistics.ts:1380-1394`).

Result: **pass**.

# Stage 2: Sale gate

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `lienSaleGuard` is the shared guard; `lienSaleStatusForLot` the shared query | `src/farmbench/engine/lender.ts:832`, `:881` |
| Reachable | A pledged lot id | `programsState.applications` |
| Executed | Spot, elevator, direct, livestock-product, donation and forced-sale paths ask the query | `lat.md/finance.md#Lender covenants and collateral` |
| Effective | `saleBlocked` with `SALE_REQUIRES_LIEN_RELEASE` and `pay_off_lien`/`release_lien` | `lender.ts:853-865` |
| Observable | Lot badge and refusal share one decision | same |
| Settled | A blocked sale posts nothing | same |
| Repeatable | Unpledged lot is never blocked | `lender.ts:881-900` |

## Trace and notes

- **F-01 (High):** `deliver_to_coop` (`src/farmbench/tools/registry/community.ts:511-640`) never calls `lienSaleGuard` or `lienSaleStatusForLot`; its `neighbourSaleBlock` (`src/farmbench/engine/community.ts:372-...)` covers food-safety, graded-lot and traceability gates but not pledges. The donation outlet likewise reads `donationOutletDecision`, which reads the shared outlet refusal but not the lien. A pledged bushel lot can therefore be disposed of through these outlets.
- The lien decision derives the enabling tool from persisted payoff/release markers (`lender.ts:847-865`), so the refusal is correct wherever it is used.
- `LIEN_LOCK_MODE` stays `memo_only` (`lat.md/finance.md#Lender covenants and collateral`): only explicitly pledged collateral is refused, and the default-settlement lien memo alone does not block.
- `powerExportLienBlock` in the diversification tools hardcodes `release_lien` instead of forwarding the guard's tool (recorded in the digester seam audit).

Findings: F-01.

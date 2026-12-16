# Stage 5 — Cross-instrument gates (collateral/lien)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Guard coverage | 17 non-test `lienSaleGuard(...)` call sites outside its definition: markets, markets-specialty, markets-tool-sell-spot, market-system, marketing-contracts, perennial-blocks (2), machinery, machinery-auction (2), structures, manure, leases, diversification, logistics | Pass |
| Refusal code | `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien` then `release_lien` | Pass |
| Badge/refusal agreement | `lienSaleStatusForLot` and `lienSaleGuard` share `lienSaleDecision` | Pass |
| Refusal side effect | Refusing handlers call `withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER)` before returning the rejection | **Fail (LIEN-A)** |
| Covenant reads the marker | `covenantInputsFromState.collateralSoldWithoutConsent` | Pass |

Trace: `src/farmbench/engine/lender.ts#lienSaleGuard`; marker writes at `tools/registry/markets.ts:760`, `machinery.ts:1503`, `logistics.ts:1487`, `leases.ts:1069`, `markets-specialty.ts:957`, `structures.ts:240`.

Finding **LIEN-A** (High): the marker is written even though the sale is refused, so the covenant records a sale that never happened, permanently and across years (LIEN-B). Fix and regressions in stage 4.

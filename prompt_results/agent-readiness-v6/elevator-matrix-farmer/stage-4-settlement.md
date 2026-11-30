# Stage 4 — Settlement

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `logistics.ts#settle_elevator:1292`; `markets-tool-sell-spot.ts#sell_spot`; `markets-specialty.ts`; `market-sale-redirect.ts#cropSaleRedirectFor` | outlet parity | source-verified |
| Reachable | `lotId`/`inventoryLotId` in shared vocabulary; `lienSaleGuard` | no caller price admission | source-verified |
| Executed | `engine/elevator.ts#buildSettlementTicket:871` | live ticket | source-verified |
| Effective | `market-sale-paths.ts#settledLotPriceCents` + reputation at `logistics.ts:1662` | grade/shrink/dockage/cash once | source-verified |
| Observable | ticket lines reconcile to paid bushels | source-verified |
| Settled | one inventory/cash posting; invariants | source-verified |
| Repeatable | second settlement guarded | source-verified |

## Complete trace

`buildSettlementTicket` applies grade discounts, shrink, drying credits, cracked/mixing/inspection dockage, mycotoxin and malting/IP value; `settle_elevator` posts one inventory/cash entry. Caller `basisCentsPerBu`/price marks are not in the schema vocabulary and are ignored or rejected. The no-lot calculator is advisory, not a sale. **V30-01 re-verified fixed**: reputation terms are applied in the live path at `logistics.ts:1662`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.

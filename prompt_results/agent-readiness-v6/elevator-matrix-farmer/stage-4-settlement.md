# Stage 4 — Settlement (elevator-matrix farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

`settle_elevator` (M/A/E) and `sell_spot` (E) post one inventory/cash posting with grade discounts, shrink, drying credit, cracked/mixing/inspection dockage, mycotoxin and malting/IP value. Caller price/basis/premium marks cannot bypass engine value or lien gates.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `settle_elevator` (M/A/E) | `logistics.ts:1292` | source-verified |
| `sell_spot` (E) | `markets-tool-sell-spot.ts:103` | source-verified |
| Ticket / reputation terms | `elevator.ts#buildSettlementTicket:871`; `logistics.ts:1662-1665` | source-verified |
| Caller-price integrity | `market-sale-paths.ts#settledLotPriceCents:205` / `#gradeDiscountFromPriceCents`; `lender.ts#lienSaleGuard:661` | source-verified |
| Sale parity | `market-sale-redirect.ts#cropSaleRedirectFor`; `markets.ts#sellSpotLot` | source-verified |

## Complete trace

- **Public tool/action & schema:** two sales tools with ignore-args handling for caller price marks.
- **Registration & availability:** `logistics.ts`/`markets-tool-sell-spot.ts`; gated by lot quantity and lien.
- **Handler:** `settledLotPriceCents` derives price from engine market + buyer standing; `applyReputationTermsToSettlement` applied at `logistics.ts:1662` (V30-01 fixed); cracked/mixing dockage from ticket.
- **Engine mutation:** lot quantity reduced, cash posted once.
- **Scheduler/Night caller:** n/a for synchronous sale.
- **Persisted state/invariants:** unique ticket IDs; lot quantity reconciliation; no-lot `settle_elevator` is calculator-only (not a sale).
- **Observation/alert:** inspection defect reveal (`elevator.ts:743`) surfaces dockage.
- **Ledger/NAV settlement:** one posting per lot; NAV consumes persisted cash/inventory.
- **Exact source symbols:** `logistics.ts#settle_elevator`, `markets-tool-sell-spot.ts#sell_spot`, `elevator.ts#buildSettlementTicket`, `market-sale-paths.ts#settledLotPriceCents`.

**No finding.** Sale-outlet gate parity and caller-price integrity are source-supported; the prior reputation-ticket gap is fixed.

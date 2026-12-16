# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action | `settle_elevator`, `sell_spot`, `sell_direct`, donation, collateral |
| Engine | `elevator.ts#assertLotSaleable`, `#buildSettlementTicket`, `market-sale-paths.ts#settledLotPriceCents`; caller price/basis/premium args ignored by `settle_elevator`. |
| Buyer refusal | grade/moisture/contamination gates, buyer standing/blacklist |
| Caller labels | `IGNORED_SALE_PRICE_ARGS` echoed |
| Ledger/NAV | ticket posted once |
| Exact source symbol | `elevator.ts#elevatorSettlementTicketId` |
| Evidence class | source-verified |

**Verdict: PASS.** A received lot cannot be repriced by the caller; every outlet shares the quality gate.

# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action | `sell_machine`, auction, structures/sales |
| Engine | `machinery.ts#machineSaleQuoteCents`; `resaleValueAtCondition`; `auctionRealisedGrossCents`; `lender.ts#lienSaleGuard`. |
| Buyer refusal | reserve can fail; leased units barred |
| Caller labels | caller price ignored |
| Ledger/NAV | net after commission/transport |
| Exact source symbol | `machinery.ts#machineSaleQuoteCents` |
| Evidence class | source-verified |

**Verdict: PASS.**

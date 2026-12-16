# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`; crop outlets for the affected output |
| Handler | `machinery-auction.ts`, `tools/registry/machinery.ts#sell_machine` |
| Engine mutation | `machinery.ts#machineSaleQuoteCents` -> `#realisticResaleValueCents` (condition once, hours/age depreciation, `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25); `#auctionRealisedGrossCents` (condition x hours x age x seeded market noise); `#auctionMeetsReserve` |
| Persisted state | machine removed, cash/equipment/income ledger entries |
| Observation | auction result and failed-reserve fee notice |
| Recovery | repair before sale raises the quote but not above the engine basis |
| Buyer/disposal gate | reserve can fail (`not_sold`); leased machines barred from auction (`repossessExpiredLeases`, `machineSaleQuoteCents` returns 0 for leased) |
| Ledger/NAV | `auctionSettlement` nets 3% commission + 15,000 cents transport; NAV drops by the removed resale |
| Exact source symbol | `machinery.ts#machineSaleQuoteCents`; `machinery.ts#auctionRealisedGrossCents`; `machinery.ts#auctionSettlement` |
| Evidence class | source-verified |

**Verdict: PASS.** Sale and collateral consume the same persisted condition/hours
truth; a caller price is ignored. Damaged or contaminated equipment cannot
realise premium value because the quote is derived from the stored basis.

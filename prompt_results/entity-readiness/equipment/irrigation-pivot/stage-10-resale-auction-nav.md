# Stage 10 — Resale, auction and NAV — Irrigation pivot

**Stage verdict: Fully functional (source-verified).** Auction-fee wording drift remains (Low).

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `resaleValueAtCondition`/`realisticResaleValueCents` | `machinery.ts:400,477` | source-verified |
| 3% + 15,000¢; 4%/yr, 0.4 floor, ±10% noise | `machinery.ts:1560,1711` | source-verified |
| Lien gate; no buyer price for installed asset; 7,500¢ once | `machinery.ts:1438`; `machinery-auction.ts:221-270` | source-verified |

## Complete trace
- **Public tool/action:** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.
- **Registration/availability:** one sale set; leased units barred (none exist for this ID).
- **Handler:** `lienSaleGuard`; no buyer price argument.
- **Engine mutation:** asset removed; cash/receivable once.
- **Scheduler/Night:** one settlement per listing.
- **Persisted state/invariants:** one fee per failed sale.
- **Observation/alert:** `assetSales` slice with quotes.
- **Ledger/NAV:** balanced equipment↔cash/receivable.
- **Evidence class:** source-verified (finding `auction-fee`, Low).

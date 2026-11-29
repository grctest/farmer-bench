# Stage 10 — Resale, auction and NAV — Skid loader

**Stage verdict: Fully functional (source-verified).** Auction-fee wording drift remains (Low).

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `resaleValueAtCondition`/`realisticResaleValueCents` | `machinery.ts:400,477` | source-verified |
| 3% + 15,000¢; 4%/yr, 0.4 floor, ±10% noise | `machinery.ts:1560,1711` | source-verified |
| Lien gate; 7,500¢ fee once in settlement | `machinery.ts:1438`; `machinery-auction.ts:221-270` | source-verified |

## Complete trace
- **Public tool/action:** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.
- **Registration/availability:** one sale set; leased units barred.
- **Handler:** `lienSaleGuard`; no buyer price.
- **Engine mutation:** machine removed; cash/receivable once; relist posts 0.
- **Scheduler/Night:** one settlement per listing.
- **Persisted state/invariants:** one fee per failed sale.
- **Observation/alert:** `assetSales` slice with quotes.
- **Ledger/NAV:** balanced equipment↔cash/receivable.
- **Evidence class:** source-verified (finding `auction-fee`, Low).

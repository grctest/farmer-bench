# Stage 10 — Resale, auction and NAV — Grain truck + trailer

**Stage verdict: Fully functional (source-verified).** Auction-fee wording drift remains (Low).

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Starting 2,200,000¢ read from catalog | `catalog/data/equipment.json`; `scenario.ts:413` | source-verified |
| `resaleValueAtCondition`/`realisticResaleValueCents` | `machinery.ts:400`, `:477` | source-verified |
| 3% + 15,000¢; 4%/yr, 0.4 floor, ±10% noise | `machinery.ts#auctionRealisedGrossCents:1560`, `#auctionSettlement:1711` | source-verified |
| Lien gate; 7,500¢ fee posted in `settle_machine_auction` reserve_not_met, not relist | `machinery.ts:1438`; `machinery-auction.ts:221-270` | source-verified |

## Complete trace
- **Public tool/action:** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.
- **Registration/availability:** one sale set; leased units barred.
- **Handler:** `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE`; no buyer price argument.
- **Engine mutation:** machine removed; cash/receivable once; `relistFeeCents:0` on relist.
- **Scheduler/Night:** one settlement per listing.
- **Persisted state/invariants:** `relistCostCents` accumulates once per failed sale.
- **Observation/alert:** `assetSales` slice with quote + enabling tool.
- **Ledger/NAV:** balanced equipment↔cash/receivable.
- **Evidence class:** source-verified (finding `auction-fee`, Low).

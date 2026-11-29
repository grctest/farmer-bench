# Stage 10 — Resale, auction and NAV — Combine (class 9)

**Stage verdict: Fully functional (source-verified).** Used mint basis and auction fees are caller-proof.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `resaleValueAtCondition`/`realisticResaleValueCents` | `machinery.ts:400`, `:477` | source-verified |
| 3% commission + 15,000¢ transport; 4%/yr, 0.4 floor, ±10% noise | `machinery.ts#auctionRealisedGrossCents:1560`, `#auctionSettlement:1711` | source-verified |
| Lien gate; 7,500¢ fee once per failed sale | `machinery.ts:1438-1463`; `machinery-auction.ts:221-270` | source-verified |
| No buyer-supplied price; cash/receivable/NAV once | `sell_machine` handler | source-verified |

## Complete trace
- **Public tool/action:** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.
- **Registration/availability:** one sale set; leased units barred from sale.
- **Handler:** `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` + `release_lien`.
- **Engine mutation:** machine removed, cash/receivable posted once.
- **Scheduler/Night:** no double post across year boundary.
- **Persisted state/invariants:** one settlement per listing.
- **Observation/alert:** `assetSales` slice publishes quote + enabling tool.
- **Ledger/NAV:** balanced equipment↔cash/receivable in `scoreFarmRun`.
- **Evidence class:** source-verified (auction-fee wording drift Low).

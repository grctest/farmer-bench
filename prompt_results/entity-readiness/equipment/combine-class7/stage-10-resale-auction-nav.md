# Stage 10 — Resale, auction and NAV — Combine (used class 7)

**Stage verdict: Fully functional (source-verified).** All sale outlets enforce condition pricing, lien release and one-time settlement.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Starting 5,500,000¢ read from catalog, NAV-consumed | `catalog/data/equipment.json`; `scenario.ts:413` | source-verified |
| `resaleValueAtCondition` / `realisticResaleValueCents` | `machinery.ts:400`, `:477` | source-verified |
| Auction 3% commission + 15,000¢; 4%/yr, 0.4 floor, ±10% noise | `machinery.ts#auctionRealisedGrossCents:1560`, `#auctionSettlement:1711` | source-verified |
| `sell_machine` lien gate; 7,500¢ fee once | `machinery.ts:1438-1463`; `machinery-auction.ts:221-270` | source-verified |

## Complete trace
- **Public tool/action:** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.
- **Registration/availability:** one sale/auction entry set; leased units barred from sale.
- **Handler:** `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` + `release_lien`; no buyer price argument admitted.
- **Engine mutation:** machine removed, cash/receivable posted once, `machineAuctions` status updated.
- **Scheduler/Night:** settlement rides ledger/clock; no double post across year boundary.
- **Persisted state/invariants:** one settlement per listing; NAV recomputes from persisted basis.
- **Observation/alert:** `assetSales` slice in `observe-views.ts:886-896` publishes quote and enabling tool.
- **Ledger/NAV:** balanced equipment↔cash/receivable; `scoreFarmRun` includes receivable.
- **Evidence class:** source-verified (see F-EQ-01/F-EQ-03; auction-fee wording drift Low).

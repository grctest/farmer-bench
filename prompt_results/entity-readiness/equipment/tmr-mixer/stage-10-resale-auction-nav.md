# Stage 10 — Resale, auction and NAV — TMR mixer wagon

**Stage verdict: Fully functional (source-verified).** Auction-fee wording drift remains (Low).

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `resaleValueAtCondition` prices from real condition/hours | `machinery.ts:400,477` | source-verified |
| 3% + 15,000¢; 4%/yr, 0.4 floor, ±10% noise; 7,500¢ fee once | `machinery.ts:1560,1711`; `machinery-auction.ts:221-270` | source-verified |
| `scoreFarmRun` includes asset/receivable; lease return removes asset | `scoring.ts`; `lease_machine` expiry | source-verified |

## Complete trace
- **Public tool/action:** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.
- **Registration/availability:** one sale set; leased units barred from sale.
- **Handler:** `lienSaleGuard`; no buyer price.
- **Engine mutation:** asset removed; cash/receivable once; lease expiry repossesses.
- **Scheduler/Night:** one settlement per listing across year boundary.
- **Persisted state/invariants:** one fee per failed sale.
- **Observation/alert:** `assetSales` slice with quotes.
- **Ledger/NAV:** balanced equipment↔cash/receivable.
- **Evidence class:** source-verified (finding `auction-fee`, Low).

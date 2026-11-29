# Stage 10 — Resale, auction and NAV — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` | `machinery.ts:1412`; `machinery-auction.ts:24` |
| source-verified: `resaleValueAtCondition` / `realisticResaleValueCents` | `machinery.ts:400,477` |
| source-verified: `auctionRealisedGrossCents` / `auctionSettlement` | `machinery.ts:1560,1711` |
| source-verified: 3% commission + 15,000¢ transport, ~4%/yr depreciation to 0.4 floor, ±10% noise, 7,500¢ relist | `machinery.ts:1427,1429,1435,1560,1593` |
| source-verified: lien-release gate; no buyer price | `diversification`/lender `lienSaleGuard`; auction engine-derived fees |

## Full implementation trace

**Public tool/action.** `sell_machine` and auction tools (`machinery.ts:1412`; `machinery-auction.ts:24`).

**Registration/availability.** Auction/settlement tools registered once; liened collateral blocked; leased machines barred from auction.

**Handler → engine mutation.** Gross realised from state condition/age/noise; commission + transport applied once; failed-sale fee posted at `reserve_not_met`; relist charge 7,500¢.

**Scheduler/Night.** Auction settlement at tool call; NAV recomputed from stable basis.

**Persisted state/invariants.** Sale/receivable/NAV/lien stamps persist.

**Observation/alert.** Status and auction result codes disclose reserve/settlement.

**Ledger/NAV/settlement.** One cash/receivable posting and NAV write; no caller-supplied price.

## Conclusion

Resale and auction are engine-derived and caller-proof. Evidence class: **source-verified**; no dispatcher probe.

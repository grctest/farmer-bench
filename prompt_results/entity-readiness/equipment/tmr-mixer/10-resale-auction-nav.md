# Stage 10 — Resale, auction and NAV

**Stage verdict: Partially functional**

Resale, auction, commission/transport, reserve, relist-cost-once and NAV/settlement are source-wired and gated. The partial verdict is driven solely by the used-unit mint basis (TMR-USED-NAV): a used wagon is booked ~59% below what was paid.

## Complete trace

| Element | Current reality | Evidence class / source symbol |
|---|---|---|
| Condition/hours resale | `resaleValueAtCondition` = full basis × condition/100; `realisticResaleValueCents` adds hours/age depreciation and the 0.25 haircut; `withRecomputedResale` keeps one stable basis. | source-verified — `engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#withRecomputedResale`; `engine/transaction-friction.ts#appraisalResaleCents`. |
| Auction gross | `auctionRealisedGrossCents` = book × condition × hours(1/(1+h/4000)) × age(1−0.04/yr, floor 0.4) × (1±0.10 noise) on the `machinery.auction` RNG stream. | source-verified — `machinery.ts#auctionRealisedGrossCents`, `AUCTION_*` constants lines 1820–1837. |
| Fees | `auctionSettlement` nets 3% commission and 15,000¢ transport; failed reserve posts a flat 7,500¢ once at `settle_machine_auction` and relisting never recharges it. | source-verified — `machinery.ts#auctionSettlement`, `AUCTION_COMMISSION_RATE`, `AUCTION_TRANSPORT_CENTS`, `AUCTION_RELIST_COST_CENTS`; `tools/registry/machinery-auction.ts` lines 235–285, 390–504. |
| Primary sale | `sell_machine` uses `machineSaleQuoteCents`, nets commission/transport, posts cash/equipment/gain-loss once, closes open auction listings, and removes the asset (a second call → `UNKNOWN_MACHINE`). Caller price labels echoed in `ignoredArgs`. | source-verified — `tools/registry/machinery.ts#sell_machine` lines 1460–1604. |
| NAV / scoring | `scoreFarmRun` sums `machine.resaleValueCents` (machinery bucket) and includes `receivables` at par; leased units have `resaleValueCents = 0`. | source-verified — `engine/scoring.ts#scoreFarmRun` lines 780–849; `machinery.ts` lease handler line 1868. |
| Lease return | Night `repossessExpiredLeases` removes leased machines at expiry with a `LEASE_EXPIRED` notice and no sale/auction proceeds. | source-verified — `engine/machinery-system.ts#repossessExpiredLeases`. |
| No double sale | Ledger once-keys and asset removal enforce single posting across ticks/year boundaries; `postLedgerEntry` rejects postings at or before a closed watermark. | source-verified — `engine/ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey`; auction `settle` status guards. |
| Observation | `get_machinery_status` publishes resale/full-basis values, condition, hours, lease expiry. | source-verified — `tools/registry/machinery.ts` lines 814, 1593. |

## Evidence matrix

| Claim | Class | Result |
|---|---|---|
| Resale prices from real condition and hours | source-verified | Pass |
| Auction 3% + 15,000¢ transport, 4%/yr 0.4 floor, ±10% noise, 7,500¢ relist once | source-verified | Pass |
| `scoreFarmRun` includes asset and sale receivable in NAV | source-verified | Pass |
| Lease return removes asset/liability | source-verified | Pass |
| Sale cannot be posted twice | source-verified | Pass |
| Used purchase NAV ≈ paid price | source-verified arithmetic | **Fail** — TMR-USED-NAV (Medium) |

## Stage findings

- **TMR-USED-NAV (Medium, Open).** Re-stated here for the NAV stage: used wagon paid at 1,800,000¢ is minted at ~761,250¢ NAV because the full-condition basis is the 3,500,000¢ *new* price and depreciation+haircut compound. Fix and regressions in `findings-and-fixes.md`.

Back to [README index](README.md).

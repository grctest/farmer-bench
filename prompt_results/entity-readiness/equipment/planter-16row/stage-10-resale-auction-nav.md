# Stage 10: Resale, auction and NAV

Verdict: **Functional**.

Trace: `resaleValueAtCondition` (`src/farmbench/engine/machinery.ts:541`) →
`realisticResaleValueCents` (`machinery.ts:618`) → `scoreFarmRun` machinery NAV
(`src/farmbench/engine/scoring.ts:814-817`) → `list_machine_auction`/
`settle_machine_auction`/`relist_machine_auction`
(`src/farmbench/tools/registry/machinery-auction.ts`) → `auctionRealisedGrossCents`
(`machinery.ts:2032`) → `auctionSettlement` (`machinery.ts:2183`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Resale prices from real condition and hours | `resaleValueAtCondition` `machinery.ts:541-553`; `realisticResaleValueCents` `618-633` | Condition applied once, then hours/age appraisal and the 0.25 haircut | source-verified |
| Auction 3% commission + 15,000¢ transport | `AUCTION_COMMISSION_RATE` `machinery.ts:1899`; `AUCTION_TRANSPORT_CENTS` `1901`; `auctionSettlement` `2183-2202` | Matches; net floored at 0 | source-verified |
| 4%/yr depreciation, 0.4 floor | `AUCTION_AGE_DEPRECIATION_PER_YEAR` `1913`; `AUCTION_MIN_AGE_FACTOR` `1915`; `auctionRealisedGrossCents` `2065-2069` | Matches | source-verified |
| ±10% market noise | `AUCTION_MARKET_NOISE_PCT` `1904`; `2077-2078` on the `machinery.auction` stream | Matches | source-verified |
| 7,500¢ relist on failed sale | `AUCTION_RELIST_COST_CENTS` `1907`; `machinery-auction.ts:364` | Charged only when relisting a not-sold case | source-verified |
| Implement counted in NAV | `scoring.ts:814-817` sums `machine.resaleValueCents` | Yes, including the planter | source-verified |
| Lease return removes it | `realisticResaleValueCents` returns 0 when leased (`machinery.ts:623`); `repossessExpiredLeases` removes the unit (`machinery-system.ts:1641-1679`) | No NAV for leased kit; removal at expiry | source-verified |
| Leased kit barred from auction | `machinery-auction.ts:49-53, 395-403` | Refused with a return-at-expiry reason | source-verified |
| No double sale post | Auction settle path once-keyed by order/settlement state; `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry` (`src/farmbench/engine/ledger.ts`) shared guard | No second posting for the same settlement | source-verified |

## Notes

- Auction gross is below book by construction (condition × hours × age × noise),
  so a worn planter cannot mint NAV at sale; that is intentional per
  `withRecomputedResale` documentation.

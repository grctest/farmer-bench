# 10. Resale, auction and NAV value

## Scope

Direct sale, auction listing/settlement/relist, commission and transport, age/hours/noise valuation, failed-reserve fee and lien gate.

## Trace

| Gate | Public tool/action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Sale quote | `sell_machine` | order 45, `M/A/E` | `machineSaleQuoteCents` → `realisticResaleValueCents` | condition once, hours/age depreciation + 25% haircut; leased refused | — | machine removed; bindings detached | `proceedsCents`, `grossCents` | `auctionSettlement`: 3% commission + 15,000¢ transport; cash debit, equipment credit, disposal gain/loss | `engine/machinery.ts#realisticResaleValueCents`, `#auctionSettlement` | source-verified |
| Auction listing | `list_machine_auction` | order 45.5, `M/A/E` | handler | checks leased, bound, herd, lien (`SALE_REQUIRES_LIEN_RELEASE`, `release_lien`) | — | `machineAuctions` listing | `enablingTool: settle_machine_auction` | — | `tools/registry/machinery-auction.ts` | source-verified |
| Auction hammer | `settle_machine_auction` | order 45.6, `M/A/E` | `auctionRealisedGrossCents` + `auctionMeetsReserve` | book × condition, `appraisalResaleCents` (wear/age/25% haircut), seeded ±10% noise; reserve compared to gross | seeded `machinery.auction` stream | `machineAuctions` listing status | `AUCTION_RESERVE_FAILED` notice with relist enabling | on sale: settlement posts cash, removes asset | `engine/machinery.ts#auctionRealisedGrossCents` | source-verified |
| Failed reserve | `settle_machine_auction` | `M/A/E` | handler | posts flat 7,500¢ failed-sale fee once (`auction-failed-fee:<listingId>`); status `not_sold` | — | ledger once-key persisted | relist enabling | repairs/cash | `AUCTION_RELIST_COST_CENTS` | source-verified |
| Relist | `relist_machine_auction` | order 45.7, `M/A/E` | handler | reopens listing (`status: relisted`), no second fee; optional new reserve | — | listing state | `relistFeeCents: 0` | — | `machinery-auction.ts` | source-verified |
| Lien gate | sell / list / settle / relist | — | `lienSaleGuard` | refuses pledged machine with `SALE_REQUIRES_LIEN_RELEASE` and `release_lien` | — | non-destructive | actionable enabling tool | — | `engine/lender.ts#lienSaleGuard` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| 3% commission + 15,000¢ transport | source-verified | `AUCTION_COMMISSION_RATE`, `AUCTION_TRANSPORT_CENTS`, `auctionSettlement` |
| ±10% market noise; condition/hours/haircut via appraisal | source-verified | `auctionRealisedGrossCents`, `AUCTION_MARKET_NOISE_PCT` |
| Failed-reserve fee 7,500¢ posted once; relist free | source-verified | settle/relist handlers, once-key |
| Lien-release gate enforced on every sale outlet | source-verified | `lienSaleGuard` in sell/list/settle/relist |
| 4%/yr → floor 0.4 curve is legacy, not live | source-verified | `AUCTION_AGE_DEPRECIATION_PER_YEAR` / `AUCTION_MIN_AGE_FACTOR` comments (F-04) |
| Cash/NAV post once; no buyer price | source-verified | single applyEffects posting, `IGNORED_SELL_MACHINE_PRICE_KEYS` |

## Stage verdict

**Partially functional** — sale, auction, noise, fees and lien gate are real; the documented 4%/yr floor-0.4 age curve is retained only as compatibility constants, and the live hammer uses the shared appraisal helper (F-04).

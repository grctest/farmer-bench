# 11. Resale, auction and NAV

## Scope anchor

`resaleValueAtCondition` prices from persisted condition (and
`realisticResaleValueCents` from hours/age/haircut);
`auctionRealisedGrossCents` uses 3 % commission + 15000¢ transport, 4 %/yr
depreciation with 0.4 floor, ±10 % noise and 7500¢ relist; private sale, auction
and relist consume the same condition truth; `postLedgerEntry` posts cash and
inventory once; `scoreFarmRun` counts either the asset or the proceeds, never
both.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Condition pricing | `engine/machinery.ts#resaleValueAtCondition` (493), `#realisticResaleValueCents` (569), `#machineSaleQuoteCents` (1992) | `resaleValueAtCondition = round(fullConditionBasis × condition/100)`; `realisticResaleValueCents` applies `appraisalResaleCents` (wear cap 0.6 at 5000 h, aging 0.05/yr cap 0.4, haircut 0.25); leased → 0. | source-verified |
| Commission / transport | `machinery.ts#AUCTION_COMMISSION_RATE` = 0.03, `#AUCTION_TRANSPORT_CENTS` = 15,000, `#auctionSettlement` (2216) | 3 % gross commission + flat 15,000¢ transport; `netCents = max(0, gross − commission − transport)`. | source-verified |
| Auction hammer | `machinery.ts#auctionRealisedGrossCents` (2058) | Calls `appraisalResaleCents` (not the legacy age curve), then ±10 % `AUCTION_MARKET_NOISE_PCT` on the `machinery.auction` stream. **Finding F-04**: the advertised "4 %/yr with 0.4 floor" (`AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR`) is a dead legacy constant; and a row hoe has no `acquisitionYearIndex/Day`, so `ageYears = 0` and calendar aging is omitted. | source-verified |
| Reserve + relist | `machinery.ts#auctionMeetsReserve`; `tools/registry/machinery-auction.ts#settle_machine_auction` (252); `AUCTION_RELIST_COST_CENTS` = 7,500 | Reserve compared on gross; failed reserve → `not_sold`, posts the 7,500¢ fee once (once-key), `relist_machine_auction` free thereafter. | source-verified |
| Private sale | `tools/registry/machinery.ts#sell_machine` (1503) | Uses `machineSaleQuoteCents` → `auctionSettlement`; ignores caller price args (echoed); blocks leased, lien-pledged, in-use, herd-bound, dirty sprayer; posts cash, equipment book credit, gain/loss; removes asset. | source-verified |
| Auction path | `list_machine_auction` (102) → `settle_machine_auction` (252) | Same `machineryAuctionQuoteFor`/`appraisalResaleCents` valuation; settles cash, removes asset; caps live lots. | source-verified |
| NAV counting | `engine/scoring.ts` `collectRawSums` line 862 | Machinery NAV sums `machine.resaleValueCents` from live state; a sold machine is removed by `sellMachine` while proceeds land in cash → counted once. | source-verified |
| Single settlement | `postOnceKeyedLedgerEntry` / once-keys in sale & auction | Sale/auction ledger legs are once-keyed; a replayed call returns `ALREADY_SETTLED` / `AUCTION_CLOSED`. | source-verified |
| Auto re-list path | `relist_machine_auction` (562) | Validates `not_sold` listing, re-opens without re-charging the fee. | source-verified |

## End-to-end trace

`sell_machine` / `settle_machine_auction` → `machineSaleQuoteCents` /
`machineryAuctionQuoteFor` → `auctionSettlement` → `applyEffects` / `postLedgerEntry`
→ `sellMachine` removes the asset → `scoreFarmRun` → `collectRawSums` sums
remaining `resaleValueCents` and cash proceeds (once).

## Verdict

**Partially functional (source-verified)**: condition truth, fees, noise, relist
and NAV are wired; the advertised 4 %/yr auction age curve is dead (F-04).


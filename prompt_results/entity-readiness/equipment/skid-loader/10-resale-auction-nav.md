# Stage 10 — Resale, auction and NAV value

**Verdict for this stage: fully functional (source-verified), with the shared
attachment-detach gap recorded as F-01 and a doc drift on age depreciation
(F-04).**

## Requirement

Trace `sell_machine`, `list_machine_auction`, `settle_machine_auction`,
`relist_machine_auction` through `resaleValueAtCondition`,
`realisticResaleValueCents`, `auctionRealisedGrossCents`, `auctionSettlement`.
Auction nets 3% commission + 15000¢ transport, depreciates ~4%/yr to a floor of
0.4, applies ±10% noise, charges 7500¢ to relist, and honours the lien gate.
Cash/receivable/NAV post once; no buyer-supplied price.

## Evidence matrix

| Gate | Status | Evidence class | Source symbol | Note |
|---|---|---|---|---|
| Resale condition curve | pass | source-verified | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | stable full-condition basis, single condition factor |
| Realistic resale | pass | source-verified | `#realisticResaleValueCents`; `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` | hours wear `min(.6, h/5000)`, age `min(.4, years*.05)`, 25% haircut; leased = 0 |
| Auction gross | pass | source-verified | `#auctionRealisedGrossCents` | appraisal basis capped at NAV×(1+noise), ±10% noise on `machinery.auction` stream |
| Commission / transport | pass | source-verified | `#AUCTION_COMMISSION_RATE` (0.03), `#AUCTION_TRANSPORT_CENTS` (15000), `#auctionSettlement` | net = gross − 3% − 15000 (floored 0) |
| Noise ±10% | pass | source-verified | `#AUCTION_MARKET_NOISE_PCT` (0.1) | capped above NAV+10% via `machineryAuctionQuoteFor` |
| Failed-sale / relist fee | pass | source-verified | `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction`, `#relist_machine_auction`, `#AUCTION_RELIST_COST_CENTS` (7500) | 7,500 posted once on not_sold (once-key); relist is free and reuses/sets reserve |
| Lien gate | pass | source-verified | `sell_machine`, `list_machine_auction`, `settle_machine_auction` (`lienSaleGuard`) | `SALE_REQUIRES_LIEN_RELEASE` with `release_lien` |
| Leased unit cannot sell/auction | pass | source-verified | `sell_machine`, `list_machine_auction`, `relist_machine_auction` | `LEASED_MACHINE` |
| No caller price | pass | source-verified | `sell_machine` `IGNORED_SELL_MACHINE_PRICE_KEYS`; auction handlers ignore price labels | echoed in `ignoredArgs` |
| Cash/NAV post once | pass | source-verified | `sell_machine`/`settle_machine_auction` | machine removed, listing marked sold (`AUCTION_CLOSED` on second settle); `machineBookValueCents` caps equipment credit |
| Age drift | drift | source-verified | `#AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04), `#AUCTION_MIN_AGE_FACTOR` (0.4) | retained constants are historical; live `appraisalResaleCents` uses 5%/yr aging capped at 0.4 total |

## End-to-end trace

- `sell_machine` (order 45): rejects leased, lien-pledged, in-use, herd-bound,
  dirty sprayer; computes `machineSaleQuoteCents` → `auctionSettlement`; posts
  cash/gain/loss and calls `sellMachine` (which removes the machine and attempts
  to detach it from other machines). Closes any open auction listing.
- `list_machine_auction` (45.5): validates machine/lien/in-use/listing cap;
  stores a listing (`open`) with optional reserve.
- `settle_machine_auction` (45.6): recomputes the engine quote
  (`machineryAuctionQuoteFor`, which calls `auctionRealisedGrossCents` and
  applies the NAV×1.1 authority ceiling); if reserve fails → `not_sold`, posts
  a single 7,500 failed-sale fee with a once-key; if reserve clears → posts
  cash/gain/loss and removes the machine, marks listing `sold`.
- `relist_machine_auction` (45.7): only `not_sold` → `relisted`, no second fee,
  optional new reserve.
- **Observation**: `get_machinery_status` publishes `saleQuoteCents`,
  `resaleValueCents`, `fullConditionValueCents`, `estimatedAgeYears`.
- **NAV**: `scoreFarmRun` adds `machine.resaleValueCents` to the machinery
  bucket; the sale proceeds are cash, not a second NAV.

## Caveat

`settle_machine_auction` removes the sold machine by filtering
`state.machinery.machines` and does not run `detachSoldMachine`; combined with
`attachmentId` being stored as the equipment id, a loader whose attachment is
sold at auction keeps its construct capability until another configure. See
F-01.


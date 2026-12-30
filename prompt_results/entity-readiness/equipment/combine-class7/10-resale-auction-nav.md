# 10 — Resale, auction and NAV value

**Stage verdict: Partially functional (source-verified).** The sale, auction,
lien gate, commission/transport, noise and NAV posting are real and caller-proof;
the hammer is now capped by the persisted NAV mark, and the starting
`5,500,000¢` anchor is not the value any outlet will pay (`825,000¢`).

## Evidence matrix

| Gate | Finding | Evidence | Class |
|---|---|---|---|
| Direct sale | `sell_machine` quotes `machineSaleQuoteCents` → `realisticResaleValueCents`, nets `auctionSettlement` (3% + 15,000¢), posts cash/equipment/gain or loss once, removes asset, closes listing | `tools/registry/machinery.ts` `sell_machine`; `engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` | source-verified |
| Price suppression | caller price keys ignored and echoed in `ignoredArgs` (`IGNORED_SELL_MACHINE_PRICE_KEYS`) | `tools/registry/machinery.ts` | source-verified |
| Lease / lien / use | leased → `LEASED_MACHINE`; bound order/herd → `MACHINE_IN_USE`; pledged → `SALE_REQUIRES_LIEN_RELEASE` | `sell_machine`, `list/settle` handlers; `engine/lender.ts#lienSaleGuard` | source-verified |
| Auction quote | `machineryAuctionQuoteFor` = `auctionRealisedGrossCents` (condition × hours/age appraisal + ±10% noise from `machinery.auction` RNG) **capped at NAV×1.10**; `settlement = auctionSettlement(gross)` | `tools/registry/machinery-auction.ts#machineryAuctionQuoteFor`; `engine/machinery.ts#auctionRealisedGrossCents` | source-verified |
| Commission / transport | 3% commission and 15,000¢ transport | `engine/machinery.ts#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#auctionSettlement` | source-verified |
| Market noise | ±10% (`AUCTION_MARKET_NOISE_PCT`) | `engine/machinery.ts#AUCTION_MARKET_NOISE_PCT` | source-verified |
| Failed sale fee | 7,500¢ posted once at settlement on reserve failure (`AUCTION_RELIST_COST_CENTS`); relist is free | `tools/registry/machinery-auction.ts` `settle_machine_auction`, `relist_machine_auction` | source-verified |
| Age depreciation | hammer now uses `appraisalResaleCents` (hours 60% cap, 5%/yr age to 40% cap, 25% haircut); legacy `AUCTION_HOURS_SCALE`/`AUCTION_AGE_DEPRECIATION_PER_YEAR`/`AUCTION_MIN_AGE_FACTOR` are retained-compat constants (F49-02) | `engine/transaction-friction.ts#appraisalResaleCents`; `engine/machinery.ts` legacy constants | source-verified |
| Starting value | opening combine `resaleValueCents` = 825,000 (see 01); `catalogResaleAnchorCents` still 5,500,000 | `engine/scenario.ts`; `engine/scoring.ts#collectRawSums` | source-verified |
| NAV | machinery bucket = Σ `machine.resaleValueCents`; forced-liquidation haircut 0.75; `scoreFarmRun` uses `computeNav`/`forcedLiquidationBreakdown` | `engine/scoring.ts` | source-verified |
| Settlement once | auction posts one balanced entry, removes the machine; `MACHINE_AUCTION_SOLD` notice; listing status `sold` | `tools/registry/machinery-auction.ts` | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tools | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` |
| Registration | `machineryToolEntries` (order 45) + `auctionToolEntries` (45.5/45.6/45.7) |
| Schema | fallback keys include `machineId`, `reservePriceCents`, `listingId`; caller price keys filtered |
| Handler | `list` creates `MA-<machineId>-<tick>`; `settle` computes quote, reserve check, ledger post, removes machine; `relist` only for `not_sold` |
| Engine mutation | `machineAuctions` status/realised price; `machinery.machines` removal; finance/ledger; inventory not touched |
| Scheduler / Night | auction does not run at Night; completion of repairs / resale are tool-driven; `reclose` NPC readouts are separate |
| Persisted state | `state.machineAuctions`; removed machine; ledger postings; cash |
| Observation | `get_machinery_status` `saleQuoteCents`, `resaleValueCents`, `catalogResaleAnchorCents`; `MACHINE_AUCTION_SOLD` / `MACHINE_AUCTION_UNSOLD` notices; `auction` alert via observation |
| Ledger / NAV | `cash` debit, `equipment` credit, `other_income`/`equipment_disposal_loss`; NAV machinery bucket drops asset |
| Invariants | `assertStateInvariants` runs post-invoke; `machineAuctions` record shape; unique ids |

## Findings touched

- **CC7-01 (High)** — anchor 5,500,000 vs 825,000 opening NAV and hammer ceiling.
- **CC7-06 (Low)** — prompt expects 7,500 relist charge; implemented as failed-sale fee.
- **CC7-07 (Low)** — prompt's 4%/yr-to-0.4 depreciation is not the live curve.

## Runtime

Not probed.


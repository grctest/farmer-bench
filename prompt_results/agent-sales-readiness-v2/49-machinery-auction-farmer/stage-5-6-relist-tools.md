# Stages 5-6 - Relist cost and auction tools

## Stage 5 - Relist cost
`AUCTION_RELIST_COST_CENTS`: is the fee charged on a failed reserve, and is the
relist tool reachable?

| Gate | Evidence | Class |
|---|---|---|
| Constant | `AUCTION_RELIST_COST_CENTS = 7_500` (`machinery.ts:1697`) | source-verified |
| Failed reserve charges no fee | settle failure path reports `relistFeeCents: 0` (`machinery-auction.ts:251`) | source-verified |
| Relist tool exists | `relist_machine_auction` (`machinery-auction.ts:356`) | source-verified |
| Fee charged once | `feeAlreadyPaid = (listing.relistCostCents ?? 0) > 0` guard (`machinery-auction.ts:445-475`) | source-verified |
| Fee posted | debit `contractor_expense`, credit `cash` (`machinery-auction.ts:457-474`) | source-verified |
| Cash gate | `INSUFFICIENT_CASH` when fee > cash (`machinery-auction.ts:449-455`) | source-verified |
| Only `not_sold` relists | `AUCTION_STATE` otherwise (`machinery-auction.ts:378-388`) | source-verified |

**Result: fully functional.** The documented 7,500c fee is charged exactly once
per listing; a successful first auction never posts it.

## Stage 6 - Auction tools
Call `auctionToolEntries` entries through the dispatcher; confirm the
engine-derived quote is authoritative and a caller-supplied price is rejected.

| Gate | Evidence | Class |
|---|---|---|
| Entries | `auctionToolEntries` = list / settle / relist (`machinery-auction.ts:25-499`) | source-verified |
| Registered | spread into `machineryToolEntries` (`tools/registry/machinery.ts:1579`) | source-verified |
| Phase | each `phase: 'M/A/E'` (`machinery-auction.ts:32,126,359`) | source-verified |
| Caller price rejected | `equipmentDealerQuote` collects `IGNORED_PRICE_KEYS` into `ignoredArgs` (`quote.ts:16-27,61-63`); settle never reads a caller price for the hammer | source-verified |
| Reserve is caller-controlled by design | `reservePriceCents` validated as a non-negative safe integer (`machinery-auction.ts:80-96`) | source-verified |
| Availability predicate | not re-traced beyond domain registration | not re-probed |

**Result: functional.** Listing, settling and relisting are all exposed; the
hammer is engine-derived and price-like caller args are ignored and echoed.

## Trace summary
- Relist: `relist_machine_auction` → `applyEffects` post → listing `relisted`.
- Fee source: `equipmentDealerQuote(...).relistFeeCents` falls back to `AUCTION_RELIST_COST_CENTS` (`quote.ts:106`, `machinery-auction.ts:368-369`).
- Runtime: **not re-probed**.

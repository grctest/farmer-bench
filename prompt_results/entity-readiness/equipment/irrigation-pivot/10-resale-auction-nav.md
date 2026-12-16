# Stage 10: Resale, auction and NAV value

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

`sell_machine`, `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction` price through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents` and `auctionSettlement`; the auction applies `AUCTION_COMMISSION_RATE` 3%, `AUCTION_TRANSPORT_CENTS` 15,000, 4%/yr age depreciation floored at 0.4, +/-10% seeded noise and a 7,500 relist fee (`src/farmbench/engine/machinery.ts#auctionSettlement`; `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`).

## Entity-specific checks

- Auction and sale use the engine quote; a pledged pivot is refused until a lien release.
- A pivot is not a condition-58 used unit, so the used-NAV finding does not apply; the asset is priced from its own full-condition basis.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).

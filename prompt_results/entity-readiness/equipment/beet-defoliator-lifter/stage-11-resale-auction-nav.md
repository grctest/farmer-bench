# Stage 11 - Resale, auction and NAV

**Stage question:** Do `resaleValueAtCondition` and `auctionRealisedGrossCents` price from persisted condition and hours with the published fees; and does scoring count the asset or the proceeds once, never both?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Resale prices from the full-condition basis x condition | src/farmbench/engine/machinery.ts#resaleValueAtCondition (488), #withRecomputedResale (541) | source-verified | Confirmed |
| Auction applies 3% + 15,000 c transport, 4%/yr age depreciation with 0.4 floor, +/-10% noise, 7,500 c relist | src/farmbench/engine/machinery.ts#auctionRealisedGrossCents (1822), #AUCTION_COMMISSION_RATE (1689), #AUCTION_TRANSPORT_CENTS (1691) | source-verified | Confirmed |
| sell_machine and the auction tool are live | src/farmbench/tools/registry/machinery.ts sell_machine (1445); registry/machinery-auction.ts | source-verified | Confirmed |
| Cash and equipment legs post once and the asset is removed | src/farmbench/tools/registry/machinery.ts sell_machine; equipment-acquisition.ts#sellMachine (83) | source-verified | Confirmed |
| Scoring counts machinery NAV once | src/farmbench/engine/scoring.ts#scoreFarmRun | source-verified | Confirmed |

## Trace

sell_machine / auction -> machineSaleQuoteCents -> auctionSettlement -> ledger(cash, equipment, gain/loss) -> sellMachine -> scoreFarmRun. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- A leased unit is refused a sale and directed to end_lease; a lien refuses until release_lien; a bound unit is refused MACHINE_IN_USE.
- A worn, high-hour unit realises below a maintained one at every noise draw because condition and hours both multiply the book.

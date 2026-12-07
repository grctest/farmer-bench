# Stage 10 - Resale, auction and NAV

**Stage question:** Is the 700,000 c starting resale a condition-driven value; do resale and auction price persisted truth once; and does scoring count the disposal correctly?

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
| Resale prices condition x full-condition basis | src/farmbench/engine/machinery.ts#resaleValueAtCondition (488) | source-verified | Confirmed |
| Auction fees/noise/depreciation from source truth | src/farmbench/engine/machinery.ts#auctionRealisedGrossCents (1822) | source-verified | Confirmed |
| sell_machine/auction are live and remove the header | src/farmbench/tools/registry/machinery.ts sell_machine (1445); registry/machinery-auction.ts | source-verified | Confirmed |
| Cash and NAV post once | src/farmbench/engine/scoring.ts#scoreFarmRun; ledger.ts#postLedgerEntry | source-verified | Confirmed |

## Trace

sell/auction -> quote -> settlement -> ledger -> sellMachine -> scoreFarmRun. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- A worn or grounded header fetches less than a maintained one; the leased flag refuses a sale.

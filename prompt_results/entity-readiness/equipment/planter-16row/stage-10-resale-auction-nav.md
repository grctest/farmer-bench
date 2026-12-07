# Stage 10 - Resale, auction and NAV

**Stage question:** Does `resaleValueAtCondition` price the T2 planter from condition/hours; does the auction apply depreciation/noise and settlement; does NAV count it; does a lease return remove it; can it post twice?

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
| Condition resale | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (488-500) | source-verified | Confirmed |
| Realistic basis | `#realisticResaleValueCents` (565-580) | source-verified | Confirmed |
| Auction gross/noise | `#auctionRealisedGrossCents` (1822-1878) | source-verified | Confirmed |
| Settlement | `#auctionSettlement` (1973-1992) | source-verified | Confirmed |
| NAV | `src/farmbench/engine/scoring.ts` (574-577) | source-verified | Confirmed |
| Lease return | `src/farmbench/engine/machinery-system.ts#repossessExpiredLeases` | source-verified | Confirmed |

## Trace

`sell_machine`/`auction_machine` -> quote -> settlement -> ledger. NAV -> `scoreFarmRun`.

## Source-verified specifics and gaps

- Disposal truth and NAV are consistent (source-verified). No finding.

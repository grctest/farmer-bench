# Stage 10 - Resale, auction and NAV

**Stage question:** Does `resaleValueAtCondition` price the tank from real condition and hours; does `auctionRealisedGrossCents` apply commission/transport/depreciation/noise/relist; does `scoreFarmRun` count the asset in NAV; does a lease return remove it; can a sale post twice?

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
| Condition-based resale | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (lines 488-500) | source-verified | Confirmed |
| Realistic basis: condition, hours, age, haircut, leased=0 | `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (lines 565-580) | source-verified | Confirmed |
| Calendar age for idle tank | `src/farmbench/engine/machinery.ts#machineAgeYearsAt` (lines 1727-1758) | source-verified | Confirmed |
| Auction gross: condition x hours x age x noise | `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` (lines 1822-1878) | source-verified | Confirmed |
| 3% commission + 15,000 transport | `src/farmbench/engine/machinery.ts#auctionSettlement` (lines 1973-1992) | source-verified | Confirmed |
| Relist fee wired | `src/farmbench/tools/registry/machinery-auction.ts` line 369 | source-verified | Confirmed |
| NAV counts machinery resale | `src/farmbench/engine/scoring.ts` lines 574-577 | source-verified | Confirmed |
| Lease return removes the machine | `src/farmbench/engine/machinery-system.ts#repossessExpiredLeases` (lines 1569-1610) | source-verified | Confirmed |
| Leased kit owns no equity / no liability row | `realisticResaleValueCents` line 570 | source-verified | Partial (asset only) |

## Trace

`sell_machine` -> `machineSaleQuoteCents` -> `auctionSettlement` -> ledger -> `sellMachine`. `auction_machine` -> `auctionRealisedGrossCents` -> reserve gate -> `auctionSettlement` -> relist on failure. NAV -> `scoreFarmRun` sums `machine.resaleValueCents`.

## Source-verified specifics and gaps

- The prompt attributes commission/transport to `auctionRealisedGrossCents`; in current source that helper computes gross and `auctionSettlement` applies commission/transport. Prompt drift (Low), not a defect.
- A lease return removes the asset; there is no lease liability to remove because leases are prepaid, so "removes the asset and liability" is asset-only (Low).
- Sales are guarded against in-use machines and double-post through ledger postings (source-verified).

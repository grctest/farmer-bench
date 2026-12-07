# Stage 10 - Resale, auction and NAV

**Stage question:** Does `resaleValueAtCondition` price the planter from real condition/hours against the 1,000,000 c reference; does `auctionRealisedGrossCents` apply the published depreciation/noise; does `scoreFarmRun` count it in NAV; does a lease return remove it; can a sale post twice?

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
| Condition-based resale | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (488-500) | source-verified | Confirmed |
| Realistic basis (hours/age/haircut) | `#realisticResaleValueCents` (565-580) | source-verified | Confirmed |
| Auction gross and noise | `#auctionRealisedGrossCents` (1822-1878) | source-verified | Confirmed |
| Commission + transport | `#auctionSettlement` (1973-1992) | source-verified | Confirmed |
| NAV bucket | `src/farmbench/engine/scoring.ts` lines 574-577 | source-verified | Confirmed |
| Lease return removes machine | `src/farmbench/engine/machinery-system.ts#repossessExpiredLeases` (1569-1610) | source-verified | Confirmed |

## Trace

`sell_machine` / `auction_machine` -> quote -> settlement -> ledger -> `sellMachine`. NAV -> `scoreFarmRun`.

## Source-verified specifics and gaps

- Disposal truth is live and consistent with NAV (source-verified). No finding at this stage beyond the shared wording drift on which helper applies commission.

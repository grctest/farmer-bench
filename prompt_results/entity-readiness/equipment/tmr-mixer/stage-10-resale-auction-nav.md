# Stage 10 - Resale, auction and NAV

## Stage question

Does `resaleValueAtCondition` price the wagon from real condition and hours; does `auctionRealisedGrossCents` apply 3% plus 15,000 c transport, 4%/yr depreciation with a 0.4 floor, ±10% noise and a 7,500 c relist; does `scoreFarmRun` include the asset and receivable; does a lease return remove the asset and liability; and can a sale post twice?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Resale at condition/hours | `src/farmbench/engine/machinery.ts:488-500`, `:565-580` | source-verified | Confirmed |
| Auction constants | `machinery.ts:1689-1705` | source-verified | Confirmed |
| Hammer with noise | `machinery.ts:1822-1878` | source-verified | Confirmed |
| Settlement net of commission/transport | `machinery.ts:1973-2000` | source-verified | Confirmed |
| Lease return removes the asset | `machinery-system.ts` lease-return Night pass; `parlorLeaseExpired` pattern | source-verified | Confirmed |
| Scoring includes machinery | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Confirmed |
| Lien gate | `src/farmbench/tools/registry/machinery-auction.ts:177-190` | source-verified | Confirmed |

## Full trace

1. **Public tools** - `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.
2. **Schema** - `machineId`, reserve.
3. **Handler** - auction tools with lien guard.
4. **Engine mutation** - machine removed; receivable posted.
5. **Scheduler/Night** - settlement.
6. **Observation** - sale quote and book value.
7. **Ledger/NAV** - cash/receivable/gain once.
8. **Invariants** - sold asset cannot be worked.

## Source-verified specifics and gaps

- A leased wagon has zero resale equity (`realisticResaleValueCents` returns 0 for leased), so a lease cannot be sold for cash.
- No double-post path was found.

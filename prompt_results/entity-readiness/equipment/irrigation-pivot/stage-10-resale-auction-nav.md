# Stage 10 - Resale, auction and NAV

## Stage question

Trace `sell_machine`, `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction` through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents` and `auctionSettlement`: does auction net 3% plus 15,000 c transport, depreciate ~4%/yr to a 0.4 floor with ±10% noise, charge 7,500 c to relist and honour the lien-release gate; and do cash, receivable and NAV post once?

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
| Resale at condition | `src/farmbench/engine/machinery.ts:488-500` (`resaleValueAtCondition`) | source-verified | Confirmed |
| Hours/age haircut basis | `machinery.ts:565-580` (`realisticResaleValueCents`) | source-verified | Confirmed |
| 3% commission, 15,000 transport | `machinery.ts:1690-1693`, `:1973-2000` (`auctionSettlement`) | source-verified | Confirmed |
| 4%/yr depreciation, 0.4 floor, ±10% | `machinery.ts:1703-1705`, `:1822-1878` | source-verified | Confirmed |
| 7,500 relist | `machinery.ts:1697` (`AUCTION_RELIST_COST_CENTS`) | source-verified | Confirmed |
| Lien-release gate | `src/farmbench/tools/registry/machinery-auction.ts:177-190`, `:412-425` (`SALE_REQUIRES_LIEN_RELEASE`) | source-verified | Confirmed |
| Sale/auction tools exposed | `machinery-auction.ts:29`, `:123`, `:356`; `machinery.ts:1445` (`sell_machine`) | source-verified | Confirmed |
| Removed from inventory on sale | `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | source-verified | Confirmed |

## Full trace

1. **Public tools** - `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.
2. **Schema** - `machineId`, optional reserve.
3. **Handler** - auction tools with lien guard.
4. **Engine mutation** - machine removed; receivable/cash posted.
5. **Scheduler/Night** - auction settlement on the scheduled day.
6. **Observation** - status returns sale quote, book value, age.
7. **Ledger/NAV** - cash, receivable and gain/loss once.
8. **Invariants** - sold machine cannot be worked.

## Source-verified specifics and gaps

- A buyer cannot supply a price for an installed asset; the hammer is engine-derived with seeded noise and a reserve check.
- The lien gate blocks settlement until `release_lien`.
- No double-post path was found across a tick or year boundary.

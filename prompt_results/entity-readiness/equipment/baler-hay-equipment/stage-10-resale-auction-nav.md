# Stage 10 — Resale, auction and NAV

**Question:** Do resale and auction price from real condition/hours, apply the published fees, and does scoring count the implement or proceeds once?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass — sale quote is hours-aware (enhancement correction) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Resale from condition | `resaleValueAtCondition` `src/farmbench/engine/machinery.ts:488` | source-verified | Pass |
| Resale uses engine hours | `machineSaleQuoteCents` `machinery.ts:1773-1778` → `realisticResaleValueCents` `:565-580` | source-verified | **Pass (enhancement correction):** hours/age applied; the former Fail was based on `resaleValueAtCondition` alone |
| Realistic resale includes hours haircut | `realisticResaleValueCents` `:565` | source-verified | Pass |
| Auction 3% commission + 15,000¢ transport | `AUCTION_COMMISSION_RATE` `:1689`, `AUCTION_TRANSPORT_CENTS` `:1691` | source-verified | Pass |
| 4%/yr depreciation, 0.4 floor, ±10% noise | `:1703`, `:1705`, `:1694`; `auctionRealisedGrossCents` `:1822` | source-verified | Pass |
| 7,500¢ relist | `AUCTION_RELIST_COST_CENTS` `:1697` | source-verified | Pass |
| Scoring counts machine resale once | `src/farmbench/engine/scoring.ts:574` | source-verified | Pass |
| Lease return removes no NAV (leased resale is 0) | lease stamp `registry/machinery.ts:1775` | source-verified | Pass |

## Trace

`sell_machine`/auction tool → `resaleValueAtCondition`/`auctionRealisedGrossCents` → `auctionSettlement` (gross − commission − transport) → `postLedgerEntry` → machine removed → `scoreFarmRun` sums remaining machines + inventory + receivables.

## Specifics and gaps

- **Enhancement correction:** BALER-05 is invalidated. `sell_machine` quotes `machineSaleQuoteCents` (`machinery.ts:1773-1778`), which is `realisticResaleValueCents` (`:565-580`) - condition, engine hours, age and the used-machine haircut. `resaleValueAtCondition` is only the condition component and a display field. Private sale and auction share the hours-aware basis.
- No double-post across tick/year boundaries observed in the helpers; not runtime-probed.

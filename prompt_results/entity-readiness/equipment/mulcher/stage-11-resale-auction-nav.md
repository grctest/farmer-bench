# Stage 11 — Resale, auction and NAV

**Question:** Do resale and auction consume persisted condition/hours, apply fees, and does scoring count the asset or proceeds once?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass — sale/auction price from the hours-aware realistic basis; one display field is hours-blind | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Resale from condition (display field) | `resaleValueAtCondition` `machinery.ts:488` | source-verified | **Condition only (display)** |
| Private sale quote is hours-aware | `machineSaleQuoteCents` `machinery.ts:1773` -> `realisticResaleValueCents` `:565`; `sell_machine` `registry/machinery.ts:1495` | source-verified | Pass |
| Realistic resale includes hours | `realisticResaleValueCents` `:565` | source-verified | Pass |
| Auction fees/noise/floor/relist | `auctionRealisedGrossCents` `:1822`; constants `:1689-1705` | source-verified | Pass |
| Scoring counts machines once | `scoring.ts:574` | source-verified | Pass |
| Lease return has zero NAV | leased `resaleValueCents: 0` | source-verified | Pass |

## Trace

Sale/auction tool → quote helpers → settlement → ledger → machine removed → `scoreFarmRun`.

## Specifics and gaps

- MULCHER-05 corrected (Medium -> Low): private resale does not ignore hours. `sell_machine` settles on `machineSaleQuoteCents` (`registry/machinery.ts:1495`) -> `realisticResaleValueCents` (`machinery.ts:1773-1778`, `:565`), which applies hours and age; only the informational `conditionAtResaleCents`/`conditionAppliedCents` fields use the hours-blind `resaleValueAtCondition` (`registry/machinery.ts:807`, `:1567`).

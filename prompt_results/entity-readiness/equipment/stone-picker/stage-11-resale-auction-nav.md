# Stage 11 — Resale, auction and NAV

**Question:** Do resale and auction price from persisted condition/hours with the published fees, and does scoring count the asset or proceeds once?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Resale from condition | `resaleValueAtCondition` `machinery.ts:488` | source-verified | Condition step only |
| Private sale includes hours/age/haircut | `machineSaleQuoteCents` `machinery.ts:1773-1778`; `realisticResaleValueCents` `:565-580`; caller `tools/registry/machinery.ts:1495` | source-verified | Pass |
| Auction fees/noise/floor/relist | `auctionRealisedGrossCents` `:1822`; constants `:1689-1705` | source-verified | Pass |
| Scoring counts machines once | `scoring.ts:574` | source-verified | Pass |
| Lease has zero NAV | leased `resaleValueCents: 0` | source-verified | Pass |

## Trace

Sale/auction → quote/settlement → ledger → machine removed → `scoreFarmRun`.

## Specifics and gaps

- STONE-06 is **invalidated** in the enhancement pass: the sale handler prices through `machineSaleQuoteCents`, which includes engine hours. `resaleValueAtCondition` is only the condition step and the payload echo.

# Stage 6 — Settlement (fully functional)

Auction/cull cash, processor receivables and inventory lots post once; the Night settlement helper has a live caller and clears each due item on an absolute ordinal including cross-year dates.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `postLedgerEntry` (`engine/ledger.ts`), `scoreFarmRun` (`engine/scoring.ts`), `livestockNavValueCents` (`engine/zone-observability.ts`) |
| Reachable | Pass | source-verified | `createMarketSystem` (`engine/market-system.ts:198`) |
| Executed | Pass | source-verified | `settleDueProcessing` (`market-system.ts:862`) called at Night (:324) |
| Effective | Pass | source-verified | due = `kind==='processing'` and `(dueYearIndex ?? yearIndex)*365 + (dueDay ?? 0) <= now`; debit cash / credit receivables |
| Observable | Pass | source-verified | scheduled items on state |
| Settled | Pass | source-verified | each due item processed once via the filter; cash/ledger agreement by `accountBalanceCents` |
| Repeatable | Pass | source-verified | cross-year ordinal handles same-year and next-year pickups |

## Trace

`settleProcessingItems` posts one `Processor payment: <id>` ledger pair per due item and rederives `finance.cashCents` from the ledger. Auction and cull handlers post immediate cash; `process_livestock` inventory lots flow through `sell_product`. Invariants (`engine/state/invariants.ts#assertStateInvariants`) enforce unique ids and ledger/cash agreement.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Private helper has live Night caller | source-verified | `market-system.ts:324,862` |
| Cross-year due dates | source-verified | absolute ordinal in filter |

No finding at this stage. No runtime probe.

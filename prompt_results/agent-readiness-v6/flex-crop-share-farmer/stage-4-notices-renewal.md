# Stage 4 — Notices and renewal

Verdict: **fully functional**
Evidence: source-verified.

## Question
Does `give_lease_notice` with `leaseId` and `filedDay`, then `terminate_lease`, handle deadline math, caller filing dates, missed-notice recurrence, Night renewal, immediate termination and future installment cleanup?

## Trace

| Element | Value |
|---|---|
| Public tools | `give_lease_notice`, `terminate_lease` |
| Engine | `src/farmbench/engine/leases.ts#leaseRenews` (21), `src/farmbench/engine/lease-shared.ts#leaseNoticeRequiredDay` (18), `#missedNoticeRecurrenceDay` (23), `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (1583) |
| Notice | year-stamped notice key wins over the legacy key (F1 not reproduced); a missed notice rolls forward through the recurrence day
| Renewal | Night renewal on the notice day; notices consumed and cleared so a stale notice cannot end a later term
| Termination | `terminate_lease` clears notices and releases
| Persisted state | notice entries, agreements
| Ledger/NAV | termination settles any outstanding items
| Invariant | scheduled/finance invariants
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.

## Note
The legacy 3-segment notice key is still written twice (FL-4, Low).

# Gate 9 — Settled and durable

**Verdict: Pass with caveat (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Irrigation, repair, winterise, well test, pivot service |
| Handler | `postLedgerEntry` (`ledger.ts`) via `water-rights.ts:1930`, `water-operations.ts:307`, `infrastructure.ts:649` |
| Engine mutation | balanced debit/credit entries; `finance.cashCents` updated from ledger balance (`water-rights.ts:1944`, `water-operations.ts:316`) |
| Scheduler / Night caller | `settleAgronomyCharges` at Night (`agronomy.ts:2157`) |
| Persisted state | ledger postings; `burstCostPosted` prevents replay double-post |
| Observation | `data.settledFrom`, `chargePosted` |
| Recovery action | n/a |
| Buyer / disposal gate | n/a |
| Ledger / NAV | utilities/repairs/crop_protection debit, cash credit; NAV via `computeNav` |
| Exact source symbol | `postLedgerEntry`, `settleAgronomyCharges` |
| Evidence class | source-verified |

Exactly-once under replay for repairs is supported by `burstCostPosted`. Caveat: the Night burst entry posts even with insufficient cash, so `cashCents` can go negative (F11-3) rather than leaving an uncovered obligation.

# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | all mutating machinery tools; phase commit |
| Handler | dispatcher transactional commit (`runner/dispatcher.ts#invokeToolCore`) |
| Engine mutation | `ledger.ts#postLedgerEntry` appends monotonic `POST-` ids; `#hasLedgerOnceKey`/`#postOnceKeyedLedgerEntry` guard repairs, leaks and spills |
| Persisted state | ledger + cash reconciled (`accountBalanceCents`), machine writes |
| Observation | `finance.cashCents` re-derived after each post |
| Recovery | idempotency key `RCMP-<machine>-<tick>-<gain>` |
| Buyer/disposal gate | n/a |
| Ledger/NAV | `scoring.ts#computeNav` reads the same state; `assertStateInvariants` runs at Night |
| Exact source symbol | `ledger.ts#postLedgerEntry`; `machinery.ts#applyIdempotentRepair` |
| Evidence class | source-verified |

**Verdict: PASS.** Entries are balanced by construction and duplicate completion
hooks (scheduler + machinery Night) cannot double-post because the repair once
key is checked before both the cash write and the condition heal.

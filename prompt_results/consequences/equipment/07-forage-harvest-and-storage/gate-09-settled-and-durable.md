# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | bale, test, feed, dispose, repair |
| Engine | `ledger.ts#postLedgerEntry`; `forage.ts` lot ids and test sequence are monotonic; `waste-system.ts#chargeUnsafeForageDisposalOnce` once per lot/year |
| Persisted state | ledger/cash reconciled |
| Observation | cash from journal |
| Recovery | once keys and sequence guards |
| Buyer/disposal gate | lien guard at sale |
| Ledger/NAV | `computeNav` same state |
| Exact source symbol | `waste-system.ts#unsafeForageDisposalStampId` |
| Evidence class | source-verified |

**Verdict: PASS.**

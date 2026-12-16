# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action | re-cut, re-rake, re-bale, dry, move storage, `testForageLot` (4,500c, 3-day turnaround), feed supplement, `repair_machine`, `hire_contractor` |
| Engine | `forage.ts#testForageLot`, `#advanceForageNight` (resolves RFV and revalues), `shop.ts#quoteCustomHireReplacement`. |
| Recovery gain | bounded; RFV factor 0.6-1.2 applies to value, never a caller price. |
| Persistence | resolved tests pruned after publication; lot quality retained. |
| Observation | `lab_report` and status. |
| Buyer/disposal gate | revalued lot still passes the safety gate. |
| Ledger/NAV | test fee once. |
| Exact source symbol | `forage.ts#testForageLot` |
| Evidence class | source-verified |

**Verdict: PASS.**

# Gate 5 - Persistent

| Trace field | Evidence |
|---|---|
| Public tool/action | none; rollover |
| Persisted state | field water/moisture, water right usage/expiry, burst stamp, frost guard, pivot uniformity, trough records, sensor drift, runoff stamps |
| Year-boundary | rights expire at `yearIndex + max(1, years)`; frost guard uses absolute ordinals (`frostGuardActiveOn`); burst marker year-stamped |
| Clamps | usage <= annual limit + 1e-9 (invariant) |
| Observation | renewal and winterisation status |
| Recovery | renew right, repair burst |
| Buyer/disposal gate | expired right blocks irrigation and sale gate |
| Ledger/NAV | water-right NAV |
| Exact source symbol | `water-rights.ts#frostGuardActiveOn` |
| Evidence class | source-verified |

**Verdict: PASS.**

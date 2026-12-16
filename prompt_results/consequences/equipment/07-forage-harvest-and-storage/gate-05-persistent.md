# Gate 5 - Persistent

| Trace field | Evidence |
|---|---|
| Public tool/action | none; rollover |
| Persisted state | forage lots, moisture/quality, storage stamps, cover/weed legacy, implement wear/debt |
| Year-boundary | forage records bounded (24 current windrows/lots/tests) with monotonic sequence; multi-year amendments persist; cover termination failure leaves field history markers |
| Clamps | record bounds and monotonic ids |
| Observation | forage and field-history alerts |
| Recovery | terminate cover, re-seed, repair |
| Buyer/disposal gate | persisted quality |
| Ledger/NAV | lot NAV |
| Exact source symbol | `forage.ts#MAX_FORAGE_LOTS`; `intercropping.ts#terminateIntercrop` |
| Evidence class | source-verified |

**Verdict: PASS.**

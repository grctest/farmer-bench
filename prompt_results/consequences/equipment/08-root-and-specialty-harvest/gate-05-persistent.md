# Gate 5 - Persistent

| Trace field | Evidence |
|---|---|
| Public tool/action | none; rollover |
| Persisted state | lot grade/contamination, holding clocks, clamped roots, cooler state, cull history, implement debt |
| Year-boundary | no reset writer found; root/cellar records age by absolute day; flower demand rolls over with a snapshot (`flowerDemandRolloverSnapshot`). |
| Clamps | record caps per seam |
| Observation | holding-window alerts |
| Recovery | cure/cool/sort/repair |
| Buyer/disposal gate | persisted grade |
| Ledger/NAV | carried lot NAV |
| Exact source symbol | `crop-quality.ts#rootHoldingWindowStatus`; `flower-enterprise.ts#flowerDemandRolloverSnapshot` |
| Evidence class | source-verified |

**Verdict: PASS.**

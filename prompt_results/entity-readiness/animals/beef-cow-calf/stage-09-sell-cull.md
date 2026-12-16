# Stage 9 - When to wean, sell or cull

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `cull_livestock`, `sell_product`, `manage_livestock sell`, `wean` follow-up | source-verified | pass |
| Reachable | `cullClassForHerd` assigns `open_cow` when open, days-open > 90 or BCS <= 2 (per prompt), with a state-derived quote | source-verified (code) / prompt note (thresholds) | partial |
| Executed | `livestockSaleGate` precedes head removal | source-verified | pass |
| Effective | Calf price differs by weight/grade; cull cow by condition | not re-probed | unproven |
| Observable | `get_cull_quote`; `liveHeadSaleGateBlock` | source-verified | pass |
| Settled | `removeHeadAndValue` exactness guard | source-verified | pass |

**Verdict.** Partial. Selling a below-wean calf and holding an open cow past condition are both priced by weight/condition paths at source, but the realized cents/head were not re-probed.

# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | potato/beet/flower harvest |
| Engine mutation | `crop-completion-harvest.ts#applyHarvestCompletion` mints the root lot with cure/storability/grade, or the flower bunch lot with florist grade and vase life; stand cleared/reset; harvest summary written. |
| Persisted state | lot grade/quantity/unit, bruise, clamp/cellar stamps, cooler setpoints, machine condition |
| Observation | result carries grade and cull |
| Recovery | cure, cool, sort |
| Buyer/disposal gate | grade stamped on the lot |
| Ledger/NAV | lot value |
| Exact source symbol | `crop-completion.ts#applyFlowerHarvestCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion` |
| Evidence class | source-verified |

**Verdict: PASS.**

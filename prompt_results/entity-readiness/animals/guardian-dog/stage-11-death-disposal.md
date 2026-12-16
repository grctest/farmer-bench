# Stage 11 - Death, disposal and disease failure

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | depopulate/dispose | source-verified | pass |
| Reachable | `settleMortality` | source-verified | pass |
| Executed | Head loss + debt; proportional value removal | source-verified | pass |
| Effective | A dead dog is removed from the guardian count on the next tick and protection falls | source-verified | pass |
| Observable | Write-off entries; deadstock gate | source-verified | pass |
| Settled | Disposal cost; no receivable | source-verified | pass |

**Verdict.** Partial: the recomputation-on-next-tick behavior is structurally guaranteed by reading live herds, but no runtime probe confirms the loss delta.

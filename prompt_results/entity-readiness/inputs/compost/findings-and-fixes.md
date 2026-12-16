# Findings and fixes - compost

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| C-1 | Medium | `OUT_OF_WINDOW` is unregistered, so it classifies as a harness error. | Register it in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` and `#DOMAIN_REJECTION_CODES`. | Positive: out-of-window is a domain rejection. Negative: in-window unchanged. |
| C-2 | Low | Expired amendment records are never pruned. | Prune inactive records past their end date in the Night pass. | Positive: record list stays bounded. Negative: active records kept. |
| C-3 | Low | Price authority duplicated between the catalog row and the engine profile. | Keep one authority and derive the other. | Positive: one price. Negative: no drift. |
| C-5 | Low | Partial inventory fill ignored. | Report the partial fill on the order result. | Positive: agent sees short delivery. Negative: full fill unchanged. |
| C-7 | Low | Economics not evidenced. | Add a compost-vs-control lens. | Positive: treated arm outyields control. Negative: no effect on an inert field. |

## Not re-reported (resolved in current source)
Long-duration expiry no longer shrinks: `amendmentDurationDays` and `isActiveAmendment` keep records intact.

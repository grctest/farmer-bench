# Findings and fixes - biochar

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| B-1 | Medium | `OUT_OF_WINDOW` is unregistered, so it classifies as a harness error. | Register it in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` and `#DOMAIN_REJECTION_CODES`. | Positive: out-of-window is a domain rejection. Negative: in-window unchanged. |
| B-2 | Low | Expired amendment records are never pruned. | Prune inactive records past their end date in the Night pass. | Positive: record list stays bounded. Negative: active records kept. |
| B-3 | Low | Economics not evidenced. | Add a biochar-vs-control multi-season lens. | Positive: treated arm outyields control. Negative: no effect on an inert field. |
| B-4 | Low | Price authority duplicated. | Keep one authority and derive the other. | Positive: one price. Negative: no drift. |
| B-8 | Low | Schema over-advertisement. | Trim or echo ignored keys. | Positive: declared keys are honest. Negative: silent ignores fail. |

## Not re-reported (resolved in current source)
Long-duration expiry no longer shrinks: `amendmentDurationDays` and `isActiveAmendment` preserve the 730-day record.

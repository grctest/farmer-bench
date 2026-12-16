# Findings and fixes - mycorrhizal_inoculant / seed_treatment

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| BIO-1 | Medium | `OUT_OF_WINDOW` is unregistered, so it classifies as a harness error. | Register it in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` and `#DOMAIN_REJECTION_CODES`. | Positive: out-of-window is a domain rejection. Negative: in-window unchanged. |
| BIO-2 | Medium | The prepaid planting path bypasses the amendment record cap. | Count prepaid records toward `MAX_AMENDMENTS_PER_FIELD` or document the exemption. | Positive: stacking stays bounded. Negative: the first treatment still records. |
| BIO-3 | Low | Expired amendment records are never pruned. | Prune inactive records past their end date. | Positive: bounded list. Negative: active records kept. |
| BIO-4 | Low | Economics not evidenced. | Add an inoculant-vs-control lens. | Positive: treated arm outyields control. Negative: no effect on an inert field. |
| BIO-9 | Low | Schema over-advertisement. | Trim or echo ignored keys. | Positive: declared keys are honest. Negative: silent ignores fail. |

## Not re-reported (resolved in current source)
The treated-seed double charge no longer reproduces: `recordPrepaidAmendment` is called from planting completion with no second ledger entry.

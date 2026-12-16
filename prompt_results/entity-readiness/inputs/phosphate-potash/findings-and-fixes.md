# Findings and fixes - fertilizer-p2o5 / fertilizer-k2o

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| PK-10 | Medium | `RATE_ABOVE_MAX` is emitted but not registered, so it classifies as a harness error. | Register the code in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` and `#DOMAIN_REJECTION_CODES`. | Positive: an over-rate call returns a domain rejection. Negative: a valid rate is unaffected. |
| PK-1 | Low | P/K runoff is charged only on managed fields. | Document the rule or extend it to all fields. | Positive: an unmanaged field's runoff is visible. Negative: managed fields unchanged. |
| PK-8 | Low | Max rate is enforced but not published in the readout. | Publish `fertilizerMaxRateLbPerAcre` on the input read. | Positive: agent sees the cap. Negative: no cap change. |
| PK-9 | Low | Schema over-advertisement. | Trim or echo ignored keys. | Positive: declared keys are honest. Negative: silent ignores fail. |
| PK-7 | Low | Economics not evidenced. | Add a P/K response lens. | Positive: response pays. Negative: zero P/K yields less. |

## Not re-reported (resolved in current source)
F-I3 was removed as inapplicable for P/K; `fertilizerNutrientApplication` is live for both nutrients.

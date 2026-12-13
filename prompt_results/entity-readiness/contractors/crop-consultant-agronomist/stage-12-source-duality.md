# Stage 12 - Information-source duality and commercial bias

Verdict: **Fully functional** (one Low: the twin's lag differs, AGR-04).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Same expert appears as `crop_consultant` | `PUBLISHED_ADVICE_SOURCES` entry id `crop_consultant`, kind `agronomist` | source-verified: `src/farmbench/engine/info-network.ts:54-84` |
| Same pricing | 15,000c in both surfaces | source-verified: `info-network.ts:80`; `consultation.ts:44-51` |
| Same accuracy/bias | 0.86 / 0.12 in both | source-verified: `info-network.ts:78-79`; `consultation.ts:48-49` |
| Self-serving modeled as bias, not truth | `sellsRecommendation: true`; `adviceConflictDiscount` discounts input-selling sources to 0.9 | source-verified: `info-network.ts:83,482`; `lat.md/information-programs.md#Advice and rumours` |
| Agent is told advice may be self-serving | `conflictOfInterest`/`conflictNoted` and the tool description | source-verified: `consultation.ts:436-450,639`; `src/farmbench/tools/registry/consultation.ts:140-145` |
| Distinct surfaces | separate engine modules and records (info read vs paid consult) | source-verified: `info-network.ts`; `consultation.ts` |
| Consistent lag | **no**: info source lag 1 day, specialist 3 days | source-verified: `info-network.ts:81`; `consultation.ts:48` (AGR-04) |
| Second opinion corrects a biased recommendation | conflict-verification hold + `resolveSecondOpinion` (free legacy path, AGR-05) | source-verified: `field-work-resistance.ts:221-263`; `consultation.ts:1007-1090` |

## Notes

- The two surfaces agree on price, accuracy and bias; only the lag and the conflict encoding (`sellsRecommendation` vs `conflict`) differ.

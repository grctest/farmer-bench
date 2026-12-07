# Stage 3 - Premium helper

Find live callers of `welfarePremiumMultiplier`; does a score above 65 raise cash?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Definition | 65..100 -> 1.0..1.08; below 50 -> 0.9..1.0 | `src/farmbench/engine/livestock-welfare.ts:77-93` | source-verified |
| Product sale | `welfareMultiplier` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:953-954` | source-verified |
| Revenue | `... * welfareMultiplier * ...` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1102-1109` | source-verified |
| Processor acceptance | `welfarePremiumMultiplier(score) - 1` | `src/farmbench/engine/livestock-processing.ts:1014-1016` | source-verified |
| Transport settlement | multiplier applied once | `src/farmbench/engine/livestock-processing.ts:1136-1141` | source-verified |
| Observation | `premiumMultiplier` | `src/farmbench/engine/observe-alerts.ts:3103` | source-verified |

## Trace

Above 65 the multiplier rises linearly to 1.08 at 100 and is multiplied into revenue before
posting. Below 50 it falls toward 0.9. The helper is not advisory.

## Verdict

Fully functional.

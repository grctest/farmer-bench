# Stage 4 - Fish grade

Find live callers of `fishGrade`; does the grade change price or buyer acceptance?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Grade function | health thresholds -> A/B/C | `src/farmbench/engine/animal-enterprises.ts:386-392` | source-verified |
| Harvest valuation | `FISH_GRADE_MULTIPLIER[grade]` | `src/farmbench/engine/animal-enterprises.ts:1356-1371` | source-verified |
| Sale settlement | lot grade -> multiplier -> graded quote | `src/farmbench/engine/animal-enterprises.ts:1623-1639` | source-verified |
| Observation | pond grade | `src/farmbench/engine/observe.ts:3365` | source-verified |
| Alerts | pond grade + refusal | `src/farmbench/engine/observe-alerts.ts:1787`, `:2216` | source-verified |

## Trace

`fishGrade` is reachable through the pond status observation and is consumed twice: when the
harvest creates the fish lot (value from grade) and when `sellFish` settles it (grade-adjusted
quote). A C-grade pond therefore realises less cash than an A-grade pond at the same poundage.
The fish grade table is `FISH_GRADE_MULTIPLIER`, separate from the shared `GRADE_MULTIPLIERS`.

## Verdict

Fully functional.

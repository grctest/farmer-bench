# Stage 3 — Grade multiplier

Question: check `gradeMultiplier` on the sale path; is the shell grade actually consumed?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Definition | `market-sale-paths.ts#gradeMultiplier` (736-740) | Bounded multiplier from `GRADE_MULTIPLIERS` or `gradeDiscountRate`; unknown grades neutral. | source-verified |
| Table | `market-sale-paths.ts#GRADE_MULTIPLIERS` (725-733) | Derived from canonical grade discounts. | source-verified |
| Caller | `registry-livestock-sales.ts:559-574` | Per-lot minimum over `gradeMultiplier(stateGrade ?? declaredGrade)`. | source-verified |
| Applied | `registry-livestock-sales.ts:575-583, 1102-1109` | Multiplies into revenue. | source-verified |

## Trace

Each egg lot's settled grade is turned into a multiplier and the worst lot sets the price for
the sale. A B-grade lot (0.6 by the local shell table) or a discounted canonical grade cuts
payable cash; the value is not only echoed in the response.

## Verdict: Functional

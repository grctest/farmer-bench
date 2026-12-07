# Stage 8 - Products and quality grading

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Product | `graded-carcass` (`animals.json`); price anchor 210c/lb per the prompt/catalog | source-verified |
| Grade ladder | `src/farmbench/engine/livestock-processing.ts#beefCarcassGrade`: weight share -> prime/choice/select/standard, then a ceiling from ration completeness, health < 70/85 and active disease | source-verified |
| Herd grade read | `#beefCarcassGradeForHerd` uses persisted `avgWeightKg`, `healthPct`, `disease`, `feedLot.components` | source-verified |
| Sale gate | `livestockSaleGate` before shipment | source-verified |
| No caller override | caller price keys are ignored on catalog sales; grade is derived from state | source-verified |

## Findings

None new. A higher-grade carcass earns more because the grade is part of settlement and `GRADE_DISCOUNTS` prices it.

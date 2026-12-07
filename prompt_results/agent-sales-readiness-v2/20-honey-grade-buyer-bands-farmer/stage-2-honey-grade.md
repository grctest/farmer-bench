# Stage 2 — Honey grade

Question: trace `honeyGrade`; does the grade mutate onto a sellable lot and change price?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Grade | `apiary-quality.ts#honeyGrade` (128-180) | A/B/C/processing from moisture, purity, crystallization, residue, smoke taint; multipliers 1/0.9/0.72/0.4 (164-169). | source-verified |
| Hive-state wrapper | `apiary-quality.ts#honeyGradeFromHiveState` (691-710) | Reads persisted colony/honey state. | source-verified |
| Lot grade | `bees.ts:1444` (`honeyGrade: stored.grade`) | Stored grade carried on the harvest. | source-verified |
| Sale multiplier | `registry-livestock-sales.ts#honeyQualityMultiplier` (197-215) | Worst state grade (a declared label may only lower it) → `gradeMultiplier`. | source-verified |
| Applied | `registry-livestock-sales.ts:555-556, 575-583, 1102-1109` | Folds into `productQualityMultiplier` and revenue. | source-verified |

## Trace

Grade is computed from persisted hive state, attached to the harvested lot and consumed at sale as
a multiplier. A residue violation forces `processing` (0.4), which is why a downgrade always cuts
payable cash. A caller `honeyGrade` argument is ignored (`registry-livestock-sales.ts:411-433`).

## Verdict: Functional

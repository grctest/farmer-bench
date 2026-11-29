# Stage 8 — Products and quality grading (honey bees, rerun3)

Verified current: `honeyGrade`/`honeyGradeFromHiveState` derive A/B/C/processing from moisture, purity, residue and smoke taint with 1.0/0.9/0.72/0.4 multipliers at settlement; two fee authorities remain (HB-05). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Grade A/B/C/processing | `apiary-quality.ts#honeyGrade` (18.6%/20%/22% moisture, purity, residue, smoke) | source-verified | pass |
| Multipliers | `apiary-quality.ts` (A 1.0, B 0.9, C 0.72, processing 0.4) | source-verified | pass |
| From hive state | `apiary-quality.ts#honeyGradeFromHiveState` | source-verified | pass |
| Fee authority | catalog 5000 vs calibrated 6500–9000/7750 | source-verified | HB-05 |

## Full trace

- **Tool/action:** `manage_bees action:harvest` → graded lot → `sell_product`.
- **Handler:** grade from persisted honey state; smoke index ≥55 downgrades rather than only warning.
- **Settlement:** multiplier applied once; `postLedgerEntry` posts once.

## Findings / now-fixed

- HB-05 (Medium): document catalog offer floor vs calibrated settlement baseline.
- Now-fixed: no caller grade override; smoke taint is consequential.

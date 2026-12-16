# Stage 2 — Honey grade

**Question:** trace `honeyGrade`; does the grade mutate onto a sellable lot and
change price?

## What the source shows

- `src/farmbench/engine/apiary-quality.ts#honeyGrade` grades from moisture
  (A ≤18.6%, B ≤20%, C ≤22%), floral purity (≥90/80), crystallization, a
  residue violation or ≥25% smoke taint forcing `processing`, with price
  multipliers 1/0.9/0.72/0.4.
- `honeyGradeFromHiveState` derives the grade from persisted hive state, and
  `honeyStateGrade` in the sale path takes the worst of declared vs. derived
  (a declared grade can only lower it).
- At sale, `apiaryHoneyGrade` joins `worstGrade([settledLotGrade, apiaryHoneyGrade])`
  → `settledLotPriceCents` → `qualityAdjustedPriceCents`, which reads the
  canonical `GRADE_DISCOUNTS` table (florist/honey labels included).
- `harvestApiaryHoney` stores the lot with its grade.

## Verdict

**Works.** Grade is persisted on the lot and reduces the settled unit price.

## Evidence

Source-verified: `engine/apiary-quality.ts#honeyGrade`,
`tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.

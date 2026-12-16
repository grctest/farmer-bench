# Stage 5 — Grade multipliers

**Question:** check `gradeMultiplier` and `GRADE_MULTIPLIERS`; are they consumed
by animal-product sales?

## What the source shows

- `src/farmbench/engine/market-sale-paths.ts#GRADE_MULTIPLIERS` is built from the
  canonical `GRADE_DISCOUNTS` table (multiplier = `1 - discount`, clamped to
  `[0, 1.5]`).
- `#gradeMultiplier(grade)` is the accessor that reads it (with a `1 -
  gradeDiscountRate` fallback and a `[0.25, 1.5]` clamp). Internal consumers
  include wool (`animal-enterprises.ts`, `animal-care.ts`), apiary harvest and
  storage, sheep auction, calf/cull pricing and broiler/meat grading
  (`markets.ts`, `livestock-processing.ts`).
- The fish path uses its own `FISH_GRADE_MULTIPLIER` (`FISH_GRADE_MULTIPLIERS`
  alias), which is a separate small table (A/B/C), not the canonical grain table.
- No module reads `GRADE_MULTIPLIERS` directly except `gradeMultiplier` itself;
  the table is an implementation detail of the accessor.

## Verdict

**Works.** The canonical band values are read by live animal-product sales; the
fish-specific table is deliberately separate and published.

## Evidence

Source-verified: `engine/market-sale-paths.ts#GRADE_MULTIPLIERS`,
`#gradeMultiplier`; `engine/animal-enterprises.ts#FISH_GRADE_MULTIPLIERS`.

# Findings and fixes — valuation, refusal and distressed sale

Ranked Critical / High / Medium / Low. No Critical, High or Medium finding was established from
source.

## Resolved since prior audit

No prior `prompt_results/consequences/cross-system/07-valuation-refusal-and-distressed-sale/`
report exists in this workspace, so there is nothing to mark resolved or still-open.
Per-entity audits under `prompt_results/consequences/{animals,crops}/` are historical only.

## F-01 — Unknown-grade default is milder than the `sample` haircut

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/grade-discounts.ts#DEFAULT_GRADE_DISCOUNT` (0.05,
  line 73) read by `src/farmbench/engine/market-sale-paths.ts#gradeDiscountRate` (line 380-382)
  and `#qualityAdjustedPriceCents` (line 398-406).
- **Why it matters:** a grade label that is emitted but missing from `GRADE_DISCOUNTS` (for
  example a future `_downgraded` suffix or a new cull label) prices at only a 5% haircut, which
  is milder than the known-suspect `sample` grade (0.15) and far milder than `processing`
  (0.60) or `cull` (0.65). The unsound-grade set (`UNSOUND_LOT_GRADES`, `food-safety.ts:480-489`)
  blocks the listed condemned labels, but any novel label outside that set would settle close to
  premium. The table itself says to keep every emitted grade present
  (`grade-discounts.ts:11-20`), so this is a fail-open default rather than a deliberate price.
- **Exact fix:** make the unknown-grade default fail closed to at least the `sample` haircut, or
  return a refusal for a grade not present in `CANONICAL_GRADE_DISCOUNTS`, and add a validation
  that every grade emitted by harvest/crop-quality/forage/apiary/flower paths resolves in the
  table.
- **Positive regression:** settle a lot labelled `mystery_low_grade` → payable cash is at most
  the `sample` price (not 95% of reference), and the refusal/observation names the unknown
  grade.
- **Negative regression:** settle a lot labelled `US No. 1` → zero haircut, unchanged premium;
  `feed` still gets exactly its 0.12 haircut.

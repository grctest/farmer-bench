# 21 - Wool / fish / carcass grading farmer

Lens: lot grades and dressing yields set animal-product value, and that value must reach cash.

## Verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional ->
Partially functional, confirmed; the Medium findings were re-graded to Low and two new Medium
defects were found.)

- **Technical result:** the grade-to-price seams named in the prompt are live, not dead:
  `WOOL_CENTS_PER_LB`, `fishGrade`, `gradeMultiplier`/`GRADE_MULTIPLIERS` and
  `processorDeliveryAcceptance` all have live callers that settle cash or stamp lot value. The
  remaining technical gaps are split price authority for wool, an echo-only acceptance price
  multiplier at the processor outlet, missing dressing-yield observability, a split wool-yield
  authority between the two shear tools, and stranded C-grade fish lots.
- **Economic result:** grade and welfare multipliers are bounded and do reach the ledger
  (`registry-livestock-sales.ts:1102-1109`, `:1343-1376`), so the mechanic is real, not cosmetic.
  No dispatcher probe was run (not authorized), so the exact year-end cash delta is
  **not re-probed**.

## Enhancement pass

Re-verified against current source: 2 confirmed (F21-3, F21-4), 2 corrected (F21-1 and F21-2,
both Medium -> Low), 0 invalidated, 2 new (NEW-01 split wool-yield authority, NEW-02 stranded
C-grade fish lots). The wool catalog row was read this pass (`products/livestock.json:83-89`,
113 c/lb), resolving the original "catalog unread" caveat. Details in
[findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Files

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-product-existence.md](stage-02-product-existence.md)
- [stage-03-wool-price.md](stage-03-wool-price.md)
- [stage-04-fish-grade.md](stage-04-fish-grade.md)
- [stage-05-grade-multipliers.md](stage-05-grade-multipliers.md)
- [stage-06-processor-acceptance.md](stage-06-processor-acceptance.md)
- [stage-07-dressing-yield.md](stage-07-dressing-yield.md)
- [stage-08-settlement.md](stage-08-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime behaviour is **not re-probed**.

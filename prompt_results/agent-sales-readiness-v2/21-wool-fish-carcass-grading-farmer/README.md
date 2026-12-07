# 21 - Wool / fish / carcass grading farmer

Lens: lot grades and dressing yields set animal-product value, and that value must reach cash.

## Verdict

**Partially functional.**

- **Technical result:** the grade-to-price seams named in the prompt are live, not dead:
  `WOOL_CENTS_PER_LB`, `fishGrade`, `gradeMultiplier`/`GRADE_MULTIPLIERS` and
  `processorDeliveryAcceptance` all have live callers that settle cash or stamp lot value. The
  remaining technical gaps are split price authority for wool, an unused acceptance price
  multiplier at the processor outlet, and missing dressing-yield observability.
- **Economic result:** grade and welfare multipliers are bounded and do reach the ledger
  (`registry-livestock-sales.ts:1102-1109`, `:1343-1376`), so the mechanic is real, not cosmetic.
  No `--seed 1` dispatcher probe was run (not authorized), so the exact year-end cash delta is
  **not re-probed**.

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

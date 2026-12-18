# Stage 5 - Residue holds

## What works (source-verified)

- `apiarySaleBlocked` (`food-safety.ts`, 1024-1039) now derives the hold from
  each entry's persisted `honeyWithdrawalUntilTick` via
  `honeyLotHoldUntilTick`/`lotHoldActive` (506-522) plus
  `honeyResidueViolationActive` (1011-1017), which reads the persisted colony
  `chemicalResidueViolation`. The previous phantom apiary-level field is gone
  (M1 resolved).
- `honeyTradeBlocked` (`registry-apiary-harvest.ts`, 36-59) is called by every
  honey outlet before cash or inventory moves (spot/neighbour/contract), and
  `harvestApiaryHoney` refuses harvest during a withdrawal (101-123).
- Harvest stamps `lotHoldUntilTick` from the colonies' withdrawal clock
  (290-296); `lotGradeHoldQuarantineBlock` and `lotFoodSafetyBlock` enforce the
  lot hold at sale (`food-safety.ts`, 590-625; `livestock-sale-gate.ts`, 164+).
- A residue violation or heavy smoke taint forces the `processing` grade in
  `honeyGrade` (`apiary-quality.ts`, 194-204).
- Forced treatment condemns standing honey, sets the residue flag, posts a
  balanced shrinkage entry and a standing hit (`registry-livestock-bees-actions.ts#manageBeesTreat`,
  694-839). `get_bee_treatment_guard` publishes the window; observation
  publishes the hold countdown.

## Gaps for an agent

- **A residue block can be cleared by harvesting the contaminated honey**
  (N14): `clearApiaryResidueViolation` treats an empty hive as disposal, and the
  honey survives as a processing-grade lot.
- `clear_honey_residue` advertises `verified` but ignores it, and accepts any
  honey lot's re-sample rather than the colony's (N16).
- There is no honey processing line, so a held or processing-grade lot has no
  outlet except waiting, discounted sale or disposal; the doc comment in
  `food-safety.ts` (1019-1023) speaks of "pre-bottling" that does not exist.
- `sell_direct`'s honey hold check is keyed on species mapping, which is null
  for honey; latent today because no shipped channel lists honey (N24).

## Verdict

**Holds are real at harvest and sale, but the recovery path is wrong**: the
violation can be lifted by harvesting instead of disposing or re-testing.

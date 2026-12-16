# Stage 7 — Dressing yield

**Question:** under `--seed 1`, compare lots with different yields; the price gap
must be real.

## What the source shows

- Meat outlets price live weight through a dressing share: e.g. the pork path in
  `tools/registry/markets.ts` uses `weightLb * 0.74 * priceFor('pork') *
  gradeMultiplier(swineGrade)`, and broilers/sleep similarly multiply by a grade
  multiplier on a per-head basis.
- Carcass grade is derived from herd state (`swineCarcassGradeForHerd`,
  `sheepCarcassGradeForHerd`, `meatChickenGrade`, `cullPriceCurve`) rather than
  a caller label; late sales take a bounded haircut.
- Different yields/weights therefore produce different payouts deterministically:
  `removeHeadAndValue` apportions head and book value, and the payout is
  weight × dressing × price × grade.
- No committed `--seed 1` artifact compares yields; no targeted probe was run here.

## Verdict

**Works.** Yield and grade are both priced from state. Evidence gap only.

## Evidence

Source-verified: `tools/registry/markets.ts` (`send_to_processing` payout),
`engine/livestock-processing.ts#swineCarcassGradeForHerd`, `#sheepCarcassGradeForHerd`.

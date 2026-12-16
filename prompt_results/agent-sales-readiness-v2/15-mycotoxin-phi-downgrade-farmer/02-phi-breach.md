# Stage 2 — PHI breach

**Question:** trace `phiViolated`; does harvesting inside the interval actually
flag the lot and block or penalize its sale?

## What the source shows

- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
  scans completed `spray_field` work orders for the same field, resolves the
  product's label from `CROP_PROTECTION_LABELS`, computes whole-day distance from
  the application, and sets `phiViolated = true` when `0 <= daysSince < phiDays`.
- The lot is minted with `grade: phiViolated ? 'sample' : worstGrade([...])`, and
  the harvest report carries `phiViolated: true`.
- The comment states the breach is "free will, priced": it is not refused; it
  downgrades to sample and records a violation for the inspection lottery.
- `effectiveGradeForLot`/`settledLotPriceCents` price `sample` at the canonical 15%
  haircut, so the downgrade reaches cash.

## Verdict

**Works.** The breach is enforced as a grade penalty plus violation record.
No gap.

## Evidence

Source-verified: `engine/crop-completion-harvest.ts#applyHarvestCompletion`
(lines ~864-900, 1446), `engine/grade-discounts.ts#GRADE_DISCOUNTS`.

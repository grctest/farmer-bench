# Stage 3 — Bin mixing

Question: does mixing lots with different qualities change the ticket grade or price, or is it
cosmetic?

## What works

- **source-verified** `settle_elevator` finds lots that share the storage structure (by
  `originStructureId` or `storageStructureId`) and computes the maximum moisture spread against the
  sold lot (`logistics.ts:1690-1710`).
- **source-verified** `binGradeAfterMixing(grade, moistureSpreadPts)` (`elevator.ts:845-862`) keeps
  the grade at <= 2 points, steps one rung for 2–5, and returns `sample` above 5.
- **source-verified** The mixed grade is assigned to `effectiveGrade` and passed to
  `settledLotPriceCents` (`logistics.ts:1750-1795`), so the price the sale settles from is the mixed
  grade. This is a real effect, not cosmetic.
- **source-verified** `moistureSpreadPts` is echoed in the result (`logistics.ts:2115`).

## What is broken

- **source-verified** The mixing penalty hits the sold lot, but the other lots in the bin are not
  regraded or otherwise changed; a mixed bin therefore penalizes whichever lot is sold next rather
  than the bin's actual blended quality.
- **source-verified** Only moisture spread is considered; grade spread between lots is not.

Fix: model bin-blended quality (weighted by quantity) and apply it consistently to every lot from that bin, or at least include grade spread in the mixing downgrade.

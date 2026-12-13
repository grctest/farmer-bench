# Stage 2 - PHI breach: does `phiViolated` change the lot and its sale?

## What the loop needs

Harvesting inside a label pre-harvest interval should be detected from real spray history, stamp the lot, and either block the harvest or make the sale pay less. The penalty must be visible and unavoidable by relabelling.

## Source trace

Whole-field harvest (`src/farmbench/engine/crop-completion-harvest.ts`):

- Lines 646-667: scans completed `spray` work orders on the same field, resolves `CROP_PROTECTION_LABELS[productId]` (`src/farmbench/engine/application-constraints.ts`, PHI 30/30/21/14/7 days), and sets `phiViolated` when `daysSince < label.phiDays`.
- Line 1334: the lot grade becomes `sample` when violated (else the worst of cracked/malting/combined/sprout/quality/moisture grades).
- Line 1383: `harvestReport.phiViolated = true` persists on the lot.
- Lines 1645-1671: the normal return vs `recordViolation(state, { kind: 'spray_label', fieldId })` (`src/farmbench/engine/compliance.ts#recordViolation`) which appends an uninspected compliance violation.

Zoned harvest (`src/farmbench/engine/crop-zones.ts`):

- Lines 1279-1283: `isZonePhiBlocked` throws `ZONE_PHI_BLOCKED` before any settlement; line 1341 records `phiViolated = false` "by construction".

Downstream: `sample` is a 0.15 haircut in `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`, and `src/farmbench/engine/drying.ts#effectiveGradeForLot` keeps a sample lot at the engine quote at every outlet; `src/farmbench/engine/markets.ts#sellSpotLot` lines 1035-1038 refuse to let a sample lot be upgraded by any caller price.

## What works

- The detection uses real completed spray orders and the engine label table, not caller claims.
- The lot is stamped and priced: sample grade plus a persisted violation. Caller relabelling cannot escape it.

## What is broken or missing

- **Inconsistent policy (F-15-01).** Whole-field harvest lets the agent harvest and prices the breach ("Free will, priced", source comment line 643-645); zoned harvest hard-blocks the same breach. An agent can therefore be blocked on a zoned field but fined on a whole field for identical behaviour, and the docs do not say which is intended.

## Fix

Pick one policy and share it. If priced free will is intended, replace the `ZONE_PHI_BLOCKED` throw with the same sample-grade stamp + `recordViolation`; if blocking is intended, block whole-field harvest too. Document the choice in `lat.md/compliance-trade.md`.

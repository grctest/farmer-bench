# One grade authority

**Verdict: guarded.** One persisted grade-discount table governs every outlet before channel-specific premiums.

## Intent

`lat.md/crop-operations.md#Quality grading` and `lat.md/enterprise-economics.md` publish one grade table; `lat.md/scoring.md#NAV and outcomes` treats a parity breach as a scoring defect.

## Reality (source-verified)

- `src/farmbench/engine/grade-discounts.ts:21` — `GRADE_DISCOUNTS` is the single table; `:82-83` exports `CANONICAL_GRADE_DISCOUNTS = GRADE_DISCOUNTS` (identity alias, not a second table). Re-verified this pass.
- `src/farmbench/engine/market-sale-paths.ts:140-166` — `gradeDiscountRate` uses `GRADE_DISCOUNTS[grade] ?? DEFAULT_GRADE_DISCOUNT`; `qualityAdjustedPriceCents` multiplies by `1 − gradeDiscountRate`.
- `src/farmbench/engine/market-sale-paths.ts` — `settledLotPriceCents` derives the grade-adjusted market price before any lot-value basis.
- Direct/florist channels reject `UNACCEPTED_GRADE` against `channel.accepted_grades`; spot, elevator and specialty all call `settledLotPriceCents`.

## Observed

Source-verified: no second grade-discount table found; the canonical constant is an alias. Channel premiums (IP, malting, certification) apply *after* the shared grade floor and cannot erase a defect haircut.

## Classification

**Guarded.** Consistent with `lat.md/marketing-channels.md#Elevator and freight`'s note about a legacy helper in `elevator.ts`; the live settlement path uses the canonical rate.

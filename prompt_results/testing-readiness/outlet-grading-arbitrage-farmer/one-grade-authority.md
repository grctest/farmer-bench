# One grade authority

**Verdict: guarded.** One persisted grade-discount table governs every outlet before channel-specific premiums.

## Intent

`lat.md/crop-operations.md#Quality grading` and `lat.md/enterprise-economics.md#Chains and sale paths` publish one grade table; `lat.md/scoring.md#NAV and outcomes` treats a parity breach as a scoring defect.

## Reality (source-verified)

- `src/farmbench/engine/grade-discounts.ts:21` — `GRADE_DISCOUNTS` is the single table; `:82-83` exports `CANONICAL_GRADE_DISCOUNTS = GRADE_DISCOUNTS` (identity alias, not a second table).
- `src/farmbench/engine/market-sale-paths.ts:140-142` — `gradeDiscountRate(grade) = GRADE_DISCOUNTS[grade] ?? DEFAULT_GRADE_DISCOUNT`; `:158-166` `qualityAdjustedPriceCents` multiplies by `1 - gradeDiscountRate`; `:145-151` `gradeDiscountFromPriceCents` uses the same rate.
- `src/farmbench/engine/market-sale-paths.ts:205-229` — `settledLotPriceCents` derives `gradeAdjustedMarketPriceCents` from `qualityAdjustedPriceCents(marketPrice, grade)` before any lot-value basis.
- `src/farmbench/tools/registry/market-channels.ts:576-588` — direct/florist channels reject `UNACCEPTED_GRADE` against `channel.accepted_grades`; `:933` prices through `settledLotPriceCents`.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts:522` and `tools/registry/markets-specialty.ts:1299` also call `settledLotPriceCents`.

## Observed

Source-verified: no second grade-discount table was found; the canonical constant is an alias. Channel-specific premiums (IP, malting, certification) are applied *after* the shared grade floor, so they cannot erase a defect haircut.

## Classification

**Guarded.** `lat.md/marketing-channels.md#Elevator and freight` notes a legacy table helper in `elevator.ts`; this audit found the live settlement path using the canonical rate, consistent with that note.

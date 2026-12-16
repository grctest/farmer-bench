# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — Shell multiplier takes the worst lot across all stored eggs

- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`
  (`Math.min(...eggLots.map(eggLotShellMultiplier))` and the contamination floor
  over every egg lot).
- **Observed:** the multiplier is computed from all egg lots in inventory, not
  the lots being sold. A single grade-C or contaminated lot in storage docks any
  later sale of clean eggs to 0.5 or lower, even if the clean lot is sold
  separately and the bad lot is only waiting for disposal. That over-penalizes
  and makes the sale price depend on unrelated inventory.
- **Fix:** pass the sale's `lots` into `eggShellQualityMultiplier` (the handler
  already has them) and aggregate only those; keep the flock-level shell
  multiplier for live production. Add a unit test with one clean and one bad lot
  sold separately.

## F2 (Low) — No committed shell/housing price probe

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** both multipliers reach cash per source, but no artifact records
  the difference.
- **Fix:** add a deterministic fixture selling eggs at grade A vs. C and in range
  vs. confinement housing, asserting posted cents.

## Non-findings (checked, no defect)

- The shell quality multiplier is state-derived and reaches posted egg revenue.
- Egg grade prices through the canonical `GRADE_DISCOUNTS` via `settledLotPriceCents`.
- `HOUSING_GUIDE_MATRIX`/`eggPremiumMultiplierFor` have live sale and accrual callers.
- `RANGE_EGG_PREMIUM_PCT` is derived from the matrix and applied.
- `sell_product` settles the engine quote and ignores caller price keys.

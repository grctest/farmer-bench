# Path 2 - Fixed value basis

Claim under test: `fullConditionValueCents` must anchor `repairQuoteCents` so a
low book value cannot compound NAV
(`lat.md/scoring.md#NAV and outcomes#Single-authority valuation adjustments`).

## Source evidence (source-verified)

- `src/farmbench/engine/machinery.ts#fullConditionValueCents` delegates to
  `assetFullConditionValueCents`: it prefers a stamped
  `fullConditionValueCents`/`fullResaleValueCents`, else rescales the current
  resale by condition.
- `repairQuoteCents(resale, gain, express)` is
  `max(1, round(resale * gain / 100))`, times the express multiplier.
  `openRepairJob` passes `fullConditionValueCents(machine)` and
  `appliedGain = min(20, max(0, 100 - condition))` (`shop.ts:334-347`).
- `repairMachine` -> `withRecomputedResale(machine, condition + gain)` ->
  `realisticResaleValueCents`, which applies condition, engine hours/age
  depreciation and `USED_MACHINE_SALE_HAIRCUT_PCT` (and returns 0 for leased
  kit). It stamps the stable basis back on the machine.
- `repairValueGainCents` and `repairNetNavCents` use the same realistic basis, so
  the published NAV delta is at most the cost: a low book value cannot be
  repaired into more NAV than was paid.

## Observed state changes

Condition rises by at most 20 points (capped at 100), `fullConditionValueCents`
is stamped, `resaleValueCents` recomputed.

## Rejection codes

`INSUFFICIENT_FUNDS` when cash is below the quote.

## Score effect

NAV moves by the recomputed resale change, which is no larger than the cost.

## Findings

The one-time mismatch between the opening fleet's recorded resale (un-haircut)
and the realistic quote is documented in `lat.md/scoring.md`; the first repair
write can therefore lower NAV by more than the condition gain adds (F7, Info).

## Verdict

PASS (source-verified).

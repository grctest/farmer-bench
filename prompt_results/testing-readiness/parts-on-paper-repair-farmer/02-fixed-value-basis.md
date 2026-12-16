# Path 2 - Fixed value basis

Claim under test: `fullConditionValueCents` must anchor `repairQuoteCents` so a
low book value cannot compound NAV
(`lat.md/scoring.md#NAV and outcomes#Single-authority valuation adjustments`).

## Source evidence (source-verified)

- `fullConditionValueCents(machine)` (`src/farmbench/engine/machinery.ts`) =
  `assetFullConditionValueCents(machine)` - the stable full-condition basis.
- `repairQuoteCents(resaleValueCents, conditionGainApplied, express)` =
  `max(1, round(resale * gain / 100))`, times `REPAIR_EXPRESS_MULTIPLIER` when
  express. `openRepairJob` passes `fullConditionValueCents(machine)` and
  `appliedGain = min(20, max(0, 100 - condition))`.
- Completion calls `repairMachine(machine, gain, 0)` ->
  `withRecomputedResale(machine, condition + gain)` -> `resaleValueCents =
  realisticResaleValueCents(machine, bounded, asOf)`, which applies hours/age
  depreciation and the used-sale haircut.
- Because the quote is on the full-condition basis and the NAV resale is
  haircut, the value gained is at most the cost - repairs cannot compound NAV.
  The known split (recorded opening resale un-haircut versus the realistic
  quote) is documented in the lat.md scoring section.

## Observed state changes

Condition rises by at most 20 points (capped at 100), `fullConditionValueCents`
is stamped and `resaleValueCents` recomputed.

## Rejection codes

`INSUFFICIENT_FUNDS` when cash is below the quote.

## Score effect

NAV moves by the recomputed resale change, which is no larger than the cost.

## Verdict

PASS (source-verified), with the one-time basis note in finding F2.

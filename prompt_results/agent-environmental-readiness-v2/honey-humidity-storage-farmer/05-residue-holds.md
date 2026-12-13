# Stage 5 - Residue holds: does a hold actually pause processing and sale?

Verdict: **WORKS**, with a stale field-name wart.

## Evidence

- A mite treatment sets `honeyWithdrawalUntilTick` to
  `ticks + (mite_treatment_days + mite_post_treatment_withdrawal_days) * 4`
  (`registry-livestock-bees-actions.ts` 676-686; catalog values 42 + 14 in
  `apiary.json` 20-21).
- A forced treatment with supers on destroys standing honey, sets
  `chemicalResidueViolation`, and docks buyer standing by the published 5
  points (`registry-livestock-bees-actions.ts` 693-761;
  `operational-rule-helpers.ts` 40-56).
- `apiarySaleBlocked` (`food-safety.ts` 1008-1024) returns true for honey when a
  residue violation exists or any colony's withdrawal hold is active;
  `honeyLotHoldUntilTick` bounds the hold (457-471).
- Every honey outlet calls the block: `manage_bees sell/trade/harvest sell`
  through `honeyTradeBlocked` (`apiary.ts` 28-37;
  `registry-apiary-harvest.ts` 36-59), and the market/market-channel paths
  at `markets.ts` 987 and `market-channels.ts` 962-972.
- Harvest also refuses colonies inside withdrawal
  (`registry-apiary-harvest.ts` 101-123).
- Recovery is explicit: `clear_honey_residue` clears only after disposal
  (`honeyKg <= 0`) or a verified re-sample (`food-safety.ts` 1031-1052;
  `food-safety-residue-lab.ts` 308-352).

## What is broken for an agent

- `honeyResidueViolationActive` checks a nonexistent `entry.chemicalResidueViolation`
  before the real `entry.colony.chemicalResidueViolation`
  (`food-safety.ts` 986-993). The behavior is correct because of the second
  check, but the dead read suggests the flag may live in two places and could
  mask a future regression. See F35-04.
- The withdrawal hold is colony-wide, not lot-specific: honey harvested before
  treatment is also blocked while any colony is in withdrawal
  (`food-safety.ts` 1008-1024). That is conservative and safe, but it means one
  treated colony can freeze the sale of clean lots.

## Fix

- Read only the persisted colony field and drop the phantom member
  (F35-04).
- Optionally scope holds to lots carrying `lotHoldUntilTick`
  (`registry-apiary-harvest.ts` 290-296, 386-388) rather than the whole apiary.

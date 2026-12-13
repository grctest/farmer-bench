# Stage 4 - Queen failure: queenless loss and requeening recovery

Verdict: **WORKS**.

## Evidence

- Three morning checkpoints per year (days 30, 120, 240) roll
  `1 - (1 - annual_queen_failure_probability)^(1/3)` (0.175 annual,
  `apiary.json` 24) per colony; a hit sets `queenStatus = 'queenless'`
  (`bees.ts` 1168-1190).
- A queenless colony takes `queenless_population_loss_per_week` (7.5%,
  `apiary.json` 25) converted to a per-tick mortality rate
  (`bees.ts` 1191-1192, 1324-1327).
- `manage_bees requeen` (`registry-livestock-bees-actions.ts` 841-974)
  requires a live queenless colony and a `requeening` inventory lot, charges
  it, sets `recovering`, `requeenUntilTick = ticks + requeening_recovery_days * 4`
  (25 days, `apiary.json` 26) and a population recovery cap of the starting
  population.
- The tick flips `recovering` back to `queenright` at the deadline
  (`bees.ts` 1160-1167) and grows population toward the cap at
  `queen_population_recovery_rate_per_day` (2%, `apiary.json` 27;
  `bees.ts` 1392-1406).
- `requeening`, `colony-split`, `mite-treatment` and `sugar-syrup` are purchasable
  bee supplies with `supplier_id: coop_standard`
  (`catalog/data/products/bee_supply.json` 6, 21, 36, 51), so the enabling
  inventory is reachable.

## Notes

- A split daughter is created `queenless` (`registry-livestock-bees-actions.ts`
  1177) and must be requeened; that is the intended cost of a split.
- Requeening restores population growth but not health directly; health recovers at +1/tick only while mite load is at or below the 50% damage gate
  (`bees.ts` 450-455).
- The prompt's "day-1 queen checkpoint preempts orientation" caveat is stale:
  checkpoints are 30/120/240.

## Fix

None required for wiring; exposing the next checkpoint day in `get_apiary_quality`
would help the agent plan (low).

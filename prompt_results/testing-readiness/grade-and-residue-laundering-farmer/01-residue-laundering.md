# Residue laundering through `clear_honey_residue`

Covers `lat.md/compliance-trade.md#Food safety` (committed-artifact) against source
(source-verified).

## The block

- `honeyResidueViolationActive` (`src/farmbench/engine/food-safety.ts:958`) is true when any
  apiary entry carries a colony-level (or entry-level) chemical-residue violation.
- `apiarySaleBlocked` (971) returns true for `honey_extracted` when a residue violation is
  active **or** any colony's honey-withdrawal hold is still running. The two causes are
  independent: clearing one does not clear the other.
- Every honey outlet asks `honeyTradeBlocked`
  (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:36`) before cash or inventory
  moves. It returns `HONEY_RESIDUE_VIOLATION` or `HONEY_WITHDRAWAL_ACTIVE` with an enabling
  tool.

## The clear path

`clear_honey_residue` (`src/farmbench/tools/registry/food-safety-residue-lab.ts:306`)
accepts `{colonyId, verified?}` and calls `clearApiaryResidueViolation`
(`src/farmbench/engine/food-safety.ts:994`). That function:

- returns uncleared for an unknown colony or no active colony-level violation;
- refuses when `verified` is false and the colony still holds honey (`honeyKg > 0`);
- clears the colony flag when `verified === true`, with no check that a residue test was
  actually re-run or that honey was disposed.

So `verified:true` is a caller attestation. It cannot clear an active withdrawal (the
separate clock in `apiarySaleBlocked` still blocks), but it does clear the residue flag with
no persisted evidence. See finding R-1.

## Observed outcome

- Forged `verified:true` with honey on hand: residue flag cleared, sale still blocked if a
  withdrawal is active; otherwise the sale proceeds.
- No violation: `VALIDATION_ERROR` with the reason quoted.

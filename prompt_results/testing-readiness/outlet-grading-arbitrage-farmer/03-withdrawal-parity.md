# Withdrawal parity

Design: `lat.md/compliance-trade.md#Food safety` and the prompt - an active residue or
withdrawal hold must block every outlet equally, and `lotConsumptionBlock` is the
shared authority.

## Source evidence

`lotConsumptionBlock` (`src/farmbench/engine/food-safety.ts:892-940`) composes
`lotGradeHoldQuarantineBlock` (`food-safety.ts:590-625`): contaminated eggs, active
`lotHoldUntilTick`, `quarantined`, unsound grades and persisted `refusalReason`, then
traceability and a seeded/persisted residue outcome.

Outlets that call it: `sell_spot` (`markets-tool-sell-spot.ts:431-447`), `sell_direct`
for non-finished/non-livestock/non-graded lots (`market-channels.ts:895-921`),
`sell_forage` (`markets.ts:749`), donation/neighbour/insurance/collateral
(`community.ts:290,401`, `insurance.ts:112`), dairy and waste helpers.

Gaps found:

- **Processing intake** (`src/farmbench/engine/value-added-processing.ts:887-949`):
  `processValueAddedBatch` checks graded-lot expiry (only `EXPIRED_PRODUCT`, lines
  903-908) and herd treatment withdrawal (lines 940-949), but never
  `lotGradeHoldQuarantineBlock` / `lotConsumptionBlock`. The finished lot carries no
  source hold (`value-added-processing.ts:1107-1131`), and `finishedGoodSaleGate`
  (`value-added-processing.ts:625-650`) checks only expiry, inherited withdrawal and
  traceability. A dairy product spill stamps `quarantined: true` on milk lots
  (`dairy-operations.ts:1687`), and the cheese/butter lines accept milk
  (`value-added-processing.ts:66-80`), so quarantined milk can become a saleable
  finished good.
- **Elevator settlement** (`src/farmbench/tools/registry/logistics.ts:1406+`): no
  `lotConsumptionBlock` call; it relies on `assertLotSaleable` (unit/moisture only,
  `elevator.ts:446-504`) and `gradedLotSettlementBlock` (`logistics.ts:1536-1547`). A
  grain lot stamped `quarantined`, `unsound` or held would settle for cash here while
  `sell_spot` refuses the same lot. `sellSpotLot` (`markets.ts:991-999`) also enforces
  only the graded/withdrawal block.

## Result

FINDINGS OG-2 (processing) and OG-3 (elevator settlement). Both are missing calls to
one existing shared gate, so the fix is a single gate at each intake.

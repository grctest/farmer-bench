# Path 4 - Receipt identity and replay

Claim under test: `elevatorSettlementTicketId` must be state-derived so a
replayed ticket is refused
(`lat.md/marketing-channels.md#Elevator and freight`).

## Source evidence (source-verified)

- `elevatorSettlementTicketId` (`src/farmbench/engine/elevator.ts:1215`)
  validates the lot id and crop day, defaults `workOrderId` to `manual`, and
  returns `SETTLE-<workOrderId>-<yearIndex>-<day>-<lotId>` - no amount, no
  caller-supplied id.
- `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:1439`) derives
  the work order id from an `L-...-ELEV` lot id when possible and looks for an
  existing settlement by derived ticket id **or** by the supplied receipt id
  before the lot lookup, returning `ALREADY_SETTLED`.
- `persistElevatorSettlement` (`elevator.ts:1239`) also refuses a duplicate
  ticket id (`replayed: true`).
- A retry with a changed amount is therefore refused before any ledger write;
  the amount is not part of the key precisely because the guard runs first.

## Observed state changes

First settlement: `state.elevator.settlements` gains one row, the lot is
consumed and cash posted. Retry: none.

## Rejection codes

`ALREADY_SETTLED`, `UNKNOWN_LOT`, `ELEVATOR_REJECTED` (lot gate), lien codes,
`PREVIEW_ONLY` for the no-lot preview.

## Score effect

One cash credit per delivered lot.

## Verdict

PASS (source-verified).

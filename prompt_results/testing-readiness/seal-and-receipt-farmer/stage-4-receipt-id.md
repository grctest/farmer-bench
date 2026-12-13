# Stage 4 - Receipt id

Provenance path: `settle_elevator` -> `elevatorSettlementTicketId` ->
`persistElevatorSettlement`.

Design intent: [[lat.md/marketing-channels.md#Elevator and freight]] - the
settlement receipt uses a state-derived replay key, one row per payment, and a
retry is refused before any ledger write.

## Source verification

- `elevatorSettlementTicketId`
  ([[src/farmbench/engine/elevator.ts#elevatorSettlementTicketId]],
  elevator.ts:1221-1241) builds
  `SETTLE-<workOrderId>-<yearIndex>-<day>-<lotId>` from state, rejecting an
  empty lot id or invalid crop day; `workOrderId` defaults to `manual`.
- The tool derives it from the lot and clock
  (registry/logistics.ts:1443-1452), looks up a persisted settlement by the
  derived id or an echoed caller `ticketId` and refuses the call
  (:1453-1470), then prices the lot from engine state.
- Posting reconciles the ticket net against the actual cash movement
  (`settlementCashReconciliation`, :1988-2007) and fails closed
  (`SETTLEMENT_RECONCILIATION_FAILED`) on a variance.
- `persistElevatorSettlement`
  ([[src/farmbench/engine/elevator.ts#persistElevatorSettlement]],
  elevator.ts:1243-1251) returns `replayed: true` instead of writing a second row,
  and the settlement consumes the lot.

## State effect (source-derived)

Resubmitting the same lot/day/work-order ticket with a changed amount is
refused before pricing; a different ticket id cannot resurrect a consumed lot.
A caller price is not authoritative.

## Verdict

Effective. Runtime not re-probed.

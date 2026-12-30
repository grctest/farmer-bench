# Gate 9 — Settled and durable

**Status: Met (source-verified).** Lot transfer, handling fees, freight, receivables and NAV post once; the
deterministic receipt id and elevator ticket id make replay idempotent.

## Exactly-once inventory and money

- `haulReceiptLotId(orderId) = 'L-<order.id>-ELEV'`; `hasHaulReceipt` short-circuits the second of the two scheduler
  completion hooks (field-operation and crop-work-order) in the same tick. No second fee, ticket or lot.
- Handling fee: `haulHandlingFeeCents` posts one `storage`/`cash` pair per completion.
- Freight: posted once at booking (`marketing`/`cash`), not at completion.
- Elevator settlement replay: `elevatorSettlementTicketId({lotId, yearIndex, day, workOrderId})` +
  `(state.elevator?.settlements ?? [])` check; a retry naming the lot or echoing `ticketId` returns
  `ALREADY_SETTLED` before any price or inventory read. Partial settlements add `-Q<bu>-N<n>` so a repeated partial
  cannot double-post.
- `persistElevatorSettlement` (`elevator.ts`) writes the ticket row.
- Delivery booking is consumed at booking time (`haul_load` maps the `scheduled` quantity down) and the completion
  path removes any residual matching booking, so a delivered load is not later charged as a missed window.
- Missing-window penalty is posted once and the booking removed (`applyDeliveryWindowMisses`).

## Ledger and NAV

- `postLedgerEntry` appends double-entry rows to `state.ledger`; `accountBalanceCents(ledger, 'cash')` recomputes
  `finance.cashCents` in the same return object.
- NAV: `computeNav`/`forcedLiquidationNav` (`src/farmbench/engine/scoring.ts`) count `machinery` at 0.75 × resale and
  `inventory` at lot value; `settledLotPriceCents` writes the settled ticket value back into the sold lot before
  posting, so the cash and inventory bases reconcile.
- `scoreFarmRun` uses `terminalNavCents` with the holding basis for `completed` and forced for any other outcome.

## Durability across snapshots and year rollover

- `FarmState` canonical JSON covers `machinery.machines[]`, `inventory[]`, `ledger`, `elevator`, `scheduled[]`,
  `extendedSystems`; all the haul-truck state listed in gate 5 is part of it.
- No engine pass clears wear, repair debt, lot provenance, wet holding, receivables or buyer standing at a year
  boundary (see gate 5).
- `elevator.settlements` is not truncated by a year change, so a cross-year retry still hits `ALREADY_SETTLED`.

## Notable non-durable / unrouted items

- `trailerBeds.cleanoutHistory` (bounded 24) would persist but is never populated (F-02).
- `waste.spills` haul entries would persist but are never written (F-01).

Evidence class: **source-verified**.

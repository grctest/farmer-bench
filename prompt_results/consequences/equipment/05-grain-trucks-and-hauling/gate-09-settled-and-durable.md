# Gate 9 - Settled and durable

Run identity: seed 1, standard (`realism_v1`), full observability, baseline,
standard difficulty, pragmatist, 365 days. Opening scenario `standard`. No runtime probe.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `settle_elevator`, `haul_load`, `repair_machine`, `sell_machine` |
| Registration/availability predicate | phases `M/A/E` |
| Handler | `.../logistics.ts#settleElevator`; `.../machinery-repair.ts#repairToolEntries` |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry`; `src/farmbench/engine/elevator.ts#persistElevatorSettlement` |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` dual completion hooks (field-operation and crop work-order) both reach `applyHaulWorkOrder` |
| Persisted state | ledger journal, elevator settlements, inventory, machine stamps, scheduled bookings |
| Observation/alert | `ALREADY_SETTLED`; `SETTLEMENT_RECONCILIATION_FAILED`; ticket lines |
| Recovery action | retry returns the recorded ticket id; no second post |
| Buyer/disposal gate | settlement record is the durable refusal/receipt authority |
| Ledger/NAV settlement | every posting balances through `postLedgerEntry`; NAV is recomputed from the same state |
| Exact source symbol | `src/farmbench/engine/crop-haul.ts#hasHaulReceipt`, `#haulReceiptLotId`; `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`, `#persistElevatorSettlement`, `#settlementCashReconciliation`; `src/farmbench/engine/ledger.ts#repairLedgerOnceKey` |
| Evidence class | source-verified |

## Once-only proofs

- Received-lot id is deterministic `L-<order.id>-ELEV`, and `hasHaulReceipt`
  short-circuits before any inventory, ticket or fee write. Both completion hooks
  call the same function, so a dual hook cannot mint a second receipt.
- Elevator ticket id is `SETTLE-<workOrderId>-<year>-<day>-<lotId>`; a retry
  naming the lot or echoing the returned `ticketId` matches the persisted
  settlement and returns `ALREADY_SETTLED` before lot lookup or ledger posting.
- The settlement ticket's net is reconciled to the cash actually posted
  (`settlementCashReconciliation`); a variance returns
  `SETTLEMENT_RECONCILIATION_FAILED` with unchanged state instead of crediting an
  unverified amount.
- Repair and fire cash post behind once keys (`repairLedgerOnceKey`, `machine-fire-loss:<event>`).
- Dryer batches post fuel and the commercial fee behind `dryerBatchOnceKey`.
- Ledger postings are balanced by `postLedgerEntry`; NAV re-prices the same persisted
  state, so an elevator settlement cannot double-count cash and inventory.
- Year boundary: receipt/settlement ids include the crop year/day and all ledger
  and settlement records persist in state; no rollover clears them.

## Durability defect

`applyHaulWorkOrder` removes a delivery booking matching destination and
hauled bushels (`src/farmbench/engine/crop-haul.ts`, `deliveryBookingIndex`).
`haul_load` already consumed the booking when the order was created, so on a
farm with two equal same-day bookings this completion can silently cancel the
other one - a scheduled-state mutation that is not keyed to the order that
completed (F-05-07).

## Verdict

**Pass with one finding.** Money, lots and tickets post once and survive replay
and rollover; the delivery-booking removal is the one non-idempotent side effect.

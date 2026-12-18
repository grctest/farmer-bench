# Gate 9 — Settled and durable

**Verdict: Fully functional** at the source level (no runtime replay was performed).

Every dry-bean cash movement I traced posts through the single double-entry ledger, and each settlement path I traced carries an idempotency key or consumes its lot exactly once. Persisted state is content-hashed and re-verified on read, and nothing in the year rollover resets lots, stands, history, batches, receivables or liabilities.

| Field | Evidence |
|---|---|
| Public tool/action and schema | Work-order lifecycle (`start_work_order`/`activate_work_order`/`end_phase`), `manage_storage`, sale tools. |
| Registration/availability predicate | `availableToolsForState`; dispatcher guards in `src/farmbench/runner/dispatcher.ts#invokeToolCore`. |
| Handler | Scheduler, storage, market, elevator and coop handlers. |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/drying.ts#recordFinishedDryingBatch`; `src/farmbench/engine/elevator.ts#persistElevatorSettlement`. |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `src/farmbench/engine/market-system.ts#createMarketSystem`. |
| Persisted state | `ledger`, `finance.cashCents`, `inventory`, `dryingBatches`, `elevator.settlements`, `scheduled`, `workOrders`, `field.fieldHistory`. |
| Observation/alert | Ledger/report reads (`get_balance_sheet`, `get_cash_flow_statement`), `get_nav_breakdown`. |
| Recovery action | Retry is idempotent; disputed tickets reconcile or fail closed (`SETTLEMENT_RECONCILIATION_FAILED`). |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV settlement | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav`. |
| Evidence class | source-verified. |

## Once-only and durability checks

| Item | Guard | Proof |
|---|---|---|
| Seed / input expense | Posted once when a queued order first binds | `src/farmbench/engine/scheduler/index.ts#runScheduler` (lat.md/scheduler.md) |
| Fuel and wear | Posted by the scheduler pass | `#postWorkOrderCosts` |
| Drying fee and fuel | `dryerBatchFeeOnceKey` / `dryerBatchOnceKey` | `src/farmbench/tools/registry/storage.ts#dryBatch` |
| Night dryer batch | Same batch once keys | `src/farmbench/engine/automation-effects.ts#autoGrainDrying` |
| Haul receipt lot | Deterministic `L-<order.id>-ELEV` id | `src/farmbench/engine/crop-haul.ts#haulReceiptLotId`, `#hasHaulReceipt` |
| Elevator payout | Ticket id from lot/year/day/work order; persisted row dedupe; cash reconciliation | `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`, `#persistElevatorSettlement`, `#settlementCashReconciliation` |
| Sale | Lot consumed by `consumeInventoryQuantity` | `src/farmbench/engine/markets.ts#sellSpotLot` |
| Harvest summary | `fieldId:cropId:yearIndex` idempotency | `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary` |
| Storage/heating loss | **No once key**; posted from the Night pass amount | `src/farmbench/engine/market-system.ts#postMarketRealizedLoss` |
| Snapshot/replay | Content-hashed snapshots re-verified on read; catalog hash pinned on restore | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `src/farmbench/engine/facade.ts#restoreRun` |
| Year rollover | No reset of the persisted items listed in Gate 5 | `src/farmbench/engine/clock.ts#advancePhase` |

## Notes

- `postMarketRealizedLoss` relies on the Night pass running once per clock and on deterministic replay from the same snapshot rather than a ledger once key. I found no duplicate caller, but this is the weakest durability link and is labelled as such rather than proven by replay.
- No snapshot round-trip, replay or 730-day run was executed; durability is source-derived from the hash/verify and idempotency code above.

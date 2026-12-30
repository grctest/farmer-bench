# Gate 9 — Settled and durable

**Verdict: Fully functional.**

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | Every mutating tool in the machinery/shop/scheduler/auction surface; Night completion hooks. |
| Registration / availability predicate | Codes returned on completion (`ALREADY_SETTLED`, `ALREADY_CONTAINED`, `DUPLICATE_MACHINE`, `MAINTENANCE_ALREADY_SCHEDULED`, `MACHINE_IN_USE`) gate replays. |
| Handler | All money moves through `postLedgerEntry` (one entry per action with a descriptive reason); state machines carry id/job keys. |
| Engine mutation | `repairMachine`, `completeRepairJob`, `settleMachineSpills`, `settleMachineFireCleanup`, `auctionSettlement`, `applyFieldOperationCompletion`. |
| Scheduler / Night caller | `advanceWorkOrder`/`completeWorkOrder` fire once per order tick; `completeReadyRepairs`; `advanceIncidentsNight` cleanup once-key. |
| Persisted state | `ledger.entries`, `finance.cashCents`, `repairJobRecord.complete`, `spill.contained/paid`, cleanup `onceKey`, work-order status, `machine.resaleValueCents`. |
| Observation / alert | `get_financial_report` / `get_upkeep` show ledger; `get_work_orders` shows completion; `get_machinery_status` shows `readyTick`. |
| Recovery action | Duplicate calls return an idempotent code without re-charging. |
| Buyer / disposal gate | `sell_machine` uses the same persisted condition after settlement. |
| Ledger / NAV settlement | See below. |
| Exact symbols | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/shop.ts#completeRepairJob`; `src/farmbench/engine/machinery-system.ts#settleMachineSpills`; `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup`; `src/farmbench/engine/scoring.ts#computeNav`. |
| Evidence class | source-verified. |

## Durability proof (source-derived)

| Quantity | Posting | Replay protection |
|---|---|---|
| Fuel (work draw + yard refuel) | `fuel` debit / `inventory` credit; supplier refuel posts cash and a due-dated payable | tank clamp and lot FIFO; each draw is a state transition on `fuelTankL` |
| Repair / parts | `repairs` + `parts` debit (yard half-labour + stocked part) | job record `complete` + `NOT_READY` |
| Service | single Night `postLedgerEntry` inside `runScheduledMaintenance` | `maintenanceScheduled` cleared on completion; `MAINTENANCE_ALREADY_SCHEDULED` |
| Cleaning | debits `clean` account 2500 c + labour pay | stamp `lastCleanoutDay` per machine-day |
| Spill cleanup | `3600 + 15 L` + containment quote 2800 c | `onceKey` on the spill record |
| Fire cleanup | 4500 c | `settleMachineFireCleanup` onceKey |
| Auction / sale | one ledger entry, `equipment` credit capped by ledger balance, gain/loss to disposal accounts | machine removed from `state.machinery.machines` in the same reducer |
| Soil / compaction | persisted in `FieldState` (not ledger), survives snapshots | recomputed from `applyFieldOperationCompletion`, not re-posted |

No path in this audit posts machinery fuel, repair, wear or soil effects on a
second completion hook or on reflection replay.

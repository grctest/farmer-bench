# Stage 5 — Booking

The agent books a delivery, hauls the load and expects grain to move toward a payable elevator ticket with freight charged. **Partly ready:** booking mutates `state.scheduled`, freight is a real balanced ledger posting, and the haul work order is bound with an enabling tool — but the work order is not activated inside `haul_load`, so grain reaches the elevator lot only after a separate `activate_work_order` call.

## What works

- `schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:721-798`) appends a `kind:'delivery'` scheduled item on success (`:781-795`) and returns `SLOT_FULL` with `nextAvailableDay` on overbooking.
- `haul_load` (`logistics.ts:516-718`) verifies a covering booking (`:581-599`), consumes it (`:615-639`), binds a `haul_grain` work order via `createOperationWorkOrder` (`:640-650`) and posts `marketing` debit / `cash` credit for freight (`:658-674`), recomputing `finance.cashCents` (`:675-684`). It returns `dest`, `bookingDest`, `freightCents`, `queueWaitHours`, `enablingTool:'activate_work_order'` and the ranked offers (`:685-714`).
- `applyHaulWorkOrder` (`src/farmbench/engine/crop-haul.ts:24-110`) is the live completion path (called from `src/farmbench/engine/crop-completion.ts:1400` and `crop-operations.ts:1008`); it decrements the source lot, mints an `L-…-ELEV` lot with `buyerId` (`:93`), increments `elevator.tickets` (`:102-104`) and posts the 3¢/bu storage handling fee (`:39-50`). [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- **F-04:** `haul_load` binds but does not activate the `haul_grain` work order; `enablingTool:'activate_work_order'` (`logistics.ts:697`) is advisory. An agent that stops after `haul_load` sees freight debited but no payable elevator lot, and `settle_elevator` returns `NOT_AT_ELEVATOR` (`logistics.ts:841-850`). [[lat.md/tool-domains#Work-order tools]]
- The no-lot branch of `settle_elevator` (`:811-821`) still accepts `quantityBu`/`priceCentsPerBu`, returns `{settlementCents, calculator:true}` and leaves state untouched (F-03).

## How to fix

1. Auto-activate the bound haul work order when scheduler capacity allows, or expose a single `book_and_haul` tool that carries the exact `activate_work_order` arguments; at minimum echo the activation arguments in `haul_load.data`.
2. Change the no-lot calculator to `PREVIEW_ONLY` with no `settlementCents` label that implies cash moved, and add a test that it leaves `finance.cashCents` and the ledger unchanged.

## Evidence

Source-verified: `logistics.ts:516-718,721-798,811-821,841-850`; `crop-haul.ts:24-110`; `crop-completion.ts:1400`; `crop-operations.ts:1008`. Fixed-seed probe unavailable (F-09). [[lat.md/marketing-channels#Elevator and freight]]

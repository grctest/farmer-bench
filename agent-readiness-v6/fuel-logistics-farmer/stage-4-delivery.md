# Stage 4 — Delivery (fuel-logistics farmer)

## Stage verdict

**Functional.** Next-morning scheduling, prepaid expense posting, pending-capacity accounting, morning delivery, inventory lot creation and duplicate-delivery protection are all live.

## Scope

Next-morning `fuel_delivery` scheduling, prepaid expense posting, pending-capacity accounting, morning delivery, lot creation and duplicate protection; pump premium versus delivery cost and stockout delay.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `refuel` M/A/E with yard branch scheduling; no separate delivery tool | source-verified |
| Provider schema / aliases | Litres/source/grade only; delivery day fixed to next morning | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery` uses `nextMorning`, `uniqueNoticeId` for delivery and lot ids, and posts `fuel_expense`/`prepaid_expenses` | source-verified |
| Engine mutation | `src/farmbench/engine/machinery-system.ts#deliverDueFuel:535-600` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/machinery-system.ts#createMachinerySystem:153` calls `deliverDueFuel` on morning | source-verified |
| Persisted state / invariants | `scheduled` item kind `fuel_delivery` with `inventoryLotId`, prepaid expense balance, inventory lot; `assertStateInvariants` | source-verified |
| Observation | `FUEL_DELIVERED` notice; pending litres through `pendingFuelLitres` | source-verified |
| Ledger / NAV / scoring | Prepaid debit at schedule, `inventory` debit / `prepaid_expenses` credit at delivery, once; `scoreFarmRun` reads inventory/prepaid | source-verified |

## Positive path

A yard shortfall schedules a prepaid delivery due next morning with a unique lot id; the morning pass credits the inventory lot, clears prepaid once and emits a notice. A second call before delivery sees the pending litres in the capacity check.

## Negative / guard path

If a lot with the scheduled `inventoryLotId` already exists, `deliverDueFuel` only removes the scheduled item and posts nothing, preventing duplicate conversion. Invalid/missing scheduled fields are skipped.

## Citations

`src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery`, `src/farmbench/engine/machinery-system.ts#deliverDueFuel`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/core/ids.ts#uniqueNoticeId`, `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- F-82-4 — Low — no `deliveryDay` argument; `nextMorning` always picks day+1, limiting timing against fieldwork windows.

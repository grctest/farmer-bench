# Gate 2 — Immediate and stateful

**Status: Met (source-verified).** Every accepted haul path mutates persisted state in the same call, and every
refusal returns the pre-call state unchanged.

## Public tool / schema / availability

| Tool | Action | Phase | Availability predicate |
|---|---|---|---|
| `schedule_delivery` | `schedule_delivery` | M/A/E | always registered; requires a receiving slot in the current phase (`deliveryWithinHours`) |
| `haul_load` | `haul` | M/A/E | same-day `delivery` booking, freight cash, capable truck, operator |
| `settle_elevator` | `settle_elevator` | M/A/E | hauled lot present (`storageStructureId === 'elevator'`) |
| `activate_work_order` / `cancel_work_order` / `pause_work_order` / `resume_work_order` | lifecycle | M/A/E | order exists, machine + operator qualified |
| `repair_machine`, `refuel`, `calibrate_equipment`, `schedule_maintenance`, `lay_up_machine` | machinery | M/A/E or E | machine exists |
| `buy_machine`, `sell_machine`, `list_machine_auction`, `settle_machine_auction` | machinery | M/A/E | machine / listing exists |
| `manage_storage` (`dry_batch`, `aerate`, `bait`) | storage | M/A/E | lot / structure exists |

Registration: `logisticsToolEntries` (`src/farmbench/tools/registry/logistics.ts`), `machineryToolEntries`,
`repairToolEntries`, `auctionToolEntries` (`src/farmbench/tools/registry/machinery*.ts`),
`storageToolEntries` (`src/farmbench/tools/registry/storage.ts`), assembled by `TOOL_REGISTRY`
(`src/farmbench/tools/registry.ts`).

## First persisted mutation per path

| Path | Immediate persisted effect | Engine symbol | Evidence |
|---|---|---|---|
| Book a delivery slot | `scheduled[]` gains a `delivery` item (`dueDay`, `dueYearIndex`, `productId`=canonical dest, `quantity`) + farm slot reservation | `withFarmSlotReservation` (`registry/logistics.ts`) | source-verified |
| Book a haul | new `workOrders[]` (`operation: 'haul'`, `effectData.kind: 'haul_grain'`), `scheduled[]` delivery qty reduced, `ledger` freight debit `marketing` / credit `cash`, `finance.cashCents` recomputed | `createOperationWorkOrder`, `postLedgerEntry` (`ledger.ts`) | source-verified |
| Haul completion | source lot `quantity` reduced, received lot `L-<order.id>-ELEV` added (`storageStructureId: ELEVATOR_RECEIVING_STRUCTURE_ID`), handling fee `storage` debit / `cash` credit, `elevator.tickets += 1`, trailer-bed stamp (if registered), shortage/partial/carryover/pest notices | `applyHaulWorkOrder` (`crop-haul.ts`) | source-verified |
| Elevator settlement | received lot removed/shrunk, `elevator.settlements` gains a ticket, harvest-quality truth applied, cash credited, drying/shrink/grade/mycotoxin dockage charged | `settle_elevator` (`registry/logistics.ts`), `persistElevatorSettlement` (`elevator.ts`) | source-verified |
| Truck breakdown | machine `condition` reduced, `outOfService: true`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, optional `spill` record, dependent order paused | `createMachinerySystem` (`machinery-system.ts`), `applyMachineWear`, `recordMachineSpill` | source-verified |
| Truck fire | `condition` reduced by `MACHINE_FIRE_LOSS_BY_SEVERITY`, `outOfService`, `readyTick`, once-keyed `losses`/`cash` posting | `rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireLoss` | source-verified |
| Fuel draw | `fuelTankL` reduced (never below 5 L reserve); dry tank pauses the order | `fuelBurnAgainstReserve` (`machinery.ts`), `createMachinerySystem` | source-verified |
| Calibration | `calibrationDays[kind]` stamped, `calibrationHistory` | `calibrateToolEntry` (`registry/machinery-logistics.ts`) | source-verified |
| Repair | `condition` restored, `outOfService` cleared at `readyTick`, `repairResumeWorkOrderIds` resumed | `repairMachine`, `createMachinerySystem` completion pass, `completeRepairJob` (`shop.ts`) | source-verified |
| Sale | machine removed from `machinery.machines`, `cash` credited proceeds, `equipment` credited book value, gain/loss posted | `sell_machine`, `sellMachine`, `auctionSettlement` (`machinery.ts`) | source-verified |

## Guards that return state unchanged

- `haulLoadGate` refusals (`PAYLOAD_EXCEEDED`, `SPRING_FROST_AXLE_LIMIT`, `GVW_BREACH`,
  `NO_CAPABLE_EQUIPMENT`) return before `createOperationWorkOrder` — no order, no freight, no booking consumption.
- A rejected activation after `createOperationWorkOrder` returns `result.state` with the booking unconsumed
  (`haul_load` activation branch).
- `slots` (`SLOT_REQUIRED`, `SLOT_FULL`, `OUT_OF_HOURS`) return before any ledger write.
- `applyHaulWorkOrder` is idempotent on `L-<order.id>-ELEV` (`hasHaulReceipt`); a repeat returns state unchanged.

## Scheduler / Night callers

- Scheduler dispatch: `createSchedulerSystem` (`src/farmbench/engine/scheduler/index.ts`) derives capacity
  (`capacityResourcesForState`) and applies `haulComplianceVerdict` at dispatch.
- Night: `createMachinerySystem` runs wear, breakdown, fire, spill settlement, fuel notices, calibration
  consequences and service/maintenance completion.
- Night: `advanceIncidentsNight` (`emergency-response.ts`) settles `settleMachineFireCleanupsAtNight`.
- Night: `createMarketSystem` advances `advanceWetHoldingClocks` and grades aging.

## Ledger and NAV

- Handling fee: `haulHandlingFeeCents(hauledBushels)` → `storage` debit / `cash` credit, once per order.
- Freight: `freightCostCents(distanceKm, truckLoads)` → `marketing` debit / `cash` credit at booking.
- Truck value: `computeNav` values `machinery` at a 0.75 haircut of `resaleValueCents`
  (`src/farmbench/engine/scoring.ts`, `NAV_BUCKET_BASES.machinery = 'basis'`); `resaleValueCents` is recomputed by
  `withRecomputedResale` on every condition write, so fire/breakdown reduce NAV in the same tick.

Evidence class: **source-verified**.

# Stage 2 — Capability and compatibility

Persona: seed `farmer-bench-audit-ftw-37`, `standard`, opening `standard`, 365 days / 1460 ticks. Runtime not re-probed.

## Evidence matrix

| Claim | Class | Symbol / location | Gate |
|---|---|---|---|
| Diesel is the only accepted yard fuel grade | source-verified | `tools/registry/machinery-logistics.ts#refuelToolEntry:185`, grade gate `206-213` | Exposed/Effective |
| Refuel quantity is caller-supplied but **paid**, not free | source-verified | `machinery-logistics.ts:195-197`, `#scheduleFuelDelivery:531-610` | Effective |
| Yard diesel stock lives in inventory lots, not the structure | source-verified | `machinery-logistics.ts#yardDieselLitres:479-485`; `scenario.ts#INVENTORY:111-118` | Effective/Settled |
| `machineFuelBurnL` debits a **per-machine** `fuelTankL` | source-verified | `engine/machinery.ts#machineFuelBurnL:971`; `engine/machinery-system.ts:192-202`, `253-258` | Effective |
| Stock-water gate reads `water_system.condition` only in the handler | source-verified | `tools/livestock/registry-livestock.ts#waterLivestock:1005-1032` | Effective |
| No engine tick reads `water_system` | source-verified | grep: only `scenario.ts:94`, `registry-livestock.ts:1017,1234` | Effective |
| Cross-entity misuse (tank→water, water→fuel) has no dedicated rejection code | source-verified | no handler cross-checks `structure.id` for fuel; `waterLivestock` checks only its own id | Observable |

## Full trace

- **Public tool/action + exact schema.** `refuel` (`domain: machinery`, `action: refuel`, `phase: M/A/E`), schema keys `machineId`/`machine_id`, `litres` (safe integer > 0), `source: yard|pump`, `grade: summer|winter` (`input-schema-fallbacks.json#refuel`). `manage_livestock`/`manage_water` (`domain: livestock`, `action: manage|water`), keys `herdId`, `mode`/`waterAction`, `quantityL`, `heated`, `costCents`, `feeCents`, `tMinC`.
- **Registration / availability predicate.** `TOOL_REGISTRY` (`tools/registry.ts:380`); machinery group assembled at `registry/machinery.ts:1506`; livestock group at `registry.ts:179`. `availableToolsForState` (`registry.ts:498`) hides `manage_livestock` unless `hasDomain(state,'livestock')` (`livestock.ts:17-18`). `protect_flood_assets` is operations domain.
- **Handler.** `refuelToolEntry.invoke` (`machinery-logistics.ts:192-471`): pump source charges `fill × (dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L)` (`:261-263`); yard source consumes diesel lots (`:369-372`), schedules shortfall (`:425-434`). `waterLivestock` (`registry-livestock.ts:1005-1304`) gates on condition > 0 then fills `herd.waterReserveL`.
- **Engine mutation.** `refuelTank` (`machinery.ts:318-324`) clamps to capacity; machine `fuelTankL` written at `machinery-logistics.ts:291-304` / `:377-395`. Burn in `machinery-system.ts:192-258` uses `fuelBurnAgainstReserve` (`machinery.ts:912-932`). No mutation of `fuel_tank.condition` or `capacity` by any fuel action.
- **Scheduler / Night caller.** `deliverDueFuel` runs at machinery-system start (`machinery-system.ts:154`, `createMachinerySystem:144`), morning only. `structuresWearNight` runs at Night.
- **Persisted state + invariants.** `machine.fuelTankL` bounded by `invariants-foundation.ts#assertMachineState:315-321`; diesel lots are plain inventory with no capacity invariant; `StructureState` has no tank-level field.
- **Observation / alert.** Real fuel readouts: `get_machinery_status` (`registry/machinery.ts:260-275`). Phantom readout: `buildObservation.fuel` (`observe.ts:127-145`) reads nonexistent `machine.fuelL`, `machine.reserveL`, `state.yardDieselL` → all zero and `lowReserveCount` equals machine count. Water observation: `observe-views.ts:1635-1654` (frozen fraction/heater effective).
- **Ledger / NAV settlement.** Pump: `fuel_expense`/`cash` (`machinery-logistics.ts:274-290`). Yard: `fuel_expense`/`inventory` (`:399-415`). Delivery: `prepaid_expenses`/`cash` (`#scheduleFuelDelivery:563-575`), inventory lot mint at receipt (`machinery-system.ts:567-597`).
- **Evidence class.** `source-verified` throughout; `committed-artifact` for catalog diesel row (`catalog/data/products/fuel.json`, 118¢/L).

## Stage verdict

**Partially functional.** Diesel-only grade and paid refuel are live. The advertised single 2000 L tank is not the entity that supplies burn or receives deliveries: burn debits a per-machine `fuelTankL`, and yard stock is inventory lots (`FTW-11`). The water system's condition is read only by the watering handler, never by the herd tick (`FTW-03`), and observation of fuel is phantom (`FTW-01`).

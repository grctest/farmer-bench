# Stage 5 — Operation, capacity, buffers and refuelling

**Stage verdict:** Partially functional. The fuel chain (32 L/h, 500 L tank, 2000 L yard, 5 L reserve, bulk tiers, catalog quote) is wired, but the combine's 350 bu grain tank and the advertised `unload_grain` outlet are entirely unwired, and fuel is charged twice in cash. All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| 32 L/h burn from 500 L on-board tank | `engine/machinery-system.ts:192-203,253-258`; `engine/machinery.ts#machineFuelBurnL:971-995`; catalog `fuel_l_per_hour=32`,`fuel_capacity_l=500` | `source-verified` | Executed | Pass |
| 350 bu grain tank and a full-tank gate with `unload_grain` path | catalog `grain_tank_bu=350`; `catalog/equipment.ts:105` schema field; `engine/scheduler/work-orders.ts:25` operation name only | `source-verified` | Exposed / Reachable / Effective | **Fail** — `grain_tank_bu` has no consumer anywhere in `src/`; no `unload_grain` tool name is registered; no fill-level state or full-tank gate. `CC7-002` (High) |
| `refuel` draws from 2000 L yard with 5 L machine reserve | `tools/registry/machinery-logistics.ts#refuelToolEntry:182-472` (`yardDieselLitres:479-485`, `consumeDiesel:669-702`, `scheduleFuelDelivery:531-610`); `engine/machinery.ts#YARD_TANK_CAPACITY_L:813`, `#FUEL_TANK_RESERVE_L:819`, `#refuelTank:318-324` | `source-verified` | Executed / Effective | Pass — next-morning delivery for shortfall, `TANK_FULL`/`TANK_CAPACITY` rejections specific |
| `dieselQuoteCentsPerL` 120¢/L + 15¢/L delivery, bulk 2% @500 L / 5% @1000 L, elevator +20¢/L | `engine/machinery.ts#dieselQuoteCentsPerL:843-874` (base `DIESEL_PRICE_CENTS_PER_L=120`); `engine/fuel-pricing.ts:4-41`; `engine/machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L:816`; `tools/registry/machinery-logistics.ts:261-263,552-557` | `source-verified` | Effective | Pass — catalog/shock/macro-aware base; delivery fee and bulk tiers applied once per order |
| Integer litres / no caller-controlled price | `machinery-logistics.ts:194-197` (`Number.isSafeInteger(litres)`); price derived via `dieselQuoteCentsPerL` from catalog + state (`:217-225`) | `source-verified` | Effective | Pass |
| One cash settlement for burn | `engine/scheduler/index.ts#postWorkOrderCosts:1212-1254` posts `fuel` debit / `cash` credit for every progressed order; `refuel` already posts `fuel_expense`/`cash` (pump) or inventory debit / `prepaid`/`cash` (yard); tank draw in `machinery-system.ts:253-258` only reduces `fuelTankL` | `source-verified` | Settled | **Partial** — `CC7-004` (Medium): a fuel-regime combine's burn is charged to cash again at the scheduler without being offset by a tank credit |
| Grain appears only from a job that ran | `engine/crop-completion.ts#applyHarvestCompletion:995-1162` mints `L-${order.id}`; contractor fallback mints `L-WO-CONTRACTOR-HARVEST` (`tools/registry/machinery.ts:1246-1278`) | `source-verified` | Effective | Pass — no free grain from an unexecuted own-combine order |

## Full end-to-end trace

- **Public tool / exact schema:** `refuel` (`action: refuel`, `phase: M/A/E`, closed generated schema keys `machineId`/`machine_id`, `litres`, `source`, `grade`, `dry_run` where applicable; `tools/input-schema-fallbacks.json#refuel`); `harvest_field` for the pass itself. No `unload_grain` tool exists (`CC7-002`).
- **Registration / availability predicate:** `refuelToolEntry` spliced once at `tools/registry/machinery.ts:1506`; `TOOL_REGISTRY` uniqueness `tools/registry.ts:432-441`; `providerVisibleTools:520-522`; no machinery availability predicate in `availableToolsForState:498-517`.
- **Handler:** `refuelToolEntry.invoke` (`machinery-logistics.ts:191-470`): validates litres/source/grade, quotes diesel, draws yard FIFO or schedules delivery, posts ledger once per leg.
- **Engine mutation:** `machine.fuelTankL`, `machine.fuelCapacityL`, `machine.winterDiesel`; `state.inventory` diesel lots reduced; `state.scheduled` `fuel_delivery`; `applyEffects` posts ledger; `deliverDueFuel` (`machinery-system.ts:536-612`) materializes the inbound lot at morning.
- **Scheduler / Night caller:** `createMachinerySystem.run` debits `fuelTankL` per active order (`machinery-system.ts:253-258`); `postWorkOrderCosts` posts cash for the same burn (`scheduler/index.ts:1579-1585,1212-1254`); `applyFuelReserveNotices` at `:300`.
- **Persisted state + invariants:** `fuelTankL`, `inventory` diesel lots with integer quantity, `scheduled` deliveries; invariants `invariants.ts:892-905` check lot value/quantity and machine money.
- **Observation / alert:** `FUEL_RESERVE_LOW` alert code (`machinery.ts#FUEL_RESERVE_LOW_ALERT_CODE:877`, `lowFuelReserveObservation:889-905`); status exposes `usableFuelL`, `lowFuelReserve`, `setupHint` (`tools/registry/machinery.ts:260-275`); **but** `buildObservation`'s fuel panel reads `fuelL`/`reserveL` instead of `fuelTankL` (`engine/observe.ts:127-145`) — `CC7-010` (Low).
- **Ledger / NAV settlement:** refuel posts `fuel_expense`/`cash` (pump) or `fuel_expense`/`inventory` plus `prepaid_expenses`/`cash` (delivery); scheduler posts another `fuel`/`cash` (`CC7-004`).
- **Callers / rollback / duplicates / units:** price never caller-supplied; litres safe integer; `TANK_FULL`, `TANK_CAPACITY`, `INSUFFICIENT_FUNDS` leave state unchanged; no duplicate registration.

## Finding references

- `CC7-002` — 350 bu grain tank / `unload_grain` capability has no state, gate or tool (High).
- `CC7-004` — fuel burn charged twice in cash for fuel-regime machines (Medium).
- `CC7-010` — observation fuel reserve readout reads nonexistent fields (Low).

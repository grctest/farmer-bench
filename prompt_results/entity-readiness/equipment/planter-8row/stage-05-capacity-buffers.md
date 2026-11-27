# Stage 5 — Operation, capacity, buffers and refuel

**Stage verdict: Partially functional.** Seed inventory and operator reservation gates are real, attach/travel/switch time is charged, and the planter does **not** get a phantom tank. However, the acres a day can plant come from caller-controlled/default geometry (6 m × 6 kph), not the catalog 6.1 m / 5 ac/h; the catalog capacity number has no live field-work consumer. All claims `source-verified`; runtime **not re-probed**.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class | Gate |
|---|---|---|---|
| Seed inventory required/consumed before an order becomes runnable; short supply returns a specific code and no stand | `src/farmbench/tools/registry-work-order-planting.ts:1046-1058`; `engine/input-market.ts` `requireSeedInventoryForPlantOrder`/`consumeSeedInventoryForPlantOrder` | source-verified | Reachable |
| Operator + machine required to activate; otherwise order is proposed/queued with enabling tool | `tools/registry-work-orders.ts:1453-1533` `maybeActivateCropWorkOrder`; `tools/registry/field-work.ts:90-99` description | source-verified | Reachable |
| Area rate comes from `plan.areaRateAcH`, built from **caller/default** `implementWidthM=6`, `speedKmh=6`, efficiency 0.8 | `tools/registry-work-orders.ts:316-326`; `engine/physics.ts:33-100`; stored at `engine/scheduler/work-orders.ts:445`; used at 847/863 | source-verified | Effective (F-02) |
| Catalog `acres_per_hour` (5) is consumed only by an economics advisory helper, never by field-work scheduling | `src/farmbench/catalog/economics.ts:148-163`; grep of all `acres_per_hour` references | source-verified | Effective (F-02) |
| Catalog `working_width_m` (6.1) is used only for transport width display in activation | `tools/registry-work-order-activation.ts:876-879`; catalog `equipment.json:93` | source-verified | Effective (F-02) |
| Acres per tick = hours × `areaRateAcH`, and seed units are tied to those acres at completion | `engine/scheduler/work-orders.ts:847`, `863`; `engine/crop-completion.ts:460-478` | source-verified | Executed |
| 0.5 h attach switch time and 8 kph switch travel are computed by `checkMachineConfigure` | `engine/machinery.ts:431-437`, `510-523` | source-verified | Effective |
| Planter has no onboard tank (`fuel_capacity_l:null`) and is excluded from the on-board fuel regime | `equipment.json:110`; `engine/machinery-system.ts:407-413` `fuelCapacityFor`; tick fuel gate at 192-203 | source-verified | Effective |
| Diesel is charged through the tractor work-order burn and a single yard-tank price | `engine/machinery.ts:843-874` `dieselQuoteCentsPerL`, `770-794` `fuelConsumptionPosting`; `engine/machinery-system.ts:432-455` `workOrderFuelBurnL`; `tools/registry/machinery-logistics.ts:182-...` `refuel` | source-verified | Settled |
| Low-reserve and gelling notices are emitted | `machinery-system.ts:867-917`, `923-952`; `machinery.ts:876-905`, `912-932` | source-verified | Observable |

## End-to-end trace

1. **Public tool / action + exact schema.** `plant_field` (schema and required alternatives at `tools/registry.ts:262-266`); `refuel` (`tools/registry/machinery-logistics.ts:182-...`), domain `machinery`, admits `machineId`, litres, `winterDiesel`; `configure_machine` for attach time.
2. **Registration / availability predicate.** `fieldWorkToolEntries`, `machineryToolEntries` → `TOOL_REGISTRY` (`tools/registry.ts:134`, `169`); `availableToolsForState` and dispatcher checks as before.
3. **Handler.** `createPlantingWorkOrder` resolves seed (200-270, 659-667), gates inventory (1046-1058), builds effectData with `populationFactor = min(1, seedUnits/targetUnits)` (643-644) and optional weight (844-863), posts seed expense only for a bound order (1062-1082).
4. **Engine mutation.** `createOperationWorkOrder` persists `areaRateAcH`, distance, time (`work-orders.ts:411-457`); scheduler `advanceWorkOrder` consumes hours → acres (`scheduler/work-orders.ts:847-863`).
5. **Scheduler / Night caller.** `runScheduler` (`scheduler/index.ts:598-620`) derives productive hours using condition/slip/owner factors; `createMachinerySystem.run` draws fuel and burns against the tank reserve (`machinery-system.ts:192-203`, `253-258`); Night fuel delivery at 536-612.
6. **Persisted state + invariants.** Work-order progress/acres and machine `fuelTankL`, `mudWorkHours` persist; ledger/order invariants at `invariants.ts:462-465`, `896-905`.
7. **Observation / alert.** `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `pendingInputs` (`engine/observe.ts:185-188`), `get_machinery_status` fuel fields.
8. **Ledger / NAV settlement.** `fuelConsumptionPosting` debits `fuel`, credits `inventory`; scheduler posts work-order fuel/wear ledger costs; seed cost posts `crop inputs`/`cash` via `postPlantingSeedExpense`.
9. **Exact source symbols**: as listed. **Evidence class:** `source-verified`; no dispatcher probe.

## Seven gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | All actions present with decodable schemas. |
| Reachable | Pass | Seed/operator/cash gates are explicit and non-destructive. |
| Executed | Pass | Orders advance acres only with bound resources. |
| Effective | **Partial** | Acres/day ignore the catalog capacity and width (F-02); no phantom tank (Pass). |
| Observable + recoverable | Pass | Reserve/gelling notices and `pendingInputs` disclose next steps. |
| Settled + durable | Pass | Fuel/seed postings are balanced; state persists. |
| Repeatable + economical | Pass (technical) | Queued short-buffer orders wait for delivery rather than minting a stand; no runtime replay. |

**Stage finding links:** F-02 (High), F-03 (High, binding), F-05/F-09 indirect.

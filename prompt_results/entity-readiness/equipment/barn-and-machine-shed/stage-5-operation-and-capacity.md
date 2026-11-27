# Stage 5 — Operation and capacity

**Verdict: Partially functional.** Work orders bind qualified resources and queue when busy via the shared scheduler, and lay-up is idempotent within a year. But the two structures impose no operational capacity: barn square footage never appears in a stocking gate, shed square footage is never consumed by lay-up, and laying a machine up does not remove it from field availability.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `move_herd`, `create_housing`, `lay_up_machine`, scheduler tools registered once. |
| Reachable | Pass | No hidden state; machines must exist (UNKNOWN_MACHINE), herds must exist (UNKNOWN_ID). |
| Executed | Pass | Scheduler binds/queues; dispatcher idempotency prevents duplicate claims. |
| Effective | Fail | Barn/shed capacity is advisory metadata; `laidUp` is ignored by capacity and work-order binding. |
| Observable + recoverable | Partial | Overstock returns HOUSING_FULL with reduced capacity; lay-up returns ALREADY_LAID_UP. |
| Settled + durable | Pass | Flags and herds persist; no minted condition. |
| Repeatable + economical | Partial | LAY_UP cost posts once/year; but no draw-out, so the cycle is one-way. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Livestock placement refuses to exceed barn capacity | source-verified | `tools/registry/housing.ts#invokeMoveHerd:258-293`; `engine/housing.ts#checkHousingCapacity` | **Fail** — capacity is the caller-created `HousingState.capacityHead`, not barn `capacity` sq_ft (BMS-01) |
| Equipment lay-up consumes shed space and is idempotent | source-verified | `tools/registry/machinery-logistics.ts:734-743`; `engine/machinery-system.ts:1002-1004` | Partial — idempotent per year, but consumes no shed space (BMS-03) |
| Work order binding operator/contractor required and queued when busy | source-verified | `engine/scheduler/index.ts#createSchedulerSystem`; `tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; `engine/scheduler/capacity.ts#capacityResourcesForState:80` | Confirmed for crop work orders; lay-up has no work order at all |
| Lay-up removes machine from field availability | source-verified | `engine/scheduler/capacity.ts:87-102`; whole-tree `laidUp` search | **Fail** — `laidUp` is absent from capacity/work-order selection (BMS-05) |
| Drawing out restores availability without minting condition | source-verified | whole-tree tool-name search | **Fail** — no draw-out tool; flag clears only by year rollover |
| Caller cannot house more head than barn holds / store nonexistent implement | source-verified | `housing.ts:278-292`; `catalog/equipment.ts#parseEquipmentCatalog:164`; `layUpToolEntry:727-733` | Partial — housing cap is caller-supplied; lay-up validates machine id but implements are not catalog-bound to shed |

## Full trace

- **Public tool/action + exact schema.** `create_housing` / `move_herd` (`tools/registry/housing.ts`, generated schemas include `housingId`, `capacityHead`, `kind`, `herdId`, `paddockId`); `lay_up_machine` (`tools/registry/machinery-logistics.ts:708`, schema `{machineId}`); scheduler tools `create_work_order`/`activate_work_order` (`tools/registry/scheduler.ts`).
- **Registration/availability predicate.** `housingToolEntries` spread `tools/registry.ts:144`; `schedulerToolEntries` `:133`; `layUpToolEntry` via `machineryToolEntries` `tools/registry/machinery.ts:1507`. `availableToolsForState` (`tools/registry.ts:498`) filters by phase/state; no structure-capacity predicate.
- **Handler.** `invokeCreateHousing` `tools/registry/housing.ts:125-207` (capacity from `numberArg(input,'capacityHead',...)`); `invokeMoveHerd` `:223-320`; `lay_up_machine` `:721-800`.
- **Engine mutation.** `move_herd` rewrites `herd.housingId`/`housing`/`shelterKind` (`housing.ts:299-310`); `applyMachineLayUp` charges 8,500¢ and sets `laidUp` (`engine/machinery-system.ts:1012-1054`); scheduler mutates work orders via `advanceWorkOrder` (`engine/scheduler/work-orders.ts`).
- **Scheduler/Night caller.** `createSchedulerSystem` (`engine/scheduler/index.ts`) runs per tick in `runTick`; `capacityResourcesForState` (`engine/scheduler/capacity.ts:80-105`) derives slots from hands and serviceable fleet, explicitly **not** from `laidUp`; `applyMachineLayUp` runs at night.
- **Persisted state + invariants.** `state.housings`, `herd.housingId`, `MachineState.laidUp`; `assertStateInvariants` checks housing/paddock bounds and storage assignments but no structure-capacity coupling.
- **Observation/alert.** `HOUSING_FULL` result carries `capacityHead`, `nominalCapacityHead`, `failedBarns`, `assignedHead`, `requestedHead` (`tools/registry/housing.ts:283-291`); `observe-alerts.ts:937` emits `lay_up_machine` hint; `get_machine_status` reports `laidUp` (`tools/registry/machinery.ts:282-284`).
- **Ledger/NAV settlement.** Lay-up posts one `repairs`/`cash` debit; housing moves post nothing; work orders post fuel/wear through the scheduler.
- **Exact source symbols.** `tools/registry/housing.ts#invokeMoveHerd:223`, `tools/registry/machinery-logistics.ts#layUpToolEntry:705`, `engine/machinery-system.ts#applyMachineLayUp:990`, `engine/scheduler/capacity.ts#capacityResourcesForState:80`, `engine/state/invariants.ts#assertStorageAssignments:371`.
- **Evidence class.** source-verified; no runtime probe.

## Findings

- **BMS-01 (Critical)** — barn capacity does not gate stocking; 20-head loss is on the wrong entity.
- **BMS-03 (High)** — lay-up uses no shed capacity or identity.
- **BMS-05 (High)** — lay-up does not remove field availability; no draw-out path.

# Stage 1: Identity, catalog and acquisition

**Stage verdict: Partially functional.** Evidence class: **source-verified** for registry/handler/engine; **committed-artifact** for the catalog row. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | One catalog row `grain_truck_second`; `get_machinery_status`, `buy_machine`, `lease_machine`, `sell_machine` are single admitted registry entries. |
| Reachable | PASS | 10,000,000¢ opening cash covers all three prices; T1 needs no certification; 7-day lead clears the horizon. |
| Executed | PASS | `buy_machine` routes to `buyMachine` + ledger + idempotent marker. |
| Effective | PARTIAL | Cash/inventory/NAV post once, but the used-unit NAV is minted far below cash paid (TR2-USED-NAV). |
| Observable and recoverable | PASS | Status publishes per-machine id, equipmentId, price basis, sale quote, lead-time/delivery fields. |
| Settled and durable | PASS | Ledger posting + `buyMachine` + `recordPurchaseBasis` + post-invoke invariants. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; used-unit economics fail reconciliation (TR2-USED-NAV). |

## Complete trace

- **Public tool/action and schema.** `get_machinery_status` (`machinery/domain/status`, phase `*`) and `buy_machine` (`machinery/buy`, phase `M/A/E`) at `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (lines 638, 831). `buy_machine` argument vocabulary admitted via `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (lines 1367–1371), including `recommendationId` (COMMON-06 resolved).
- **Registration/availability.** `TOOL_REGISTRY` built once in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (844–905); duplicate names throw (908–917); `providerVisibleTools` (968–970) and `exportToolSchemas` (1157) expose them; `availableToolsForState` (1054) applies phase/state gates; `isAgentAdmitted` (962) rejects placeholders.
- **Handler.** `buy_machine.invoke` (machinery.ts tools, 838–1311): resolves `equipmentId` from context catalog (840–852), `machineTierAllowedFor` (853), rejects used when no used price (869–876), reads `recommendationId` (999–1045), enforces cash (1146–1156), mints the machine (1165–1249), posts equipment/cash ledger (1250–1267), calls `buyMachine(..., {cashAlreadyPosted:true})` (1268–1270), stamps idempotency marker (1271–1280).
- **Engine mutation.** `src/farmbench/engine/equipment-acquisition.ts#buyMachine` (48–75) appends the machine to `state.machinery.machines`, debits cash only when `cashAlreadyPosted !== true`, and calls `recordPurchaseBasis`. `leaseMachineCostCents` (102–107) = monthly × months. `sellMachine` (78–99) filters by exact `machineId`.
- **Scheduler/Night caller.** Not a tick-loop action; acquisition is handler-driven. A new unit gets `leadTimeDays: 7` and `availableYearIndex/Day` (machinery.ts tools 1229–1237); `src/farmbench/engine/machinery.ts#machineDelivered` (710–718) gates binding until arrival; `applyDeliveryNotices` fires at Night (`machinery-system.ts`, 686–688).
- **Persisted state/invariants.** `MachineState` keyed by `machineId`; `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`, 127) checks machine→structure refs (799), work-order→machine refs (934–940), duplicate ids (1363) and machine money bounds (1568–1574); dispatcher calls it on post-invoke state (`src/farmbench/runner/dispatcher.ts`, 1618–1625).
- **Observation/alert.** `get_machinery_status` returns `equipmentCatalog[]` (673–690) including `grain_truck_second` with its prices, lead time and capabilities, and `machines[]` (691–822) with `catalogResaleAnchorCents` read from `starting_fleet` (809–812) — null for the second truck because it is not in the opening fleet.
- **Ledger/NAV settlement.** One `equipment debit / cash credit` posting (machinery.ts tools 1250–1267); `recordPurchaseBasis` stores cost; NAV machinery bucket sums `resaleValueCents` over every machine (`src/farmbench/engine/scoring.ts`, 780–784).
- **Exact source symbols.** `src/farmbench/catalog/data/equipment.json#machines[grain_truck_second]`, `#starting_fleet`; `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (191–224), `#validateMachine` (227–259); `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `#duplicateEquipmentAcquisition`, `#deliveredCalibrationDays`; `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`, `#realisticResaleValueCents`.

## Entity-specific checks

- `parseEquipmentCatalog` rejects duplicate IDs (199–201) and `duplicateEquipmentAcquisition` refuses a second unit of the *same* `equipmentId` (593–600). Because `grain_truck_second ≠ grain_truck_25t`, the agent can own one of each — the two-truck configuration is reachable; a third truck is not.
- Catalog prices: new 4,500,000¢, used 2,362,500¢, lease 101,250¢/mo, lead 7 days (`equipment.json`, 291–300).
- `validateMachine` admits it: T1, `self_propelled`, no `required_power_hp`, positive working speed 80 (243–258).
- Used unit minted at condition `USED_MACHINE_CONDITION = 58` (`machinery.ts`, 654) and `engineHours: 2000`, `lastServiceEngineHours: 2000` (machinery.ts tools 1169–1171). These are handler constants, not catalog fields — see TR2-CATALOG-START-STATE.
- Used NAV at mint (source arithmetic): full basis 4,500,000 × 0.58 = 2,610,000 appraisal; `appraisalResaleCents` (`src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`, 122–137) wear = min(.6, 2000/5000)=.4, age = min(.4, 2×.05)=.1, haircut .25 → **978,750¢** NAV vs **2,362,500¢** paid (TR2-USED-NAV).

## Findings

- **TR2-USED-NAV (Medium)** — used purchase mints NAV ≈978,750¢ (≈41% of cash paid).
- **TR2-CATALOG-START-STATE (Low)** — no catalog starting condition/hours/resale for this ID; `catalogResaleAnchorCents` is null.

## Resolved since prior audit

- **COMMON-06** (recommendationId absent from closed buy_machine schema) resolved: `input-schema-fallbacks.ts#fallbackArgKeysFor` admits it (1371) and the handler reads it (`machinery.ts` tools, 999).

Back to the [pack index](README.md).

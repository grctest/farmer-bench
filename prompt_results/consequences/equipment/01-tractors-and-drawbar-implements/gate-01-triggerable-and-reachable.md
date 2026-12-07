# Gate 1 — Triggerable and reachable

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action | `create_operation_work_order` (till / transport), `configure_machine`, `calibrate_equipment`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`, `draw_machine_from_layup`, `sell_machine` |
| Schema | Configure accepts power/implement/header ids and factory options (`[[src/farmbench/engine/machinery.ts#checkMachineConfigure]]`, `[[src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS]]`). |
| Registration / availability | Tools registered in `src/farmbench/tools/registry/machinery.ts`, `machinery-configure.ts`, `machinery-repair.ts`, `machinery-logistics.ts`. Binding is gated by catalog capability + `required_power_hp` (`[[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]]`). |
| Handler | Registry entries dispatch to engine writers. |
| Engine mutation | `[[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]` Night/phase passes. |
| Scheduler/Night caller | Machinery tick system runs every phase; Night sub-passes for lay-up, cold, spill, service. |
| Persisted state | `MachineState.condition`, `engineHours`, `odometerKm`, `fuelTankL`, `calibrationDays`, `outOfService`, `readyTick`, `layUp*`, `spill`, `lastFireEventId`. |
| Observation/alert | `SERVICE_DUE`, `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW`, `FROZEN_GROUND`, `IMPLEMENT_STRUCTURAL_BREAK`, `MACHINE_FIRE`, `MACHINE_SPILL`, `MACHINE_COLD_EXPOSURE`, `MACHINE_LAY_UP_NOTICE`. |
| Recovery action | `repair_machine`, `schedule_maintenance`, `calibrate_equipment`, `refuel`, `draw_machine_from_layup`. |
| Buyer/disposal gate | `[[src/farmbench/engine/machinery.ts#machineSaleQuoteCents]]` → `[[src/farmbench/engine/machinery.ts#auctionSettlement]]` via `sell_machine`. |
| Ledger/NAV settlement | `[[src/farmbench/engine/ledger.ts#postLedgerEntry]]` for service/repair/fire/spill; NAV via `[[src/farmbench/engine/machinery.ts#realisticResaleValueCents]]`. |
| Evidence class | source-verified |

## Assessment

Reachable. Omission (never calibrate/service), delay, misuse (wrong implement,
override), contamination (bad fuel), breakdown and fire/spill all have public
entry points. `checkMachineConfigure` refuses an underpowered pair with
`IMPLEMENT_INCOMPATIBLE` before work starts (`src/farmbench/engine/machinery.ts:896-909`).

Caveat: an explicit `lay_up_machine` request is not actually the gate for the
automatic Night lay-up (`src/farmbench/engine/machinery-system.ts:2405`), so that
tool's semantic is weaker than advertised, but lay-up itself is still reachable.

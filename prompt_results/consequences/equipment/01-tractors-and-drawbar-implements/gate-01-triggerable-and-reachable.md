# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `start_work_order` (scheduler.ts, operation `till`/`transport_machine`), `activate_work_order`, `pause_work_order`, `resume_work_order`, `cancel_work_order`; `configure_machine` (machinery-configure.ts#configureMachineToolEntry); `calibrate_equipment`; `clean_implement`; `refuel`; `lay_up_machine`/`unlay_machine`/`draw_machine_from_layup`; `repair_machine`; `schedule_maintenance`; `sell_machine`; `list_machine_auction`/`settle_machine_auction` |
| Registration/availability predicate | Registered in the machinery domain; participation is gated by `availableToolsForState` (phase/domain), and binding by `machineCapabilityVerdict` (scheduler/machine-capability.ts). `till` requires a mounted tractor implement (`mountedOperation`, lines 565-589). |
| Handler | machinery tool group (`tools/registry/machinery.ts`, `machinery-configure.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `machinery-auction.ts`); scheduler verbs in `tools/registry/scheduler.ts`. |
| Engine mutation | `scheduler/work-orders.ts#advanceWorkOrder`/`#completeWorkOrder`; `crop-operations.ts#applyFieldOperationCompletion` (till branch); `machinery-system.ts#createMachinerySystem`; `machinery.ts#applyMachineWear`. |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem`; machinery Night pass in `machinery-system.ts#createMachinerySystem`. |
| Persisted state | `MachineState.condition/engineHours/odometerKm/fuelTankL/outOfService/readyTick/layUp*`, `FieldState.compaction/deepCompaction/rootingDepthCm/residueKgHa/weedSeedbank/seedbedQuality/lastTillageYearIndex/lastTillageDay`, work-order status/progress, ledger postings. |
| Observation/alert | `get_machinery_status`, `get_upkeep`; notices `MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK`, `SERVICE_DUE`, `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`, `FROZEN_GROUND`, `MACHINE_FIRE`, `MACHINE_SPILL`. |
| Recovery action | `repair_machine` (`machinery.ts#repairMachine`, quote record `machineRepairQuote`), `schedule_maintenance`, shop jobs, `calibrate_equipment`, `clean_implement`, `refuel`. |
| Buyer/disposal gate | `sell_machine` / auction (`machinery.ts#machineSaleQuoteCents`, `#auctionSettlement`); lien guard `lender.ts#lienSaleGuard`. |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav` prices machine resale. |
| Exact source symbol | `scheduler/machine-capability.ts#machineCapabilityVerdict`; `machinery-system.ts#createMachinerySystem`; `machinery.ts#applyMachineWear`; `crop-operations.ts#applyFieldOperationCompletion`. |
| Evidence class | source-verified |

**Verdict: PASS (source-verified).** Every omission (skip service, skip
calibration, work wet/frozen ground, leave machines unsheltered, force
breakdown) is reachable through a public tool, a work order or the Night pass.
No hypothetical-only trigger was relied on.

# Gate 4 — Propagating

**Verdict: Fully functional** through actual callers; the only soft spot is the
unwired custom-hire replacement booking (F-02).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `start_work_order`, `advance_work_order`, `refuel`, `hire_contractor`, `manage_shop`, `repair_machine`; Night pump. |
| Registration / availability predicate | `machineCapabilityVerdict` (scheduler/machine-capability) runs for both the power unit **and** the mounted implement; `workingMachineId` resolves the attachment. |
| Handler | `createMachinerySystem` pauses the work order on breakdown of **either** the tractor or the implement; `advanceWorkOrder` respects the paused state; `operatorQualifiedForOperation` blocks workers; `customHireWindowAvailable`/`workWindowGateForDispatch` gate the shared window. |
| Engine mutation | `outOfService` + `readyTick` on the failing unit; `WorkOrderState.status = paused_*`; `struct`/soil stamps on the field; `contractorCapacityPct` / crew-day booking on the contractor pool. |
| Scheduler / Night caller | `createSchedulerSystem` + `advanceWorkOrder` + `autoResumeDecision` (cancels after `AUTO_CANCEL_PAUSED_DAYS` or a closed window); Night fire/spill; `hire_contractor` consumes crew-days. |
| Persisted state | Paused `WorkOrderState`, `machineId`/`attachmentId` bindings retained on weather/breakdown pause, `outOfService`, `readyTick`, `FieldState`, `contractorCapacityPct`. |
| Observation / alert | `get_work_orders` (paused status/reason), `get_machinery_status` (`outOfService`, `readyTick`, `repairResumeWorkOrderIds`), `get_notices` (`MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK`), `manage_shop` alerts. |
| Recovery action | `repair_machine` (dealer/yard), `manage_shop` parts + `complete_repair_job`, `resume_work_order`; `hire_contractor` for cover. |
| Buyer / disposal gate | A paused order holds the machine (`MACHINE_IN_USE` on `sell_machine`) until cancelled/resumed; `cancel_work_order` frees it. |
| Ledger / NAV settlement | `postLedgerEntry` on repair, parts, hire; machine `resaleValueCents` falls with condition. |
| Exact symbols | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; `src/farmbench/engine/machinery-system.ts#workingMachineId`; `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`; `src/farmbench/engine/contractor-capacity.ts#bookContractor`. |
| Evidence class | source-verified. |

## Propagation paths proven from source

1. **Tractor ↔ implement**: the work order binds a `machineId` (tractor) and an
   `attachmentId`; `workingMachineId` returns the implement; a breakdown on
   either pauses the order and gates both records.
2. **Order → field**: the same order carries `fieldId`; completion writes soil
   stamps; a paused order leaves the field untouched (so a missed window ages).
3. **Order → worker**: `operatorQualifiedForOperation` checks fatigue, shift cap,
   specialty skill (`SPECIALTY_FOR_OPERATION` includes `till`/`transport_machine`
   → `machine_operator`) and availability; a pause frees the operator on
   weather/zone pauses, keeps on operator pauses.
4. **Order → contractor pool**: `hire_contractor` debits the weekly crew-day pool
   and `contractorCapacityPct`; `customHireWindowAvailable` is the same window
   check, but the **booking** helper (`bookCustomHireReplacement`) has no caller.
5. **Machine → fuel/stock**: a breakdown spills up to 50 L (`MACHINE_SPILL_MAX_L`)
   into `MachineState.spill` with spread share and a contamination notice; the
   filled tractor is drained at `/` per hour; refuel consumes the shared yard
   lot FIFO.

# Gate 01 — Triggerable and reachable

A public care, milk, service, harvest or Night path can genuinely skip the action; advisory task lists alone do not count.

## Trace tuple

- **Public tool/action and schema**: `husbandry_task`, `manage_dairy`, `manage_storage`, scheduler tools (`pause_work_order`/`resume_work_order`), `collect_waste`, `repair_machine`, `plant_field`/harvest tools.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]], [[src/farmbench/tools/registry.ts#availableToolsForState]].
- **Handler**: per-domain registry handlers under `src/farmbench/tools/registry/`.
- **Engine mutation**: care ledger, missed-milking counter, work-order status, machine hours, waste state, wellbeing.
- **Scheduler/Night caller**: `scheduler`, `livestock`, `machinery`, `labor`, `agronomy` slots in [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]].
- **Persisted state**: `HerdState.care`, `HerdState.missedMilkings`, `WorkOrderState.status`, `MachineState.engineHours`, `WasteState`, `OwnerWellbeingState`.
- **Observation/alert**: [[src/farmbench/engine/observe-alerts.ts#namedDeadlines]], herd/reserve/machine notices.
- **Recovery action**: the omitted chore/service itself.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]], [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]], [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbol**: [[src/farmbench/engine/tick.ts#runTick]].
- **Evidence class**: source-verified.

## Assessment

Every audited omission is reachable by simply not calling a registered tool: care (`husbandry_task`), milking (`manage_dairy` collect), service (`repair_machine`), harvest/planting (work-order tools), waste (`collect_waste`). The Night path performs the aging, so an omission always has a caller. No gate-1 finding.

**Result: PASS.**

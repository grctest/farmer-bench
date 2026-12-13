# Gate 07 — Recoverable at real cost

Each break in the chain is reachable, priced once and bounded; residual damage remains.

## Trace tuple

- **Public tool/action and schema**: `husbandry_task`, `manage_storage` (dry), `repair_machine`, water-right purchase/`repair_burst_pipe`, spill containment, neighbour remediation, `hire_crew`/delegation.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: registry handlers.
- **Engine mutation**: treatment records, dried grade, machine condition/service stamp, burst repair, standing improvement.
- **Scheduler/Night caller**: n/a for the paid action.
- **Persisted state**: `HerdState.treatments`, `InventoryLotState.heatDamageApplied`, `MachineState.lastServiceEngineHours`, `FieldState` burst repair, `NeighbourState.standing`.
- **Observation/alert**: recovery notice.
- **Recovery action**: the tool.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Exact source symbols**: [[src/farmbench/engine/livestock-health.ts#recordTreatment]], [[src/farmbench/engine/drying.ts#dryGrainLot]], [[src/farmbench/engine/water-rights.ts#clearBurstFromField]] (repair path, `repair_burst_pipe`), [[src/farmbench/engine/community.ts#recordDriftComplaint]] (remediation counter).
- **Evidence class**: source-verified.

## Assessment

- Treatment costs cash and keeps a withdrawal record that still gates sale after health recovers.
- Drying costs a rate per bushel and stamps `heatDamageApplied`; a repeat is idempotent.
- Repair costs parts/labour and does not rewind engine hours.
- Burst repair clears the field burst but the lost water/soil effect already applied remains.
- Standing recovers only through bounded community actions, not by deleting the complaint history.

The exactly-once care caveat (audit 02 F2) applies to the care break but does not create a free chain break here.

**Result: PASS.**

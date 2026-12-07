# Gate 2 — Immediate and stateful

**Verdict: pass.**

The first effect of work or neglect is a persisted `MachineState` mutation, not a
notice-only projection.

| Field | Trace |
|---|---|
| Public tool/action and schema | Any work order bound to a machine; `repair_machine`; `schedule_maintenance` |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | `src/farmbench/engine/machinery.ts#applyMachineWear` (condition down, engineHours up, mudWorkHours/weatherWearDeltaPct), `#fuelBurnAgainstReserve` (fuelTankL down); breakdown branch writes `outOfService: true`, `readyTick`, `partsStatus`, `workshopJobId` (`machinery-system.ts` lines ~495-513) |
| Scheduler/Night caller | `createMachinerySystem` reads `order.lastProgressHours` from the just-progressed order and maps machines |
| Persisted state | `condition`, `engineHours`, `odometerKm`, `fuelTankL`, `outOfService`, `readyTick`, `coldStartRiskPct`, `appliedWearMultiplier` |
| Observation/alert | `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`, `IMPLEMENT_STRUCTURAL_BREAK` |
| Recovery action | `repair_machine`, `schedule_maintenance`, `lay_up_machine` |
| Buyer/disposal gate | resale value recomputed in the same write by `withRecomputedResale` |
| Ledger/NAV settlement | wear itself posts no cash; resale/NAV moves through `realisticResaleValueCents` |
| Exact source symbol | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#withRecomputedResale`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Evidence class | source-verified |

Notes: wear is capped at 5 condition points per tick (`applyMachineWear`), so a
single tick is bounded; a breakdown additionally writes downtime and parts
status immediately.

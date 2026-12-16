# Stage 4 - Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Cold start / lay-up / fuel gates are shared | `scheduler/machine-capability.ts` returns `COLD_START_REFUSED`/`MACHINE_LAID_UP`/`FUEL_EMPTY` (prompt note; `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`) | source-verified |
| Service interval gates | `MACHINE_SERVICE_INTERVAL_HOURS`, `applyMachineWear`, `machineGrounded` (`src/farmbench/engine/machinery.ts`) | source-verified |
| No separate machine_operator band | four role bands only (`labour.json`) | source-verified |

## Trace

- Tool: machine work order
- Mutation: engine hours, condition, fuel
- Symbols: `machineCapabilityVerdict`, `COLD_START_UPSET_PCT`
- Class: source-verified

## Assessment

Partial: gates are live, but the specialty has no own wage band and the operator's specialty is not on `WorkerState` (MOP-A2).

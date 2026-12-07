# Stage 1 - Orientation

Does the agent see crew hours, truck slots and the per-phase overhead reserve before placing orders?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_action_capacity` payload. |
| Reachable | Yes | Scheduler domain, phase `'*'` (`tools/registry/scheduler.ts`, 192-197). |
| Executed | Yes | Provider loop can call it each phase. |
| Effective | Yes | Values are derived from live state. |
| Observable | Yes | `crewHours`, `availableCrewHours`, `overheadReserveHours`, `overheadReserveHoursPerDay`, `crew`, `machines`, `trucks`, `schedulableCrew`, `schedulableMachines` (263-296). |
| Settled/durable | N/A | Read-only. |
| Repeatable | Yes | Deterministic. |

## Trace

- **Tool/schema:** `get_action_capacity`.
- **Registration/availability:** scheduler domain, `'*'`.
- **Handler:** inline `invoke` (`scheduler.ts`, 198-335).
- **Engine mutation:** none.
- **Scheduler/Night caller:** shares `resolveOverheadReserveHours` with dispatch (`engine/scheduler/index.ts`, 758).
- **Observation/alert:** also `pausedOrders`, `resumeTelemetry`, `ownerStatus`.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/tools/registry/scheduler.ts#get_action_capacity`.
- **Evidence class:** source-verified.

## Result

Functional. The report exposes both the daily reserve and the phase-adjusted reserve, plus crew hours after the reserve, so the agent can see the binding number before ordering.

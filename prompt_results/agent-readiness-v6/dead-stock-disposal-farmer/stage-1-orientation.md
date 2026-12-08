# Stage 1 - Orientation

Are deaths, undisposed stock, severity, deadline clocks and enabling tools visible through `get_herd_status`, `get_observation`, `get_waste_status` and `manage_predation action=status`?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_waste_status` is registered (`src/farmbench/tools/registry/operations.ts:67`); `manage_predation` lives in `src/farmbench/tools/registry/predation.ts#predationToolEntries`. |
| Reachable | Pass | Read-only status actions. |
| Executed | Pass | `buildObservation` publishes a `disposal` slice with `deadlineHours`, `daysSinceDeath` and `enablingTool` (`src/farmbench/engine/observe-views.ts:1083-1096`). |
| Effective | Pass | Deadline hours derive from `deadStockDeadlineHours(severity)` (`observe-views.ts:1095`). |
| Observable/recoverable | Partial | Predation alerts name `manage_predation action=dispose` (`src/farmbench/engine/predation.ts:921-923`), but the disposal slice's `disposed` flag is derived from the newest death plus any later dispose task (`observe-views.ts:1083-1086`), so it misstates partial disposal - see NEW-03. |
| Settled/durable | Pass | Reads only. |
| Repeatable | Pass | Pure reads. |

## Trace

- Public tool/action: `get_herd_status`, `get_observation`, `get_waste_status`, `manage_predation action=status`.
- Registration/availability: predation entries and operations read group.
- Handler: observation views / predation status.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: herd `movements`, `care.recentTasks`.
- Observation/alert: disposal slice and predation deadline alerts.
- Ledger/NAV: none.
- Source symbols: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours`.
- Evidence class: source-verified.

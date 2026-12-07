# Stage 1 — Orientation

Public reads used before booking: `get_field_status`, `get_machinery_status`,
`get_action_capacity`, `get_work_orders` (all phase `*`).

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `fieldWorkToolEntries` `src/farmbench/tools/registry/field-work.ts`; machinery entries `src/farmbench/tools/registry/machinery.ts` |
| Reachable | Pass | source-verified | opening `standard diversified farm` seeds fields/machinery; reads have no phase lock (`phase: '*'`) |
| Executed | Pass | source-verified | read-only handlers project persisted stand/machine/order state |
| Effective | Pass | source-verified | `buildObservation` `src/farmbench/engine/observe.ts` |
| Observable | Pass | source-verified | status tools publish condition, settings and pending orders |
| Settled/durable | Pass | source-verified | reads do not mutate; `assertStateInvariants` `src/farmbench/engine/state/invariants.ts` |
| Repeatable | Pass | source-verified | pure reads |

## Trace

- Tool/schema: read tools carry generated per-tool schemas; no caller-supplied
  values become truth.
- Registration/availability: `TOOL_REGISTRY` `src/farmbench/tools/registry.ts`;
  `availableToolsForState` gates by phase/domain only.
- Handler: read handlers in `src/farmbench/tools/registry/observability.ts`
  and `src/farmbench/tools/registry/machinery.ts`.
- Engine mutation: none (read-only).
- Scheduler/Night caller: none.
- Persisted state/invariants: reads `FarmState` fields; no writes.
- Observation/alert: `workWindowAlerts` `src/farmbench/engine/work-windows.ts:374`
  surfaces timing alerts.
- Ledger/NAV: none.
- Source symbols: `src/farmbench/engine/observe.ts#buildObservation`.

Stage verdict: **fully functional** as an orientation surface.

# Stage 1 — Orientation

`get_elevator_matrix` (`*`), `get_storage_status` (`*`), `get_field_status` (`*`), `get_inventory` (`*`), `get_profit_levers` (`*`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `logistics.ts:799`; `observability.ts:228`; `observability.ts:460`; inventory + `get_profit_levers` (`profit-levers.ts:21`) |
| Reachable | pass | all `phase: '*'`, read-only |
| Executed | pass | real handlers |
| Effective | pass | matrix returns lot moisture/grade, buyer alternatives, net revenue, queue state, freight and next enabling tools |
| Observable/recoverable | pass | `enablingTool` fields in related alerts |
| Settled/durable | n/a | read-only |
| Repeatable/economical | n/a | read-only |

## Trace

- Tool/schema: five read tools.
- Registration/availability: no gating predicate.
- Handler: `logisticsToolEntries` / `observabilityToolEntries` / `profit-levers`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: reads inventory, market, scheduled deliveries.
- Observation/alert: matrix + storage status.
- Ledger/NAV: none.
- Source symbols: `getElevatorMatrix` `logistics.ts:796`.
- Evidence class: source-verified.

Verdict: **Fully functional** (source-verified).

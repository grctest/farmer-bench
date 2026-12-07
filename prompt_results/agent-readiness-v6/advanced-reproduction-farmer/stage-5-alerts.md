# Stage 5 - Alerts

Do pending/overdue AI alerts, enabling follow-ups, failure recovery and status persistence work?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `advancedReproductionAlerts` is exported (`src/farmbench/engine/advanced-reproduction.ts:484`). |
| Reachable | Pass | Consumed by the status tool's `pending` count (`src/farmbench/tools/registry/advanced-reproduction.ts:108`). |
| Executed | Pass | Every incomplete protocol yields an alert (`engine/advanced-reproduction.ts:506-524`). |
| Effective | Pass | Severity rises to `high` when `now > due` (`:518-519`). |
| Observable/recoverable | Pass | `enablingTool: get_advanced_reproduction_status`; a failed AI completes the record, so the herd can rebook. |
| Settled/durable | Pass | Alerts derive from persisted protocol records. |
| Repeatable | Pass | Recomputed each read. |

## Trace

- Public tool/action: `get_advanced_reproduction_status`.
- Registration/availability: advanced-reproduction entries.
- Handler: status invoke.
- Engine mutation: none.
- Scheduler/Night caller: resolution on Night.
- Persisted state/invariants: `protocols[].completed`.
- Observation/alert: `repro:${protocol.id}` alert.
- Ledger/NAV: none.
- Source symbols: `#advancedReproductionAlerts`.
- Evidence class: source-verified.

## Notes

The alert is only a count in the status tool's `pending` field; the full alert objects are not returned to the agent by the tool. The message text points at the status tool, which is a reasonable recovery path but does not name `schedule_sync_protocol` for rebooking.

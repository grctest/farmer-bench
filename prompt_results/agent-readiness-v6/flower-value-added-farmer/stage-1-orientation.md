# Stage 1 — Orientation

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `get_value_added_status`, `get_postharvest_status`, `get_observation`, `get_profit_levers`, `get_upcoming_obligations`; can the agent see raw/finished lots, line ids, daily capacity, shelf life, spoilage, prices and the next enabling tool?

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `get_value_added_status` registered in `src/farmbench/tools/registry/value-added-processing.ts:153-208` | source-verified |
| Reachable | Yes | phase `'*'`, read-only, provider-visible via `TOOL_REGISTRY` | source-verified |
| Executed | Yes | handler returns lines, batches, profiles and finished lots with engine price | source-verified |
| Effective | Yes | each finished lot reports `salePriceCentsPerKg` and `expectedRevenueCents` (`value-added-processing.ts:171-183`) | source-verified |
| Observable/recoverable | Partially | spoiled lots expose `enablingTool: dispose_expired_finished_good`; packaging state is not shown (see stage 5) | source-verified |
| Settled/durable | n/a (read) | read-only | source-verified |
| Repeatable/economical | Yes | pure read | source-verified |

## Stage trace

- Tool/schema: `get_value_added_status`; postharvest and observation reads are separate tools.
- Registration/availability: `src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `availableToolsForState`.
- Handler: `value-added-processing.ts:161-206`.
- Engine mutation: none.
- Scheduler/Night: n/a.
- Persisted state/invariants: `extendedSystems.valueAdded.lines/batches`, inventory lots; `assertValueAddedState` (`src/farmbench/engine/state/invariants-extra.ts:846`).
- Observation/alert: `valueAddedAlerts` (`src/farmbench/engine/observe-alerts.ts:1965`), `postharvestAlerts` (line 2049).
- Ledger/NAV: reports engine prices only.

## Notes

The agent can discover line kinds from `PROCESSING_LINES` in the status payload and see remaining capacity indirectly through batch records. It cannot see the `packaged` flag of existing batches, which is a gap recorded at stage 5.

**Result: functional.**

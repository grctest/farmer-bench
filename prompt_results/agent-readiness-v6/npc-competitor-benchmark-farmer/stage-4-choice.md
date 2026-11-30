# Stage 4 — Choice

**Verdict:** Fully functional. When a shared slot is taken, the agent gets a specific `SLOT_FULL` rejection and a named, state-derived next available day rather than a permanent block.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Slot-full with alternative | `src/farmbench/tools/registry/logistics.ts:1235-1254` | source-verified | pass |
| Shop-up to 8 days | `logistics.ts:1237-1250` | source-verified | pass |
| Enabling read tool | `get_elevator_slots` (`foundation.ts:168`) | source-verified | pass |
| Report-only alerts | `src/farmbench/engine/observe-alerts.ts:1934-1939` | source-verified | pass |

## Complete trace

- **Exposed:** enabling read tools provider-visible.
- **Reachable:** alternative offered from the same catalog/state capacity.
- **Executed:** booking retries on the next day within 8-day lookahead.
- **Effective:** agent can route around contention without hidden state.
- **Observable/recoverable:** specific code, next day and alerts with enabling tool.
- **Settled/durable:** no destructive mutation on rejection.
- **Repeatable/economical:** repeat attempts target different days.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `shareArenaCapacity` (live caller at `advanced-systems.ts:2053`), `DAILY_RETURN_BPS` (two tables), `competitorQueueBuForDay`. Historical stage analysis above is retained.

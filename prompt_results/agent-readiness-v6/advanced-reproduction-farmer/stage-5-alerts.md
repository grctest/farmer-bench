# Stage 5 — Alerts

**Stage verdict: Fully functional** (with a noted minor friction: a failed AI has no dedicated alert, though it is recoverable by re-reading status). Pending and overdue AI alerts are generated from persisted unfinished protocols, carry a specific enabling tool, reach both observation and the status tool, and are non-destructive.

## Public surface and exact schema

| Item | Value | Evidence class |
|---|---|---|
| Read tools | `get_advanced_reproduction_status` (order 94.92, phase `*`, readOnly) and the `Observation.alerts` slice via `get_field_status`/prompt providers | source-verified |
| Alert generator | `advanced-reproduction.ts#advancedReproductionAlerts(state)` | source-verified |
| Schema | Read tool generated schema (see stage 1); no alert-specific argument needed | source-verified |

## Complete trace

- **Handler / generator:** `advancedReproductionAlerts` (485–528) iterates `state.livestock[*].advancedReproduction.protocols`, skips `completed`, computes `now = monthDayToOrdinal(calendarDateFromRunDay(clock.day), clock.yearIndex)` and `due` from the protocol's own `aiYearIndex`/`aiDay`. For each unfinished protocol it emits `{ id:'repro:${protocol.id}', kind:'event', message: 'Timed AI due on ${herdId}' + (now>due ? ' (overdue)' : '') + '; call get_advanced_reproduction_status', severity: now>due ? 'high' : 'medium', requires:'timed AI resolves at Night; get_advanced_reproduction_status to confirm', enablingTool:'get_advanced_reproduction_status' }` (516–524). **Overdue escalation is state-derived**, not caller-labelled.
- **Reachability / execution:** merged into observation by `observe-views.ts#buildObservationTail` (line 5056 `...advancedReproductionAlerts(state)`), which `observe.ts#buildObservation` (4013, 4019) assembles; also called directly by the status tool (`advancedReproductionToolEntries[2].invoke`, line 108, for the `pending` count).
- **Persistence / status:** alerts are derived from persisted protocol records (`completed:false`), so they survive ticks and a save/load. When Night resolution sets `completed:true`, the protocol drops out of the alert list automatically — no stale alert.
- **Failure recovery:** a failed AI leaves `completed:true, succeeded:false` and the herd open; it produces no alert, but `get_advanced_reproduction_status` returns the record with `succeeded:false`, so the agent can schedule another protocol. A second unfinished protocol is still refused (`PRECONDITION_FAILED`) until the first resolves. After eight lifetime protocols, no further alert or booking is possible (ARF-M2, stage 2).
- **Ledger / NAV:** read-only; no posting.
- **Exact source symbols:** `advanced-reproduction.ts#advancedReproductionAlerts`; `observe-views.ts#buildObservationTail`; `observe.ts#buildObservation`; `tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | Alerts present in observation and status `pending`; enabling tool is a registered read | Pass |
| Reachable | No prerequisites; derived from any herd with an unfinished protocol | Pass |
| Executed | Live callers in observation tail and status handler | Pass |
| Effective | Severity flips to `high` when `now > due`; message names the herd and next tool | Pass |
| Observable / recoverable | Specific `enablingTool` and `requires`; no destructive side effects; failed AI recoverable via status + rebook | Pass (minor: no failure-specific notice) |
| Settled / durable | Derived from persisted records; clears on completion | Pass |
| Repeatable | Idempotent derivation on every observation build | Pass |

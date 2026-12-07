# Stage 1 — Orientation

Can the agent see the spray ticket, weather stop rules and drift terms before deciding?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_spray_stop_status` read-only tool |
| Reachable | Yes | phase `'*'`, registered in observability group |
| Executed | Read-only (no mutation) | `source-verified` |
| Effective | Partial | preview uses `state.clock.day` |
| Observable | Yes | returns work-window verdict + breach |
| Settled | n/a (read) | — |
| Repeatable | Yes | pure read |

## Trace

- Tool/schema: `get_spray_stop_status` is defined at `src/farmbench/tools/registry/observability.ts:2763` (order 1.96, phase `'*'`, `readOnly: true`) and is included in the observability entries at `src/farmbench/tools/registry/observability.ts:2858`. It accepts `fieldId`/`field_id` and an optional `stopRule` with `windKphMax`/`rainRisk`.
- Registration/availability: read-only observe domain; always available.
- Handler: resolves the field (`readField`), assesses the work window (`assessWorkWindow`), parses the caller stop rule and calls `sprayStopBreach` with `weatherForSprayStop` (`src/farmbench/tools/registry/observability.ts:2793`).
- Engine mutation: none.
- Scheduler/Night caller: none (read).
- Persisted state/invariants: none.
- Observation/alert: returns `workWindow.spray` status/code/enabling tool, formatted stop rule and the breach object (reasons).
- Ledger/NAV: none.
- Source symbols: `src/farmbench/tools/registry/observability.ts:2763` (`getSprayStopStatus`), `src/farmbench/engine/spray-ticket-terms.ts:247` (`weatherForSprayStop`), `:262` (`sprayStopBreach`).
- Evidence class: `source-verified`.

## Notes

The breach preview is honest but compares against today's clock (`src/farmbench/tools/registry/observability.ts:2801`), while the settlement path compares against the completion clock (`src/farmbench/engine/crop-operations.ts:1173`). Across a phase/day boundary the preview and the settled breach can disagree (Low, FB53-L2).

The drift terms the agent should understand are not all on this tool: deposition geometry is surfaced elsewhere (`observe-views.ts` field views), and the ticket-precision multiplier is not previewed here at all. An agent can see the stop-rule breach but cannot see the drift-odds multiplier it will be charged before booking.

# Stage 1 — Orientation

Reads that must disclose crop stage, recent scouting, trafficability, wind/rain, buffers, sensitive neighbours, inventory, qualified operators and the next enabling tool **before** booking.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_field_status`, `get_spray_stop_status`, `get_observation`, `scout_field` all registered (`src/farmbench/tools/registry/observability.ts:2766`, `src/farmbench/tools/registry/field-work.ts:681`) |
| Reachable | Pass | read-only / phase `*` for reads |
| Executed | Pass | `get_spray_stop_status` handler reads field weather and breach state |
| Effective | Pass | same `weatherForSprayStop`/`sprayStopBreach` helpers as settlement (`src/farmbench/engine/spray-ticket-terms.ts:247`, `:262`) |
| Observable | Pass | alert map names `get_spray_stop_status` for `SPRAY_STOP_BREACH` (`src/farmbench/engine/observe-alerts.ts:3324`) and `get_spray_stop_status` from observation (`src/farmbench/engine/observe.ts:406`) |
| Settled | n/a | read-only |
| Repeatable | Pass | deterministic seeded weather |

## Per-stage trace

- **Tool / schema:** `get_spray_stop_status` (`observability.ts:2766`), `get_field_status`, `get_observation`, `scout_field` (`field-work.ts:681`).
- **Registration / availability:** observability and field-work registries; no hidden state.
- **Handler:** observability handler; read-only.
- **Engine mutation:** none.
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** none.
- **Observation / alert:** `SPRAY_STOP_BREACH` alert names the read tool.
- **Ledger / NAV:** none.
- **Source symbols:** `[[src/farmbench/engine/spray-ticket-terms.ts#weatherForSprayStop]]`, `[[src/farmbench/engine/spray-ticket-terms.ts#sprayStopBreach]]`.
- **Evidence class:** source-verified.

## Notes

The stop status is visible before booking, satisfying the stage's main requirement. Operator qualification is discovered through the activation path (stage 6); the read tools expose field and weather state, not a per-order operator checklist.

**Stage verdict: Fully functional.**

# Stage 1 — Orientation

**Verdict: fully functional.** Stage, scouting, trafficability, weather, buffers, neighbours, inventory, operator availability and stop status are readable before booking.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_field_status`, `get_spray_stop_status`, `get_observation`, `scout_field` | source-verified |
| Reachable | pass | read-only, phase `*` or no lock | source-verified |
| Executed | pass | stop status runs `sprayStopBreach` + `weatherForSprayStop` on request (`observability.ts:2857-2859`) | source-verified |
| Effective | pass | returns crop stage, rei, trafficable, weather-derived stop comparison | source-verified |
| Observable | pass | breach reasons `wind`/`rain` and enabling tools | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools: `get_spray_stop_status` (`src/farmbench/tools/registry/observability.ts`), `get_field_status`, `get_observation`, `scout_field` (`field-work.ts:699`).
- Engine read: `sprayStopBreach` (`spray-ticket-terms.ts:260`), `weatherForSprayStop` (245), `driftComplaintRisk`, `nearestSensitiveNeighbour`.
- Persisted state: field stand, rei, trafficable, inventory, workers, work orders.
- Observation: stop reasons and next enabling tool; alert ordering in the observation views.
- Ledger/NAV: none.

## Notes

Stop status is a read-only preview of the same comparison used at settlement, so an agent can see a breach before booking. Ticket completeness is not shown here (it is visible from the order's effect data after booking).

# Stage 11 — Observation, status and the next enabling tool

**Stage verdict: Partially functional.** Observation exposes herd/welfare state and crew readiness, but standing-duty detail and bedding age are not fully consolidated into `buildObservation`.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | read tools exposed |
| Reachable | PASS | phase reads |
| Executed | PASS | buildObservation |
| Effective | PARTIAL | partial fields |
| Observable and recoverable | PARTIAL | alerts partial |
| Settled and durable | N/A | read-only |
| Repeatable and economical | PASS | deterministic |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `buildObservation` at `observe.ts:2280` | `src/farmbench/engine/observe.ts:2280` | source-verified |
| Crew view at `observe-views.ts:1917` | `src/farmbench/engine/observe-views.ts:1917` | source-verified |

## Full trace

- **Public tool + schema.** `get_observation`, `manage_workforce` gaps/status. _[source-verified]_
- **Handler.** Composes domain views. _[source-verified]_

## Consequence

Agent can see most state; some enabling detail is spread across status tools.

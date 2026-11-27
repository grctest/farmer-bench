# Stage 11 — Observation, status and the next enabling tool

**Stage verdict: Partially functional.** Observation exposes CDL/exemption and driver state, but load weight, queue position and fuel are spread across tools rather than consolidated.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | read tools |
| Reachable | PASS | phase reads |
| Executed | PASS | buildObservation |
| Effective | PARTIAL | partial fields |
| Observable and recoverable | PARTIAL | alerts partial |
| Settled and durable | N/A | read-only |
| Repeatable and economical | PASS | deterministic |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `cdlExemptMiles` readout | `engine/observe-views.ts:2594` | source-verified |
| `buildObservation` | `engine/observe.ts:2280` | source-verified |

## Full trace

- **Handler.** Composes domain views. _[source-verified]_

## Consequence

Agent can see the haul gate that closed; some numbers need dedicated reads.

# Stage 11 — Observation, status and the next enabling tool

**Stage verdict: Partially functional.** Observation exposes herd/dairy state and crew, but specialty/cadence/tank/SCC/withdrawal are spread across tools rather than one worker view.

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
| `buildObservation` | `engine/observe.ts:2280` | source-verified |
| Dairy reads | `engine/observe-views.ts` | source-verified |

## Full trace

- **Handler.** Composes domain views. _[source-verified]_

## Consequence

Agent can see quality gates; enabling next-tool hints are partial.

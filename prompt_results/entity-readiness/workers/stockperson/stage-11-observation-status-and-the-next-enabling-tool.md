# Stage 11 — Observation, status and the next enabling tool

**Stage verdict: Partially functional.** Observation exposes herd and crew state; stockperson specialty and diagnostic readings are spread across tools.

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
| `manage_workforce` status | `tools/registry/workforce.ts:236` | source-verified |

## Full trace

- **Handler.** Composes views. _[source-verified]_

## Consequence

Agent can see gates; enabling hints partial.

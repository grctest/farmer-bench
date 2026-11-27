# Stage 12 — Failure modes

**Stage verdict: Partially functional.** Label violation, uncalibrated over-application, drift complaint and missed REI each fail safely without minting quality or erasing cost.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | guard codes |
| Reachable | PASS | guards first |
| Executed | PASS | rollback |
| Effective | PASS | no mint |
| Observable and recoverable | PASS | codes |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | reopen |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPRAY_REQUIRED_CERTIFICATION`/`WPS` block | `engine/scheduler/index.ts:338` | source-verified |
| `CERT_EXAM_FAILED` | `engine/workforce.ts:1025` | source-verified |

## Full trace

- **Handler.** Guards return unchanged state. _[source-verified]_

## Consequence

Guard paths fail safely.

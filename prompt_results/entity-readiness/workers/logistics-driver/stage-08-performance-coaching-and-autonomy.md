# Stage 8 — Performance, coaching and autonomy

**Stage verdict: Partially functional.** Performance and review policy persist on seams and feed `workerSkillFactor`; late haul review affects the operator seam.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | perf tools |
| Reachable | PASS | authority |
| Executed | PASS | seam writes |
| Effective | PASS | skill factor |
| Observable and recoverable | PASS | read |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | night pass |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `workerPerformanceTier`/`coachWorker`/`warnWorker` | `engine/worker-performance.ts:41,132,163` | source-verified |
| haul review seam write | `engine/delegation.ts:248` | source-verified |

## Full trace

- **Handler.** Review outcome stored on operator seam. _[source-verified]_

## Consequence

Failed haul review recoverable through owner reopen.

# Stage 8 — Performance, coaching and autonomy

**Stage verdict: Partially functional.** Performance/autonomy persist on seams and feed `workerSkillFactor`; failed health review recoverable.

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
| `coachWorker`/`warnWorker`/`setAutonomyPolicy` | `engine/worker-performance.ts:132,163,191` | source-verified |
| `workerSkillFactor` | `engine/workforce.ts:1114` | source-verified |

## Full trace

- **Handler.** Scores persisted on seam. _[source-verified]_

## Consequence

No stage-specific defect.

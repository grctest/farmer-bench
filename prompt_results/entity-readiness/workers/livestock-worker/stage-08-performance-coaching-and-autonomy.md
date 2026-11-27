# Stage 8 — Performance, coaching and autonomy

**Stage verdict: Partially functional.** Performance and autonomy are live on worker seams and feed `workerSkillFactor`; failed reviews are recoverable by owner reopen.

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
| `coachWorker`/`warnWorker`/`setAutonomyPolicy` | `src/farmbench/engine/worker-performance.ts:132,163,191` | source-verified |
| `workerSkillFactor` reads performance | `src/farmbench/engine/workforce.ts:1114` | source-verified |

## Full trace

- **Public tool + schema.** `laborPerformanceToolEntries`. _[source-verified]_
- **Handler.** Scores and review policy persisted on seam. _[source-verified]_
- **Observation.** `get_worker_performance`. _[source-verified]_

## Consequence

No stage-specific defect.

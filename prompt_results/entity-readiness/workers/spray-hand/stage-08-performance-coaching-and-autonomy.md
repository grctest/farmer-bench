# Stage 8 — Performance, coaching and autonomy

**Stage verdict: Partially functional.** Performance feeds `reliabilityScoreFor`/skill progression; coaching/training raise skill measurably; a high-skill certified hand behaves differently via `workerSkillFactor`.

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
| `workerSkillFactor` fatigue/skill debit | `engine/workforce.ts:1114` | source-verified |

## Full trace

- **Handler.** Scores persisted on seam. _[source-verified]_

## Consequence

No stage-specific defect.

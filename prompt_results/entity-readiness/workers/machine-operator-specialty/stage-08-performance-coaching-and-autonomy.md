# Stage 8 — Performance, coaching and autonomy

**Stage verdict: Partially functional.** Performance feeds `reliabilityScoreFor` and skill progression; coaching raises skill; skill modulates loss/breakdown through `workerSkillFactor`.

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
| `workerPerformanceTier`/`coachWorker` | `engine/worker-performance.ts:41,132` | source-verified |
| `workerSkillFactor` | `engine/workforce.ts:1114` | source-verified |

## Full trace

- **Handler.** Scores persisted. _[source-verified]_

## Consequence

High-skill operator grades lots differently from low-skill.

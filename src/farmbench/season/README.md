# Seasons and Reports

| File                                     | Responsibility                                                                                                       |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [manager.ts](./manager.ts)               | Committed seed sets, forward-only attempts, no-reseed guards and same-seed harness replacement.                      |
| [orchestration.ts](./orchestration.ts)   | Bounded-concurrency execution of the declared model × seed matrix with attempt manifests and cost/token aggregation. |
| [manifests.ts](./manifests.ts)           | Atomic persistence and validation of season attempt manifests.                                                       |
| [reports.ts](./reports.ts)               | Leaderboard, per-model cost/token/latency, failure counts and season totals.                                         |
| [human-baseline.ts](./human-baseline.ts) | Curriculum tutorials with auto-grading and a separate human cohort report.                                           |

Provider or agent failures are recorded once, archived at the stop point and
never silently retried, reseeded or resumed. Human rows use a distinct record
kind and are never admitted to the AI leaderboard.

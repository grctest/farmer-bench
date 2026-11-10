# Seasons and Reports

| File                                     | Responsibility                                                                                                                                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [manager.ts](./manager.ts)               | Committed seed sets, forward-only attempts, no-reseed guards and same-seed harness replacement.                                                              |
| [orchestration.ts](./orchestration.ts)   | Bounded-concurrency execution of the declared model × seed matrix, auto-writing the manifest when a data directory is supplied, with cost/token aggregation. |
| [manifests.ts](./manifests.ts)           | Atomic persistence and validation of season attempt manifests.                                                                                               |
| [reports.ts](./reports.ts)               | Leaderboard, per-model cost/token/latency, failure counts and season totals.                                                                                 |
| [human-baseline.ts](./human-baseline.ts) | Curriculum tutorials with auto-grading, record persistence and a separate human cohort report.                                                               |
| [cli.ts](./cli.ts)                       | `farmbench season` orchestration plus `farmbench human-baseline` capture/report/scenarios commands.                                                          |

Provider or agent failures are recorded once, archived at the stop point and
never silently retried, reseeded or resumed. Human rows use a distinct record
kind and are stored under `human-baselines/` so they are never admitted to the AI
leaderboard. `farmbench season` writes both the manifest and the season report;
programmatic callers can request the same manifest auto-write through
`orchestrateSeason({ dataDir })`.

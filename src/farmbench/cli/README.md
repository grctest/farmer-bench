# FarmBench CLI: router, shared parsing, and per-command modules

`cli.ts` is the thin router (HELP + dispatch + entry guard). Every command
lives in its own module so a change to one command cannot break the others.

| Path                                                             | Owns                                                                                                                                                                            |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [cli.ts](./cli.ts)                                               | Router only: `--help`/`--version`, command dispatch, arg-count checks.                                                                                                          |
| [cli/args.ts](./cli/args.ts)                                     | Single spec-table flag parser (`parseCliOptions` + `string`/`int`/`enum` specs) shared by run/smoke/play/models. Season keeps its bespoke loop for repeatable/collecting flags. |
| [cli/with-single-run.ts](./cli/with-single-run.ts)               | Single-run store guard: exactly-one-run, read-only opens, always closes.                                                                                                        |
| [cli/commands/run.ts](./cli/commands/run.ts)                     | `run` (no-op + scripted drivers).                                                                                                                                               |
| [cli/commands/smoke.ts](./cli/commands/smoke.ts)                 | `smoke` (deterministic clock check).                                                                                                                                            |
| [cli/commands/play.ts](./cli/commands/play.ts)                   | `play` (human loop / `--commands` / `--script`).                                                                                                                                |
| [cli/commands/catalog.ts](./cli/commands/catalog.ts)             | `catalog check`.                                                                                                                                                                |
| [cli/commands/delegation.ts](./cli/commands/delegation.ts)       | `delegation` fixed-seed probe through the runner manager.                                                                                                                       |
| [cli/commands/detection-sweep.ts](./cli/commands/detection-sweep.ts) | `detection-sweep` measurement-only probability sweep.                                                                                                                       |
| [cli/commands/scenario.ts](./cli/commands/scenario.ts)           | `scenario list|run|family|seeds` over the published scenario library.                                                                                                           |
| [cli/commands/verify-run.ts](./cli/commands/verify-run.ts)       | `verify-run`.                                                                                                                                                                   |
| [cli/commands/verify-bundle.ts](./cli/commands/verify-bundle.ts) | `verify-bundle`.                                                                                                                                                                |
| [cli/commands/archive-run.ts](./cli/commands/archive-run.ts)     | `archive-run`.                                                                                                                                                                  |
| [cli/commands/export-run.ts](./cli/commands/export-run.ts)       | `export-run`.                                                                                                                                                                   |
| [cli/commands/import-run.ts](./cli/commands/import-run.ts)       | `import-run`.                                                                                                                                                                   |
| [cli/commands/replay.ts](./cli/commands/replay.ts)               | `replay` + `replay --diff`.                                                                                                                                                     |
| [cli/commands/timeline.ts](./cli/commands/timeline.ts)           | `timeline` (file transcript preferred, stored transcript fallback).                                                                                                             |
| [cli/commands/report.ts](./cli/commands/report.ts)               | `report`.                                                                                                                                                                       |
| [cli/commands/leaderboard.ts](./cli/commands/leaderboard.ts)     | `leaderboard`.                                                                                                                                                                  |

Conventions: new commands get a module here plus three router lines; help
text is byte-identical-tested; read-only store opens never create databases.

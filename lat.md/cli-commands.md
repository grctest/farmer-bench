# CLI commands

Individual commands keep argument handling thin and delegate to the same services models use.

Each command validates inputs, opens one run store, and prints results. See [[cli-and-operations#Command surface]] for routing and [[api-barrels]] for the public surface.

## Catalog and smoke

Catalog validation prints the bundle hash; smoke checks CLI plumbing without scoring.

[[src/farmbench/cli/commands/catalog.ts#runCatalogCommand]] runs catalog checks, and [[src/farmbench/cli/commands/smoke.ts#runSmokeCommand]] exercises the phase clock. Neither calls a model provider.

## Leaderboard and reports

Leaderboards read sealed results, and reports assemble run and season views.

[[src/farmbench/cli/commands/leaderboard.ts#runLeaderboard]] prints rankings, while [[src/farmbench/cli/commands/report.ts#runReport]] builds a run report. Both filter through [[scoring#Rankability and validity gates]].

## Replay, timeline, and diff

Replay walks snapshots; timeline and diff expose changes over time.

[[src/farmbench/cli/commands/replay.ts#runReplay]] steps a run, and [[src/farmbench/cli/commands/replay.ts#runReplayDiff]] diffs frames. [[src/farmbench/cli/commands/timeline.ts#runTimeline]] prints the chronological timeline built by [[cli-and-operations#Replay and reporting]].

## Single-run helper

One helper resolves the database path and enforces exactly one run per command.

[[src/farmbench/cli/with-single-run.ts#resolveRunDbPath]] locates the store, [[src/farmbench/cli/with-single-run.ts#withSingleRun]] opens and closes it, and [[src/farmbench/cli/with-single-run.ts#SingleRunError]] reports ambiguity. This prevents commands from silently reading the wrong run.

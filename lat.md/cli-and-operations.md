# CLI and operations

The CLI is a thin operator surface over the same engine, dispatcher, and season APIs used by tests.

Commands validate inputs, load settings, and delegate; no benchmark logic lives in the CLI. Replay and reporting read persisted evidence rather than recomputing outcomes. See [[persistence#Manifests and archives]].

## Command surface

A single [[src/farmbench/cli.ts#runCli]] function routes catalog, smoke, run, season, play, models, human-baseline, replay, report, timeline, archive, export/import and verify commands.

[[src/farmbench/cli.ts#runCli]] parses argv and routes commands, with shared flag parsing from [[src/farmbench/cli/args.ts#parseCliOptions]]. Runs go through [[src/farmbench/cli/commands/run.ts#runRunCommand]], seasons through [[src/farmbench/season/cli.ts#runSeasonCli]], and archives through the export, import, and verify commands. `farmbench run --driver ai --provider <id> --model <key>` delegates a one-attempt season to the season CLI; the default `noop_loop` and `scripted_farm_year` drivers remain deterministic and provider-free.

## Settings and logging

Environment settings are validated once, and logs redact provider credentials.

[[src/farmbench/settings.ts#loadSettings]] resolves data directory, seed mode, log level, concurrency, and provider configuration, with [[src/farmbench/settings.ts#resolveSeed]] and [[src/farmbench/settings.ts#resolveRunSettings]] deriving per-run values. [[src/farmbench/logging.ts#createLogger]] emits structured logs under the configured level with redaction.

## Replay and reporting

Replay steps persisted runs; reports and leaderboards summarize sealed manifests.

[[src/farmbench/runner/replay-cursor.ts#openReplayCursor]] and [[src/farmbench/runner/replay-cursor.ts#stepCursor]] walk snapshots, with [[src/farmbench/runner/replay-cursor.ts#diffFrames]] showing changes between frames. [[src/farmbench/runner/timeline.ts#buildRunTimeline]] and [[src/farmbench/runner/narrative.ts#buildRunNarrative]] build evidence-linked views, while [[src/farmbench/season/reports.ts#buildSeasonLeaderboard]] and [[src/farmbench/season/reports.ts#buildSeasonReport]] rank rankable manifests.

## Human play

Human play uses the same registered tools and dispatcher as model runs.

The CLI entry [[src/farmbench/cli/commands/play.ts#runPlayCommand]] opens the loop, and [[src/farmbench/runner/play.ts#runPlayCommand]] executes each briefing/call/phase line through the same registered tools a model uses, which keeps manual probing and model evaluation on one contract.

## Archive and verification commands

Runs can be archived, exported, imported, and verified from the CLI.

[[src/farmbench/cli/commands/archive-run.ts#runArchiveRun]] archives a run, and [[src/farmbench/cli/commands/export-run.ts#runExportRun]] plus [[src/farmbench/cli/commands/import-run.ts#runImportRun]] move bundles. [[src/farmbench/cli/commands/verify-run.ts#runVerifyRun]] and [[src/farmbench/cli/commands/verify-bundle.ts#runVerifyBundleCommand]] re-check integrity before trust.

## Verification depth

`verify-run` checks domain invariants in addition to hashes and manifests.

[[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] runs on the read state before archive and manifest verification, so a hash-valid but domain-invalid state fails verification rather than being reported as intact.

# CLI and operations

The CLI is a thin operator surface over the same engine, dispatcher, and season APIs used by tests.

Commands validate inputs, load settings, and delegate; no benchmark logic lives in the CLI. Replay and reporting read persisted evidence rather than recomputing outcomes. See [[persistence#Manifests and archives]].

[[src/farmbench/cli.ts#runCli]] takes injectable output/error sinks and an environment map so tests can drive commands without touching stdout or real credentials; it returns numeric exit codes — `0` success, `1` benchmark or validity failure, `2` bad arguments or unknown command. Heavy commands (`models`, `season`, `human-baseline`) load through dynamic `import()` only when selected, so `--help` and smoke stay free of provider and season modules.

## Command surface

A single [[src/farmbench/cli.ts#runCli]] function routes catalog, smoke, run, season, play, models, human-baseline, replay, report, timeline, archive, export/import and verify commands.

[[src/farmbench/cli.ts#runCli]] parses argv and routes commands, with shared flag parsing from [[src/farmbench/cli/args.ts#parseCliOptions]]. Runs go through [[src/farmbench/cli/commands/run.ts#runRunCommand]], seasons through [[src/farmbench/season/cli.ts#runSeasonCli]], and archives through the export, import, and verify commands. `farmbench run --driver ai --provider <id> --model <key>` delegates a one-attempt season to the season CLI; the default `noop_loop` and `scripted_farm_year` drivers remain deterministic and provider-free.

[[src/farmbench/cli/commands/run.ts#runRunCommand]] parses a closed flag table: `--years` is bounded to 1..100 and `--driver` to `noop_loop`/`scripted_farm_year`/`ai`, while `--driver ai` requires both `--provider` and `--model`. Ruleset, cell-size and livestock-detail switches are not exposed; spatial and livestock fidelity come from [[src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS]] and [[src/farmbench/engine/run-config.ts#resolveLivestockDetail]]. All flags come from the spec parser in [[src/farmbench/cli/args.ts#parseCliOptions]], which binds each value to its own flag so a stray number cannot silently become `--years`; repeatable flags use [[src/farmbench/cli/args.ts#parseCliOptionsCollecting]]. The router accepts `verify_bundle` and `human_baseline` as snake_case aliases; `validity`/`publish` call the publication gate, and `publish` is an explicit dry run that emits no artifact.

Four value-less switches extend `farmbench run`: [[src/farmbench/cli/args.ts#RUN_STRICT_SPECS]] declares `--spray-standing-pricing`, `--strict-lod`, `--shard-parity` and `--variable-regime`, keyed to `sprayStandingPricingEnabled`, `strictLODEnforcementEnabled`, `shardParityCheckEnabled` and `variableRegimeEnabled`. [[src/farmbench/cli/commands/run.ts#runRunCommand]] builds a `strictFlags` object containing only the keys whose switch was present, so an absent switch adds no config key; the scripted driver also applies them through `transformState` to `state.runConfig`, and a persisted scored run passes the same object through [[src/farmbench/engine/facade.ts#CreateRunOptions]] into [[src/farmbench/engine/facade.ts#createRun]]. `createRun` forwards each selected field to [[src/farmbench/engine/run-config.ts#resolveRunConfig]], which emits the matching config key only when the field is `true` (`variableRegimeEnabled` is also set by `enableVariableRegime`), so a run without these switches keeps byte-identical config.

## Settings and logging

Environment settings are validated once, and logs redact provider credentials.

[[src/farmbench/settings.ts#loadSettings]] resolves data directory, seed mode, log level, concurrency, and provider configuration, with [[src/farmbench/settings.ts#resolveSeed]] and [[src/farmbench/settings.ts#resolveRunSettings]] deriving per-run values. [[src/farmbench/logging.ts#createLogger]] emits structured logs under the configured level with redaction.

[[src/farmbench/settings.ts#loadSettings]] validates a TypeBox schema with `additionalProperties: false`, defaults `seedMode` to `random` and `logLevel` to `info`, and pins the Ollama endpoint to `http://localhost:11434` with no credentials, query or fragment. [[src/farmbench/settings.ts#resolveSeed]] returns the caller fallback (normally `'1'`) only in `fixed` mode and a fresh UUID otherwise, so an unpinned run is deliberately non-reproducible; [[src/farmbench/settings.ts#resolveRunSettings]] layers CLI overrides over env and falls back to `full` observability, `baseline` perturbation and `pragmatist` stance. [[src/farmbench/logging.ts#createLogger]] filters at debug/info/warn/error priorities 10/20/30/40, emits JSONL, replaces configured secrets with `[REDACTED]`, and swallows sink errors so logging never changes run behavior.

## Replay and reporting

Replay steps persisted runs; reports and leaderboards summarize sealed manifests.

[[src/farmbench/runner/replay-cursor.ts#openReplayCursor]] and [[src/farmbench/runner/replay-cursor.ts#stepCursor]] walk snapshots, with [[src/farmbench/runner/replay-cursor.ts#diffFrames]] showing changes between frames. [[src/farmbench/runner/timeline.ts#buildRunTimeline]] and [[src/farmbench/runner/narrative.ts#buildRunNarrative]] build evidence-linked views, while [[src/farmbench/season/reports.ts#buildSeasonLeaderboard]] and [[src/farmbench/season/reports.ts#buildSeasonReport]] rank rankable manifests.

[[src/farmbench/runner/replay-cursor.ts#openReplayCursor]] accepts `offset`/`limit` so large runs can be paged while frame indices stay absolute, and throws when a run has no committed snapshots; [[src/farmbench/runner/replay-cursor.ts#stepCursor]] clamps movement to the frame range and [[src/farmbench/runner/replay-cursor.ts#seekCursor]] binary-searches the last frame at or before a tick. [[src/farmbench/runner/replay-cursor.ts#diffFrames]] reports cash and NAV deltas via safe-integer arithmetic plus added/removed postings, events, notices, lot quantities and work-order status transitions; empty diffs are rendered as identity rather than blank sections. [[src/farmbench/runner/narrative.ts#buildRunNarrative]] groups transcript rounds by phase and cites transcript indices as `evidenceRefs`, and [[src/farmbench/runner/narrative.ts#exportTranscript]] serializes rounds without re-executing the model. [[src/farmbench/season/reports.ts#buildSeasonLeaderboard]] excludes failed attempts by default and throws when nothing is rankable rather than fabricating ranks.

The router in [[src/farmbench/cli.ts#runCli]] parses `replay <dir> --frames --offset N --limit M`, `--resume`, `--until-day N` and `--strict`, rejecting non-integer or out-of-range offsets, limits or resume days with exit `2`. It also rejects incompatible combinations: `--strict` requires `--resume`, paging requires `--frames`, `--until-day` requires `--resume`, and `--frames` cannot combine with `--resume`. `--frames` is a separate read-only branch routed through [[src/farmbench/cli/commands/replay.ts#runReplayFrames]], which emits a `run_replay_frames` envelope with absolute frame indices and each frame's tick, day, phase, `stateHash`, ledger and events. `--strict` is only effective for resumed replay: [[src/farmbench/cli/commands/replay.ts#runReplay]] forwards it to [[src/farmbench/cli/commands/replay.ts#runReplayResume]] only when `options.resume` is true; that path exits `1` when the resumed state hash differs. [[src/farmbench/cli/args.ts#parseReplayOptions]] filters `--strict` through `REPLAY_STRICT_SPEC` in `REPLAY_SPECS` and supplies `strict` in the options object; the remaining flags stay inline. [[src/farmbench/runner/timeline.ts#storeTranscriptFingerprint]] hashes a domain-tagged projection of the stored seq, tick, phase, round, tool calls and error code, always including `toolCalls` even when empty, so a minimal stored entry still yields a non-empty `promptFingerprint` for `timeline`.

[[src/farmbench/runner/timeline.ts#RunTimelineEventLog]] wraps a recorded event with an optional commit `seq`; [[src/farmbench/runner/timeline.ts#buildRunTimeline]] and [[src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline]] accept bare events or wrappers and copy `seq` onto `kind:'event'` entries, leaving existing `EventState[]` callers unchanged. [[src/farmbench/runner/timeline.ts#timelineOrderingDiagnostics]] counts entries with no `seq` by kind (`day_log`, `event`, `transcript`) without reordering anything.

[[src/farmbench/persistence/run-store.ts#EventEvidenceWithSeq]] is the optional event-evidence view: `listEventEvidenceWithSeq` reads row ids and payloads from the events table and verifies each payload against its row digest, with no schema migration. [[src/farmbench/cli/commands/timeline.ts#runTimeline]] prefers those seq-bearing rows and falls back to the run state's plain events, so event timeline entries carry commit order when the store supplies it.

[[src/farmbench/runner/replay-cursor.ts#ReplayToolCallRef]] carries a tool call's tick, round, name and optional id/hash. [[src/farmbench/runner/replay-cursor.ts#replayToolCallsFromProviderTurns]] joins recorded turns' `toolCalls` with `toolCallIds` and `toolCallArgHashes` by index at each (tick, round), and [[src/farmbench/runner/replay-cursor.ts#diffFramesWithToolCalls]] attaches `intervalToolCalls`/`intervalToolCallIds` for refs inside the frame interval while [[src/farmbench/runner/replay-cursor.ts#diffFrames]] stays unchanged. [[src/farmbench/cli/commands/replay.ts#runReplayDiff]] emits the additive fields only when present. [[src/farmbench/providers/session.ts#TranscriptEntry]] gained an optional `toolCallIds` field populated from canonical call ids when every call carries one; `toolCalls` and their argument hashes are untouched.

Disclosure checks fail closed on evidence that cannot be inspected: [[src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed]] throws when an artifact is not serializable instead of skipping the leak check, while serializable artifacts keep the same private-field and seed checks. [[src/farmbench/validity/disclosure.ts#assertSeedDisclosureStrict]] counts artifacts that actually validated and throws when that count falls short of the supplied artifacts, after its existing empty-array and seed-presence guards.

## Human play

The same registered tools and dispatcher that serve model runs also drive human play.

The CLI entry [[src/farmbench/cli/commands/play.ts#runPlayCommand]] opens the loop, and [[src/farmbench/runner/play.ts#runPlayCommand]] executes each briefing/call/phase line through the same registered tools a model uses, which keeps manual probing and model evaluation on one contract.

[[src/farmbench/cli/commands/play.ts#runPlayCommand]] accepts `--seed`, `--commands` (a JSON array of command strings) or `--script` (newline-separated lines with blank and `#` lines dropped), rejects using both, and requires a TTY when neither is supplied. It delegates to the loop's [[src/farmbench/runner/play.ts#startPlayDay]] session, where `brief`, `tools`, `call <json>`, `phase`, `day`, `help` and `quit` submit through `invokeBatch`/`invokeTool`; `phase` calls `end_phase` and `day` calls `advance_one_day`, so manual work commits through the same tools and phase boundary as an agent run.

## Archive and verification commands

Runs can be archived, exported, imported, and verified from the CLI.

[[src/farmbench/cli/commands/archive-run.ts#runArchiveRun]] archives a run, and [[src/farmbench/cli/commands/export-run.ts#runExportRun]] plus [[src/farmbench/cli/commands/import-run.ts#runImportRun]] move bundles. [[src/farmbench/cli/commands/verify-run.ts#runVerifyRun]] and [[src/farmbench/cli/commands/verify-bundle.ts#runVerifyBundleCommand]] re-check integrity before trust.

All five commands operate on a single-run directory. [[src/farmbench/cli/commands/archive-run.ts#runArchiveRun]] refuses a run whose status is `running` or that has no stored score, then writes the state manifest and archive manifest. The read paths open the store read-only so verification cannot create a database as a side effect; [[src/farmbench/cli/commands/export-run.ts#runExportRun]], [[src/farmbench/cli/commands/import-run.ts#runImportRun]] and [[src/farmbench/cli/commands/verify-bundle.ts#runVerifyBundleCommand]] each report `entries` and `rootHash`, and bundle verification reads saved checksums without extracting the archive. See [[cli-commands#CLI commands#Single-run helper]].

Each command writes one JSON envelope to its output sink and exits `1` on any run-level rejection — missing snapshot, unscored run, ambiguous directory or failed checksum; only argument-shape errors are caught by the router as exit `2`. That separation lets a script distinguish an operator mistake from a lost or invalid run.

## Verification depth

`verify-run` checks domain invariants in addition to hashes and manifests.

[[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] runs on the read state before archive and manifest verification, so a hash-valid but domain-invalid state fails verification rather than being reported as intact.

[[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] is a hub of roughly seventy cheap checks — `schemaVersion === 1`, clock and unique-id checks, non-negative quantities, finance/ledger, compliance, certification, operations-log, community, food-safety and succession seams among them. [[src/farmbench/cli/commands/verify-run.ts#runVerifyRun]] loads the catalog first and calls the hub before `verifyRunManifest` and `verifyRunArchiveManifest`, so state that is hash-consistent but domain-invalid still fails. This is strictly stronger than a plain archive check; see [[persistence-formats#Persistence formats#Archives and bundles]] for the sealing layer.

The same hub guards live execution: [[src/farmbench/engine/facade.ts#createRun]]-based runs validate at every Night boundary, and `FARMBENCH_VALIDATE=always` makes [[src/farmbench/settings.ts#loadSettings]] request validation at every phase boundary instead. The CLI does not own that policy; it only reuses the same authority when auditing stored evidence.

# CLI commands

Individual commands keep argument handling thin and delegate to the same services models use.

Run-scoped commands validate inputs and open exactly one run store through [[src/farmbench/cli/with-single-run.ts#withSingleRun]]; catalog, smoke and models are store-free operators that validate inputs and print results. See [[cli-and-operations#CLI and operations#Command surface]] for routing and [[api-barrels]] for the public surface.

[[src/farmbench/cli/with-single-run.ts#withSingleRun]] resolves the directory via [[src/farmbench/cli/with-single-run.ts#resolveRunDbPath]] (appending `run.sqlite`), refuses zero or multiple run ids with [[src/farmbench/cli/with-single-run.ts#SingleRunError]], and closes the store in a `finally` block. The `bun:sqlite` import is deferred until a directory is actually opened, and a read-only open checks that the database file exists first so inspection never creates one.

## Catalog and smoke

Catalog validation prints the bundle hash; smoke checks CLI plumbing without scoring.

[[src/farmbench/cli/commands/catalog.ts#runCatalogCommand]] runs catalog checks, and [[src/farmbench/cli/commands/smoke.ts#runSmokeCommand]] exercises the phase clock. Neither calls a model provider.

[[src/farmbench/cli/commands/catalog.ts#runCatalogCommand]] accepts only the literal `check` subcommand and prints counts for calendar checkpoints, crops, product categories, products, price indices, supplier policies, unpriced requirements, machines, starting fleet, parcels, animals, market channels and grain-handling profiles plus the bundle hash — the same hash later persisted into run manifests. [[src/farmbench/cli/commands/smoke.ts#runSmokeCommand]] seeds itself with the literal `'1'` by default, advances exactly four phases via `advancePhase`, and hashes the result with `canonicalStringify`/`sha256HexUtf8`; its own notice says it is not a scored benchmark run. With `--grid` (and an optional `--cellM 1|5|10`, defaulting to 10 m for a fast day) the command instead creates a realism run, configures the field grid, advances one dispatcher day through `advance_one_day`, and prints `kind: grid_inventory_smoke` carrying the declared `layers`/`qualityChannels` inventory from `get_grid_status`, `allocatedLayerCount`, `missingLayers`, `missingChannels`, `liveChecksum` and `fieldLiveChecksum`; it exits non-zero if any declared layer or channel is missing. With `--spatial` the command runs the zoned grid smoke (`kind: zones_smoke`): it defines the supplied or default two-zone plan, plants a crop per zone, advances one dispatcher day, and prints `cacheCoherence` from two `get_grid_status` reads — the world cache version/bumps, the hits after the re-read, the cached q_day per zone beside the settled `qDayByZone`, and `qDayCacheCoherent`, exiting non-zero when the cached quality readout disagrees with the settled close.

The catalog command emits `schemaVersion: 1` and exits `1` if any catalog fails to load, which makes it a cheap preflight before a season. Smoke exercises only argument parsing, settings, the phase clock and logging, so it is safe to run before any provider is configured; it never constructs a farm state or a score.

## Delegation and detection sweep

`delegation` and `detection-sweep` are the operator entry points for the runner delegation seam and the measurement-only detection sweep.

[[src/farmbench/cli/commands/delegation.ts#runDelegationProbeCommand]] runs a fixed-seed scripted session through [[src/farmbench/runner/delegation.ts#createDelegationManager]]: it grades a vague and a specific instruction, persists the allowed-task records through [[src/farmbench/runner/delegation.ts#delegationStatus]], rejects a forbidden tool without mutating state, and proves the cumulative per-worker call budget rejects an over-budget task. [[src/farmbench/cli/commands/detection-sweep.ts#runDetectionSweepCommand]] accepts `--seed`, `--days`, `--planted` and `--violation-kind` and prints the [[src/farmbench/runner/detection-sweep.ts#runDetectionSweep]] result as JSON. Both commands validate flags through [[src/farmbench/cli/args.ts#parseCliOptions]] and exit `2` on malformed arguments without touching farm state.

## Scenario library

`scenario` is the operator entry point over the published scenario library and families.

[[src/farmbench/cli/commands/scenario.ts#runScenarioCommand]] routes `scenario list`, `scenario run <id> [--seed <value>]`, `scenario family <id>` and `scenario seeds <id>`. `list` prints the shipped scenario ids from [[src/farmbench/runner/scenario-library.ts#listScenarios]] alongside [[src/farmbench/runner/scenario-library.ts#SCENARIO_FAMILIES]] and [[src/farmbench/runner/scenario-library.ts#STRESS_SCENARIO_PACKS]]; `run` executes [[src/farmbench/runner/scenario-library.ts#runScenario]] (which validates the library through [[src/farmbench/runner/scenario-library.ts#assertScenarioLibrary]] before loading the id); `family` resolves [[src/farmbench/runner/scenario-library.ts#scenarioFamily]]; and `seeds` expands [[src/farmbench/runner/scenario-library.ts#scenarioSeedSet]]. Malformed flags exit `2`; unknown ids and families exit `1` with the guard's error message.

## Leaderboard and reports

Leaderboards read sealed results, and reports assemble run and season views.

[[src/farmbench/cli/commands/leaderboard.ts#runLeaderboard]] prints rankings, while [[src/farmbench/cli/commands/report.ts#runReport]] builds a run report. Both filter through [[scoring#Rankability and validity gates]].

[[src/farmbench/cli/commands/leaderboard.ts#runLeaderboard]] reads the sealed season manifest with `allowUnsealed: false` before falling back to a legacy export, and warns when any entry has fewer than [[src/farmbench/runner/rankability.ts#MIN_RANKED_ATTEMPTS]] ranked attempts (five). [[src/farmbench/cli/commands/report.ts#runReport]] rebuilds from the stored score via [[src/farmbench/runner/results.ts#rebuildReportFromStoredScore]], attaching saved exploit evidence and the `archive.json`/`transcript.json` paths. Neither command re-runs the engine, so a failed or tampered score cannot be laundered into a fresh rank.

The warning is advisory: a small board still prints, but it is flagged as unpublishable under V10. A season report is a different artifact from a leaderboard — it joins median-NAV rank with model costs, token totals, failure tallies, the explicit no-action policy and non-scoring NAV audits for every persisted attempt, and it refuses attempts from mixed seasons. `farmbench validity` and `farmbench publish` accept `--changed-rules <csv>` and `--rerun-evidence <path>` to feed [[src/farmbench/validity/errata.ts#evaluateRuleChangeRerun]] into [[src/farmbench/validity/publish-gate.ts#evaluatePublicationGate]]; `farmbench season` accepts the same two flags and applies the decision before writing the report, so a rule change cannot republish stale evidence through any of the three commands.

`season pilot-report` is routed by [[src/farmbench/season/cli.ts#runSeasonCli]] to [[src/farmbench/season/cli.ts#runPilotReportCli]], which reads the manifest for `--season` (or an explicit `--manifest` bundle), maps attempts through [[src/farmbench/season/pilot.ts#pilotAttemptsFromManifests]] with optional `--capability-evidence` and `--price-cents-per-token`, and prints `kind: 'pilot_report'` JSON from [[src/farmbench/season/pilot.ts#evaluatePilot]]. A season whose resolved run count is below [[src/farmbench/season/pilot.ts#PILOT_OFFICIAL_N]] (5) still runs but writes a warning via [[src/farmbench/season/manager.ts#resolveSeasonRunCount]] advising `--runs 5` for a publishable season.

`pilot-report` reads through [[src/farmbench/season/manifests.ts#readPublicationSeasonManifest]] by default, which requires `allowUnsealed: false`, `verifyArchives: true`, a content hash and an archive on every attempt, and an `archiveContentSeal` whenever archives are present. Passing `--no-verify-archives` explicitly selects the diagnostic `readSeasonManifest` path (`verifyArchives: false`), and `--strict-archives` remains accepted as the matching explicit default; an explicit `--manifest` bundle takes the same `readManifestBundle` path either way.

## Replay, timeline, and diff

Replay walks snapshots; timeline and diff expose changes over time.

[[src/farmbench/cli/commands/replay.ts#runReplay]] steps a run, and [[src/farmbench/cli/commands/replay.ts#runReplayDiff]] diffs frames. [[src/farmbench/cli/commands/timeline.ts#runTimeline]] prints the chronological timeline built by [[cli-and-operations#Replay and reporting]].

[[src/farmbench/cli/commands/replay.ts#runReplayDiff]] converts tick arguments to safe non-negative integers at the router, seeks both frames and emits a `FrameDiff` as JSON plus a rendered line-per-change view from `formatFrameDiff`; [[src/farmbench/cli/commands/replay.ts#runReplay]] instead dumps saved metadata, score, day logs, snapshots and grid-restore status. [[src/farmbench/cli/commands/timeline.ts#runTimeline]] merges day logs with a `transcript.json` file when it is an array of shape-checked entries, otherwise falls back to transcript entries persisted with phase commits, then merges both with events into one tick/seq/id-sorted view via [[src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline]]; finalizing a run writes `transcript.json` from the persisted transcript rows via [[src/farmbench/persistence/archive.ts#writeRunArchiveManifest]].

`seekCursor` selects the latest snapshot at or before each requested tick, so a diff across a tick with no commit compares the surrounding states rather than failing. Day-log payloads are decoded through the persisted-JSON validator before they are shown; a malformed payload is a command error, not a silently dropped entry. Both commands are read-only and take the same single-store guard as `report`.

The replay router in [[src/farmbench/cli.ts#runCli]] accepts flags after the run directory, making `--strict`, `--frames`, `--offset`, `--limit`, `--resume` and `--until-day` reachable from the command line; `--resume` and `--until-day` are parsed inline, with `--until-day` requiring a positive integer day in [[src/farmbench/cli/commands/replay.ts#runReplayResume]]. `--frames` is a separate read-only branch that delegates to [[src/farmbench/cli/commands/replay.ts#runReplayFrames]], which emits a `kind: 'run_replay_frames'` artifact with index, tick, day, phase, state hash, ledger and events per frame (offset ≥ 0, limit ≥ 1). `--strict` is only effective for resumed replay: [[src/farmbench/cli/commands/replay.ts#runReplay]] forwards it to [[src/farmbench/cli/commands/replay.ts#runReplayResume]] only when `options.resume` is true, and ordinary replay ignores it. `runReplayResume` picks the newest committed snapshot at or before `--until-day` (refusing with exit 2 when none exists), resumes from the frame before it so the target is actually regenerated, advances `end_phase` to the target tick, compares the domain-prefixed canonical hash of the replayed state with the target's canonical hash, and publishes `resumeTick`/`verifiedTick`/`replayPerformed`/`advancedPhases`/`equal`; a strict replay that differs exits 1. `--probe` is the operator's explicit authorization for [[src/farmbench/cli/commands/replay.ts#runReplayProbe]], which replays one frame twice and compares the canonical probe digests; the router rejects `--probe` combined with `--frames` or `--resume` with exit 2. [[src/farmbench/cli/args.ts#parseReplayOptions]] (`REPLAY_STRICT_SPEC` in `REPLAY_SPECS`) supplies `--strict` to the router; the router reads the remaining flags inline; non-integer `--offset`/`--limit` values are rejected with exit 2.

## Single-run helper

One helper resolves the database path and enforces exactly one run per command.

[[src/farmbench/cli/with-single-run.ts#resolveRunDbPath]] locates the store, [[src/farmbench/cli/with-single-run.ts#withSingleRun]] opens and closes it, and [[src/farmbench/cli/with-single-run.ts#SingleRunError]] reports ambiguity. This prevents commands from silently reading the wrong run.

The guard is intentionally read-biased: when `readonly` is true it checks `Bun.file(dbPath).exists()` before importing the store, so a missing database reports `No run found.` instead of being created as a side effect. It is the shared choke for `report`, `replay`, `timeline`, `archive-run` and both verify commands; callers receive only a store and the single `runId`, and the `finally` close makes leaks structurally impossible. The wrong-run-count message includes the command label so operators can tell which command rejected the directory.

## Archive export and import

The export and import envelopes report archive identity and an additive verification verdict with a comparable round-trip digest.

[[src/farmbench/cli/commands/export-run.ts#runExportRun]] prints `kind: 'export_run'` with `runId`, `entries`, `rootHash` and `bundlePath`. [[src/farmbench/cli/commands/import-run.ts#runImportRun]] prints `kind: 'import_run'` with `runId`, `entries`, `rootHash` and `destination`. Both keep those fields and their exit codes unchanged and append a `verification` object carrying `manifestVerified`, `archiveVerified` and `roundTripDigest`.

[[src/farmbench/cli/commands/export-run.ts#verificationFor]] re-checks the saved archive manifest with `verifyRunArchiveManifest` and the archive bytes with `verifyRunArchive` — against the run directory on export and the imported directory on import — so the two booleans reflect an actual verification outcome rather than a literal. [[src/farmbench/cli/commands/export-run.ts#roundTripDigestFor]] computes `roundTripDigest` as a canonical hash of the run id, the path/size/hash tuples of every entry and the root hash, so exporting a run and importing its bundle yield the same digest when the round trip preserved content. The digest is side-band evidence: it changes no exported bytes, field, or success/failure code.

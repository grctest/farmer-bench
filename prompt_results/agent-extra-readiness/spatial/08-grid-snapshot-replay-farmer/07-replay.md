# Stage 7 — Replay

## Question

Stop and replay a seeded season from the persisted record; do restored rasters and final `stateHash` match the uninterrupted run?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid snapshots` (lines 25–29) says grid state is persisted "so realism replay can restore rasters exactly." `lat.md/runner-internals.md#Replay timelines and perturbation` (lines 73–76) describes replay frames exposing committed state. `lat.md/cli-and-operations.md#Replay and reporting` (lines 19–23) says replay steps persisted runs. `src/farmbench/runner/dispatcher.ts#SessionOptions.gridSnapshots:235` is the seam: "Persisted grid records to restore into this session (realism replay/resume)" — applied at `createSession` line 384 via `restoreFieldGrid`.

## What works — the mechanism is correct when wired by hand

`.probe-s08-replay.ts` (`--seed 1`, realism_v1, cellM 10, 24 ticks) and `.probe-s08-year.ts` (full 365-day season):

- At tick 12 / 728, `readLatestGridSnapshots` captured the persisted record; the checksum was `d3423490…` / `81387369…`.
- A fresh run restored from that state with `{gridSnapshots: midRecords}` produced an initial world checksum identical to the captured one (`midChecksumEqualsReplayInitial: true`).
- Continuing both runs to the same tick produced **identical final `stateHash` and grid checksum**: tick 24 `c8fb32c662…` / `cb79883e…`; full season tick 1460 `f4f66a3bb3fac8a8aba47ee127b30d75fa67b7267835ec6b3d82a20e68909e43` / `635059e7…` for both the uninterrupted and the replayed run. The full-year run completed in 64.8 s with only 3 retained grid rows.

So persisted replay fidelity is real at the engine/seam level: rasters, dirty bits, and final state identity round-trip through SQLite exactly.

## What is broken or missing for an AI agent

- **No live caller supplies the seam.** Repo-wide grep for `gridSnapshots` in `src/` shows the option declared (`dispatcher.ts:235`), consumed in `createSession` (line 384), and threaded through `run-store.ts`/`snapshot-storage.ts` for writes — but **no production call site passes `gridSnapshots` into `createSession`.** `src/farmbench/season/attempt.ts:421` omits it; CLI/scripted/play/persona/lifecycle callers omit it. Combined with Stage 6 (no caller of `readLatestGridSnapshots`), there is no stop-and-replay path anywhere in production. The persona cannot perform the audit's central action.
- **No dispatchable replay tool.** `invokeTool` has no replay-grid handler; the six plausible tool names were rejected (Stage 1). The only replay-ish tools are `get_grid_status` and unrelated grid-outage commands.
- **CLI replay ignores grid truth.** `src/farmbench/cli/commands/replay.ts#runReplay:72` reads `store.readRun`, `listDayLogs`, `listSnapshots`, and `readRunScore`; its output has no grid fields (probe: top keys `catalogHash,createdAt,dayLogs,kind,runId,schemaVersion,score,snapshots,status`; `has_grid_keys: []`). `farmbench replay <dir>` cannot demonstrate raster fidelity.
- **Retention can erase the replay source.** `src/farmbench/persistence/snapshot-storage.ts#pruneSnapshots:32` deletes `grid_snapshot` rows below the cutoff; season attempts use `snapshotRetention: 730` (`season/attempt.ts:417`). A mid-season record is recoverable only if it is read before pruning or copied into the replay session by an external caller (as the probe did).
- `stateHash` comparability across rulesets remains governed by `lat.md/architecture.md#Rulesets and comparability`; the replay probe held the ruleset and cellM constant, so it does not prove cross-config fidelity.

## Fix

1. Add a `replay_from_grid_snapshot` dispatcher tool (or a public `resumeSessionFromRun` helper) that calls `store.readLatestGridSnapshots(runId)` and `createSession(run, ..., {gridSnapshots})`, returning the restored checksums. Wire it into `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.
2. Extend `src/farmbench/cli/commands/replay.ts#runReplay` with a `--restore-grid` flag that reads `readLatestGridSnapshots`, builds a replay world via `createSession`, and emits `gridChecksums` next to the state hash so the CLI can show persisted replay fidelity.
3. Preserve the mid-season record for replay (pin a snapshot id or disable pruning for the pinned row) and add a regression test that a `farmbench run`-driven season can stop and resume with identical rasters and `stateHash`.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#SessionOptions.gridSnapshots:235`, `#createSession:360,384`; `src/farmbench/engine/spatial/grid-tick.ts#restoreFieldGrid:937`; `src/farmbench/cli/commands/replay.ts#runReplay:72`; `src/farmbench/persistence/snapshot-storage.ts#pruneSnapshots:32`; `src/farmbench/season/attempt.ts:417,421`; `--seed 1` probes `.probe-s08-replay.ts` fields `finalStateHashMatch`, `finalGridChecksumMatch`, `midChecksumEqualsReplayInitial`; `.probe-s08-year.ts` fields `uninterrupted.stateHash`, `replayFromPersisted.stateHash`, `finalGridChecksumMatch`.

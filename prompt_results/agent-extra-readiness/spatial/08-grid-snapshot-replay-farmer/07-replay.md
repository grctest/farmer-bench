# Stage 7 — Replay

**Question:** stop and replay a seeded season from the persisted record; do restored rasters and
final `stateHash` match the uninterrupted run?

**Contract from docs.** `lat.md/cli-commands.md#Replay, timeline, and diff` (`:37-43`):
`runReplay` dumps metadata, score, day logs, snapshots and grid-restore status; `--resume` with
`--strict` compares resumed state hash to the uninterrupted run and exits 1 on a mismatch.
`lat.md/persistence-formats.md#Grid snapshots` (`:55`):
`restoreGridSnapshotsForReplay` rebuilds rasters through `restoreFieldGrid` + `decodeFieldDelta`
and returns `gridLiveChecksum`.

## What works (source-verified)

- **`restoreGridSnapshotsForReplay`** (`src/farmbench/persistence/grid-snapshots.ts:228-267`) creates
  a fresh world, restores each record via `restoreFieldGrid` (`:243`), overlays each delta via
  `decodeFieldDelta` (`:245-252`), verifies `checksumV2` after overlay through
  `assertRestoredGridChecksum` (`:253-257`, throws on mismatch), and returns `gridLiveChecksum(world)`
  plus `restored`, `verifiedChecksums` and `deltaStats`. This is a real "restored rasters" entry
  point.
- **`createSession` restore** (`src/farmbench/runner/dispatcher.ts#createSession :431-434`) restores
  `options.gridSnapshots` into the live session world with `restoreFieldGrid`. Full rasters are
  already present in the record, so no delta overlay is needed here; a resumed session can tick
  forward with the same dirty bits and thermal history.
- **CLI `replay --resume`** (`src/farmbench/cli/commands/replay.ts#runReplayResume :189-299`):
  reads the newest grid records (`:214`), reads committed snapshots (`:215`), rebuilds a session
  from the last snapshot with `{ gridSnapshots: records }` (`:222-232`), re-simulates by calling
  `invokeTool(session, 'end_phase')` until the target tick (`:248-254`), then emits
  `restoredChecksum`, `resumedChecksum`, `resumedStateHash`, `uninterruptedStateHash` and `equal`
  (`:261-285`). With `--strict`, a mismatch returns exit 1 (`:286`; `strictEqualityRequested :25-27`).
  This is the persona's "final stateHash matches" check, at operator level.
- **CLI default replay** (`:302-406`) builds `gridReplay` (`:356`) and a fresh session (`:358-368`),
  reports `resumedMatches: resumedChecksum === gridReplay.checksum` (`:383-389`). A committed
  test (`tests/unit/engine/grid-tick-wiring.test.ts:783-836`, read only) drives 8 phases, commits,
  resumes from `readLatestGridSnapshots`, and asserts equal `stateHash` and `gridLiveChecksum`
  after 8 more phases in both sessions — static evidence that replay fidelity holds.

## What is broken or missing for the agent

1. **Replay is operator-only; no dispatchable restore.** Neither `invokeTool`
   (`dispatcher.ts#invokeTool :944`) nor the tool registry exposes a replay/restore action; the
   `gridSnapshots` session option is populated only by CLI/tests. The agent cannot stop and replay
   itself — the persona's central step is impossible through the public tool surface.
2. **Default `replay` is restore+checksum, not re-simulation.** `runReplay` (`:302-406`) compares
   grid checksums and dumps saved hashes; it does not re-run decisions. Only `--resume` re-simulates,
   and even then, when the last committed snapshot already sits at the final tick,
   `targetTick === session.tick` so `advancedPhases === 0` and the "final stateHash" comparison is
   between two persisted hashes rather than an independently reproduced run. The doc's caution
   that meaningful hash equality depends on snapshot cadence is worth stating in the tool/CLI
   output.
3. **No SHA-256 verification in the resumed live session.** `createSession` calls
   `restoreFieldGrid` (which checks FNV `checksum`/`checksumV2`) but not
   `assertRestoredGridChecksum`; the SHA-256 `record_hash` was already checked by
   `readLatestGridSnapshots :106` on read, so the chain is sound, but the resumed session's own
   checksum reporting is FNV-only.
4. **No 365-day runtime evidence under `--seed 1`.** The committed tests cover 16 phases
   (`grid-tick-wiring.test.ts`) and a single night (`p1-spatial-realism.test.ts:618-637`).
   `lat.md/scripts-and-tooling.md#scripts/bench` notes the 1,460-tick golden replay shards were
   removed because full-year realism replay is impractically slow. Per operator constraint no
   fixed-seed dispatcher probe was run here, so the persona's full-season replay equality is a
   static expectation, not an observed result.
5. **`--strict` is silently inert without `--resume`.** `runReplay` only forwards `strict` into
   `runReplayResume` when `options.resume === true` (`:324-332`); ordinary `replay --strict`
   ignores it (documented in `lat.md/cli-commands.md :43`). An agent/operator may believe a strict
   equality check ran when it did not.

## Fix

- Add a dispatchable `replay_grid_snapshot` tool that rebuilds a read-only preview world via
  `restoreGridSnapshotsForReplay` and reports checksums/stateHash equality, so the agent can close
  the loop without operator CLI.
- Report `advancedPhases` and snapshot cadence in `replay --resume` output, and refuse to label a
  result "re-simulated" when `advancedPhases === 0`; make `--strict` apply to default replay or
  reject the flag there.
- Add a bounded full-season (or 365-day nightly-cadence) replay evidence artifact if the persona's
  "final stateHash match" is meant to be a published guarantee, rather than relying on short tests.

## Evidence

source-verified + committed-artifact (tests read, not run); runtime-probed: none (probe skipped).

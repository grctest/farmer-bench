# Verification (15 — Field-delta codec farmer)

## Mode

Source-only audit under `prompt_results/_rerun/RULES.md`. The prompt suggests smoke runs, `bun test tests/unit/engine/grid-tick-wiring.test.ts` and a `persistGridSnapshots`/`readLatestGridSnapshots` harness; the batch rules forbid runtime probes, full test suites and check chains, so none were run. Runtime behavior is **not re-probed**; every claim is source-traced.

## Context read

- `README.md` (project root)
- `lat.md/spatial-realism.md#Grid snapshots`
- `lat.md/spatial-internals.md#Delta encoding`
- `lat.md/persistence-formats.md#Grid snapshots`
- Source: `engine/spatial/grid-tick.ts`, `engine/spatial/parallel/snapshot-delta.ts`, `engine/spatial/io.ts`, `engine/spatial/grid.ts`, `persistence/grid-snapshots.ts`, `runner/session-commit.ts`, `runner/dispatcher.ts`, `cli/commands/replay.ts`, `tools/registry/grid.ts`

## Checks performed

- `rg` caller graph for `encodeFieldDelta`, `encodeRecordFieldDelta`, `decodeFieldDelta`, `computeDirtyChunks`, `encodeDelta`, `decodeDelta`, `persistGridSnapshots`, `readLatestGridSnapshots`, `restoreGridSnapshotsForReplay`.
- Read the encode/decode pair end to end, the persistence writer/reader, and the CLI replay caller.
- Compared the persisted record contents with what the delta overlay would reconstruct.

## Environment

No I/O errors (EIO) on the paths read. No files outside the target folder were modified.

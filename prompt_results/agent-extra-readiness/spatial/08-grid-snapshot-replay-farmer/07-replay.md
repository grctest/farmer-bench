# Stage 7 — Replay

`src/farmbench/persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay:163-187` rebuilds live rasters from the newest persisted records into a fresh `createGridWorld()`, applies each layer's chunk deltas over the restored base (`:173-183`), and returns `{world, checksum, restored}`. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

- Normal 10 m field: `restored: ['F-001']`, `restoredEntryChecksum === record.checksum === 'abba862b'`, `replay.checksum === gridLiveChecksum(replay.world) === '362e6fae'`.
- Forced coarsened field (maxGridMB 0.01 → `cellM:10`, warning "cellM 1m → 10m", 1,620 cells): `recordChecksum === restoredChecksum === '95b3b00d'`, mutated moisture cell preserved as `77`, live-world checksum `08697f4d`.

## The remaining gap (F1)

`src/farmbench/cli/commands/replay.ts#runReplay:76-129` stops after printing; it never calls `createSession(run, ..., {gridSnapshots})` and never ticks a resumed season. `dispatcher.ts#createSession:394-397` has the restore hook but no production caller passes `gridSnapshots`. Therefore "final `stateHash` matches the uninterrupted run" remains unproven through the public surface, even though the raster half is proven.

## Verdict

PARTIAL — persisted raster replay is live and verified; season resume is not. Fix: `farmbench replay --resume --until-day N` wired to the existing option.

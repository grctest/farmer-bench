# 8 — Evidence and settlement

A seeded probe verifies snapshot/commit/replay fidelity; a full-season resumed-run equality proof is not available through the public surface.

- `[PROBE]` Evidence collected today: (a) in-memory restore bit-identical with tamper rejection; (b) real `commitPhase` wrote a grid row bound to `snapshotId 2` with 18 layers; (c) persisted read verified SHA-256 and rejected a tampered row; (d) `restoreGridSnapshotsForReplay` returned a checksum equal to the live world. `bun test tests/unit/engine/grid-tick-wiring.test.ts` also passed (17 tests, 8,246 expects).
- `[PROBE]` Not run: a 365-day `--seed 1` season stopped mid-way and replayed to compare final `stateHash` with an uninterrupted run — the public replay path does not resume simulation (stage 7), so this lens reports the checksum-level proof only.
- `[SOURCE]` `lat.md/spatial-realism.md#Grid snapshots:33-37` and `lat.md/persistence-formats.md#Grid snapshots:49-55` promise replay restores exact truth; the source supports raster fidelity but not full-season resumed-state equality.
- `[SOURCE]` `src/farmbench/engine/observe.ts#buildObservation` includes notices and field data but no `gridSnapshot` section; the agent cannot see that a commit occurred or that a replay was verified.

**Works:** persisted replay fidelity is real and observable via `farmbench replay` checksum. **Broken for an agent:** no tool-driven snapshot/restore loop and no resumed-season stateHash equality evidence. **Fix:** add the replay-with-resume CLI path and a `grid_replay_status` tool exposing `{snapshotId, recordHash, liveChecksum, restoredFields, resumedStateHash, uninterruptedStateHash, equal}`.

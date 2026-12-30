# Verification

Re-verification on 2026-12-29 against the current `src/`, `tests/`, `lat.md/` tree and committed reference artifacts. Bun 1.5.0, seed `1`.

## Limitations

- **No live 365-day dispatcher year was run.** A live day costs ~10–30 s in this environment (a single `end_phase` call with the seed-1 field grid takes ~7–25 s), so a full 365-day season is impractical. Year-scale claims use the committed seed-1 reference artifact (`docs/reference/scripted-year-baseline.json`) plus source verification; runtime evidence is limited to fixed-seed short probes (2 days / 4 phases) and the committed unit tests.
- `bun run farmbench smoke --seed 1` is a no-op clock smoke, not a simulation (probe 05), so it supplies no grid evidence.
- The report folder contained no `prior/` or `probes/` directory; nothing was preserved or edited there. Probe sources were run from `/tmp` and are quoted inline.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` | yes | yes | yes | **no** (tests only) |
| `src/farmbench/engine/spatial/grid-tick.ts#encodeRecordFieldDelta` | yes | yes | yes | yes — `grid-snapshots.ts#encodeAllLayerDeltas` |
| `src/farmbench/engine/spatial/grid-tick.ts#decodeFieldDelta` | yes | yes | yes | yes — `grid-snapshots.ts#restoreGridSnapshotsForReplay` |
| `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots` | yes | yes | yes | yes — `snapshot-storage.ts#writeSnapshotImpl` |
| `src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots` | yes | yes | yes | yes — `run-store.ts`, `replay.ts`, `tools/registry/grid.ts` |
| `src/farmbench/persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay` | yes | yes | yes | yes — `cli/commands/replay.ts` |
| `src/farmbench/persistence/grid-snapshots.ts#gridSnapshotStatus` / `getGridStatus` | yes | yes | yes | yes — `replay.ts`, `tools/registry/grid.ts` |
| `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta` | yes | yes | yes | yes — `grid-tick.ts#encodeChunkSlices` |
| `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#decodeDelta` | yes | yes | yes | yes — `grid-tick.ts#decodeFieldDelta` |
| `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks` | yes | yes | yes | **no** (tests/bench only) |
| `src/farmbench/engine/spatial/io.ts#snapshotGrid` | yes | yes | yes | yes — `grid-tick.ts#snapshotFieldGrid` |
| `src/farmbench/engine/spatial/io.ts#restoreGrid` | yes | yes | yes | yes — `grid-tick.ts#restoreFieldGrid` |
| `src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid` | yes | yes | yes | yes — `runner/session-commit.ts#snapshotSessionGrid` |
| `src/farmbench/engine/spatial/grid-tick.ts#restoreFieldGrid` | yes | yes | yes | yes — `dispatcher.ts#createSession` |

## Live caller chain (confirmed by probe 02)

`invokeTool(end_phase)` → `phase-advance.ts#commitSessionPhase` → `session-commit.ts#commitSessionPhase` → `snapshotSessionGrid` → `snapshotFieldGrid` → `io.ts#snapshotGrid` → `run-store.ts#commitPhase` → `writeSnapshotImpl` → `persistGridSnapshots` → `encodeAllLayerDeltas` → `encodeRecordFieldDelta` → `encodeChunkSlices` → `snapshot-delta.ts#encodeDelta`.

Replay: `replay.ts` → `readLatestGridSnapshots` → `restoreGridSnapshotsForReplay` → `restoreFieldGrid` → `decodeFieldDelta` → `decodeDelta` + `assertRestoredGridChecksum`.

## Fixed-seed probes (`runtime-probed`, seed 1)

| Probe | Command | Observed |
|---|---|---|
| 01 orientation | `bun /tmp/probe-delta2.ts` (tick 0) | `snapshotId:1`, `snapshotLayers:0`, `liveGrid:null` |
| 02 dirty + persistence | `bun /tmp/probe-dirty.ts` | step0/1: 18 layers / 936 chunks / 2,912,400 delta cells; step2 (Night): 0 dirty; `grid-chunk-delta-v1` persisted with `record_hash` |
| 03 encode size + decode | `bun /tmp/probe-delta2.ts` (tick 1) | `record_json` 36,314,470 B vs 11,649,600 B raw base; `deltaCells` 2,912,400; geometry mismatch + corrupt payload throw; `DELTA_EQ_BASE true` |
| 04 replay | `bun /tmp/probe-field-delta.ts`, `probe-delta2.ts` | `restoreGridSnapshotsForReplay` checksum == live checksum (`b657016d` at tick 1, `c0730ab2` at tick 4); resume `stateHash`/checksum match |
| 05 smoke | `bun run farmbench smoke --seed 1` | `kind: m0_noop_clock_smoke`, phasesAdvanced 4, no mechanics |

## Committed unit tests

`bun test tests/unit/engine/grid-tick-wiring.test.ts` → **14 pass / 4 fail** (exit 1, ~139 s):

- pass: `moisture delta round-trips the dirty-chunk slices`, `mid-season persisted replay equals uninterrupted season`, snapshot round-trip/tamper, Night-close parity, shard determinism, half-field burn.
- fail: `§B gate: standard stays bit-identical > standard state returns by reference, allocates nothing, warns nothing` (`gridTickEnabled` is `true` on the default state), `standard 4-tick run is deterministic and notice-free`, `§B acceptance: 1-zone uniform ≡ legacy scalar` (`missing zone mean`), `§B slot order ... planted zone stands accrue GDD` (`qualityAccumulator` null). None are in the delta encode/decode assertions, but they mean the suite is not green on this checkout.

`tests/unit/engine/p1-spatial-realism.test.ts` contains `P1 persisted chunk deltas restore in replay` covering `gridSnapshotStatus` + `restoreGridSnapshotsForReplay` (source-verified; not re-run in this pass).

## lat.md references

| Reference | Resolved | Accuracy note |
|---|---|---|
| `lat.md/spatial-realism.md#Grid snapshots` | yes | claims the tick produces deltas via `encodeFieldDelta`; live encoder is `encodeRecordFieldDelta` in persistence, `encodeFieldDelta` is uncalled |
| `lat.md/spatial-internals.md#Delta encoding` | yes | same `encodeFieldDelta` attribution; "clean chunks ... carry no bytes" is true of the inner payload but the base is still fully stored |
| `lat.md/persistence-formats.md#Grid snapshots` | yes | matches the live persistence path (`persistGridSnapshots`, `readLatestGridSnapshots`, `restoreGridSnapshotsForReplay`, `getGridStatus`) |

## Summary

- Symbol anchors checked: 14; missing: 0; zero-live-caller: 2 (`encodeFieldDelta`, `computeDirtyChunks`).
- Runtime probes: 5 fixed-seed probes executed; 365-day live run not executed (see Limitations).
- Year-scale artifact: `docs/reference/scripted-year-baseline.json` (seed 1 completed, -$230,459.70, 0 harvested lots, no grid telemetry).
- Overall verdict: **Partially ready**.

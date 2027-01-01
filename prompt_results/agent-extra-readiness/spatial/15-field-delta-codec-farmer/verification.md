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

---

# Re-verification after implementation (2027-01-01)

Every command below was run against the fixed tree. Only the touched files were type-checked (a temporary scoped `tsconfig.field-delta-check.json`, removed afterwards); the full test suite was not run.

## Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/field-delta-codec.test.ts` (new regression file, 4 tests) | **pass** — 4 pass / 0 fail (6.2 s) |
| `bun test tests/unit/persistence/run-store.test.ts -t "grid snapshots"` | **pass** — 1 pass / 12 filtered (13.7 s) |
| `bun test tests/unit/engine/grid-tick-wiring.test.ts -t "delta round-trips"` | **pass** — 1 pass (4.7 s) |
| `bun test tests/unit/engine/grid-tick-wiring.test.ts -t "mid-season persisted replay"` | **pass** — 1 pass (52.5 s) |
| `bunx tsc --noEmit -p tsconfig.field-delta-check.json` (scoped: `io.ts`, `grid-tick.ts`, `grid-snapshots.ts`, `dispatcher.ts`, `registry/grid.ts`, `smoke.ts`, `run-manager.ts`, `scripted.ts`, `reference-year-common.ts`) | **pass** — no diagnostics |
| `bunx biome check <9 touched src files>` and `--write` on the two new/edited test + script files | **pass** — 0 errors (pre-existing shadowing warnings only) |
| `bun run lat check` | **309 errors, all pre-existing** (missing sections in `lat.md/tests/**`, over-long lead paragraphs, and 5 broken `spatial-nutrients-spray-health.ts` links in `spatial-internals.md`); **no new error** names any symbol added or edited here |
| `bun run farmbench smoke --seed 1 --grid --snapshot --cellM 10` | **pass** — `lastNightClosedChunkIds: [0,1]`, `recordHash: 51773c22…`, `persistedGridCodec {snapshotId:5, records:1, replayChecksum:"ed424851", liveChecksum:"ed424851", replayMatchesLive:true}` |
| `bun /tmp/probe15-check.ts` (managed run, seed 1, `cellM` default 1 m: tick 0 → 1 day) | **pass** — see probe table |
| `bun /tmp/probe15-observe.ts` (tick 0 orientation: `get_observation` + `verify_grid_replay` + `get_grid_status`) | **pass** — see probe table |
| `bun /tmp/probe15-tools.ts` (`verify_grid_replay` + `get_grid_delta` after one phase) | **pass** — see probe table |
| `bun /tmp/probe15-year-dispatcher.ts` (365-day dispatcher year, persisted run store, `cellM: 10`) | **pass** — 365 days / 1460 ticks / 367 snapshots in 329.6 s; `replayChecksum == liveChecksum` |

## Fresh probes (`runtime-probed`, seed 1)

| Probe | Observed |
|---|---|
| orientation (tick 0, managed run) | `ORIENT0 {"snapshotId":1,"layers0":18,"recordHash":"93dff6e7…","snapshotChecksumV2":"c8ff9092","closed":0}`; `get_observation.gridSnapshot = {snapshotId:1, checksum, enablingTool:"get_grid_status", replayTool:"verify_grid_replay"}`; `verify_grid_replay → {verified:true, matches:true, persistedChecksum:"199d3bc4", liveChecksum:"199d3bc4"}` |
| base pruning + snapshot size | `MANAGED_CREATE_MS 3047`; STEP0 record 27,777,107 B (was 36,408,701 B), STEP1 27,867,608 B, Night STEP2 18,022,152 B; `deltaStats` STEP0/1 `{layers:18, chunks:936, cells:2,912,400}`, STEP2 `{layers:18, chunks:0, cells:0}` |
| nightly checkpoint | `STEP2 … "closed":52` — the Night record carries `lastNightClosedChunks` (52 chunks) beside the empty dirty set; `get_grid_status.lastNightClosedChunkIds` matches |
| restore paths | `REPLAY {"replayChecksum":"82809653","liveChecksum":"82809653","liveMatch":true,"resumeChecksum":"82809653","resumeMatch":true}` (after 2 days: replay, live and resumed session all agree) |
| live delta tools | `verify_grid_replay` → `liveDeltas:[{fieldId:"F-001",layer:"moistureMm",dirtyChunks:2,deltaChecksum:"f94250ed"}]`, `matches:true`; `get_grid_delta` → `gridChunks:[0,1], chunkLens:[1280,340]` at `cellM: 10` |
| year scale | `YEARDISPATCHER {"phases":365,"clock":{"yearIndex":1,"day":1,"phase":"morning","ticks":1460},"snapshotId":367,"records":1,"replayChecksum":"ebca03b5","liveChecksum":"ebca03b5","replayMatchesLive":true}` |

## Regressions covered by the new test file

`tests/unit/engine/field-delta-codec.test.ts` (8 192-cell field, 2 chunks):

1. *the stored base prunes dirty chunk cells and the delta restores them* — asserts the dirty chunk's cells are `0` in the stored base, the clean chunk is intact, and `restoreGridRecord` reproduces the live raster (F-02).
2. *a tampered delta or stored base fails closed on restore* — a corrupted `payloadB64` and a bumped clean base cell both throw (F-01 + F-02).
3. *session resume overlays the persisted deltas instead of restoring base-only* — `createSession(..., { gridSnapshots })` matches the replay world checksum (F-01).
4. *the Night close keeps its written chunk list beside the empty dirty set* — the Night record's delta is empty, `gridSnapshotStatus.closedChunkIds` equals `lastNightClosedChunks`, and the replay checksum still matches the live world (F-03).

## Remaining limits

- The full `tests/unit/engine/grid-tick-wiring.test.ts` file was not re-run (139 s, and its 4 pre-existing failures are unrelated); the two delta assertions named in this report were re-run individually and pass.
- `docs/reference/scripted-year-baseline.json` was not regenerated (a 365-day 1 m sweep costs ~80 min per seed). Its schema accepts the new optional `gridEvidence`/`gridCodec` fields.
- The 365-day dispatcher probe ran at `cellM: 10` (2 chunks) to stay inside the time budget; the `cellM: 1` geometry path is covered by the shorter probes and the unit tests.

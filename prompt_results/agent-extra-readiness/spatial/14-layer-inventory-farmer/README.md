# Audit index — layer-inventory farmer (spatial/14)

**Verdict: FAIL.** The 18-layer inventory is allocated, checksummed and snapshotted, but most declared layers are never advanced or read by a live tick, the checksum exposed by `get_grid_status` is a stale nightly value, and persisted replay zeroes clean chunks.

**Lens.** Whether every declared layer and quality channel is allocated, advanced, hashed, persisted and observable under a fixed seed — not general profitability.

**Method.** All non-test `lat.md` docs + root `README.md` read first. Source chains traced with `grep`/direct reads. Runtime probes executed with Node 26's native TS loader (`bun` is NOT on PATH; `bun run farmbench smoke --seed 1` could not be executed — see `findings-and-fixes.md` for that blocker). Probe scripts lived in `/tmp/opencode/` only; no repo file outside these output folders was modified.

## Documents

| Stage | File | Outcome |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partial — tool exists but does not expose layer values |
| 2. Allocation | [02-allocation.md](02-allocation.md) | Pass — all 18 layers + 6 channels allocated |
| 3. Advancement | [03-advancement.md](03-advancement.md) | **Fail — most layers never advance** |
| 4. Hashing | [04-hashing.md](04-hashing.md) | Pass for layers; checksum exposed is stale |
| 5. Persistence | [05-persistence.md](05-persistence.md) | Snapshot pass; persisted replay **fails** |
| 6. LOD estimate | [06-lod-estimate.md](06-lod-estimate.md) | Pass — 27 estimate = 27 real arrays |
| 7. Live callers | [07-live-caller.md](07-live-caller.md) | **Fail — dead layers/helpers** |
| 8. Evidence/settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Fail — no observable full-inventory evidence |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 5 severity-ranked findings |

## Key source anchors

- `lat.md/spatial-realism.md#Grid truth` (18 SoA layers + 6 running-day accumulators).
- `lat.md/spatial-internals.md#Cell addressing and hashing` / `#Grid IO`.
- `src/farmbench/engine/spatial/layers.ts:23` `QUALITY_CHANNELS`, `:36` `LAYER_NAMES`, `:97` `allocFieldGrid`.
- `src/farmbench/engine/spatial/grid.ts:291` `hashCells`.
- `src/farmbench/engine/spatial/grid-tick.ts:120` `GRID_ESTIMATE_LAYERS`, `:819` `applyGridTickToState`, `:209` `gridLiveChecksum`.
- `src/farmbench/engine/spatial/io.ts:42` `snapshotGrid`, `:80` `restoreGrid`.
- `src/farmbench/persistence/grid-snapshots.ts:163` `restoreGridSnapshotsForReplay`.

Labels used throughout: **source-verified** = exact file/symbol/line chain; **runtime-probed** = executed locally under Node 26 with recorded output; **not probed** = probe attempted but blocked (documented explicitly).

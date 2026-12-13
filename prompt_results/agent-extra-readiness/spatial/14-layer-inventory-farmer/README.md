# 14 — Layer-inventory farmer (agentic-readiness audit)

Lens: **every declared layer and quality channel is allocated, advanced, hashed and persisted, not just moisture** for a 365-day, fixed-seed (`--seed 1`) AI farmer.

Audit mode: **source-only** (per `_rerun/RULES.md`). The prompt suggests a smoke run, `bun test` and a tick bench; the batch rules forbid runtime probes and test/check chains, so none were run. Runtime behavior is **not re-probed**; findings cite file/symbol pairs and live-caller chains.

## Verdict

**Partial.** Allocation, hashing and persistence are complete:

- `allocFieldGrid` allocates one `Float32Array` per name in `LAYER_NAMES` (18), six `runningDayQ` channels, two tick weights and `qDay` (`src/farmbench/engine/spatial/layers.ts:96-130`);
- Night checksums hash all 18 layers (`hashCells`, `src/farmbench/engine/spatial/grid.ts:295`; caller `refreshChecksum`, `grid-tick.ts:523-530`), and `gridLiveChecksum` also folds weights, running channels and `qDay` (`grid-tick.ts:253-285`);
- `snapshotGrid` persists every layer, every channel, both weights, `qDay`, dirty bits and a v2 checksum (`src/farmbench/engine/spatial/io.ts:83-122`), and `persistGridSnapshots` encodes every layer (`src/farmbench/persistence/grid-snapshots.ts:53-84`).

What fails the lens:

- **Advancement:** by default only N/P/K, moisture, compaction, pH, OM, GDD, spray deposit and damage are written; `emergence01`, `weedSeedbank01` and the six `q*` rasters stay at seed values unless the opt-in reserved-kernel seam is on (`lat.md/spatial-realism.md#Grid truth`; `run-config.ts#reservedRasterKernelsEnabled`).
- **Observability:** no tool returns layer or channel values. `get_grid_status`'s description promises "cells page at 25", but the implementation returns only field/grid summaries, zone moisture means and persisted delta metadata (`src/farmbench/tools/registry/grid.ts:134-256`).

Severity counts: **2 high, 1 medium, 2 low** (see `findings-and-fixes.md`).

## Documents

| Stage | Document |
|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) |
| 2. Allocation | [02-allocation.md](02-allocation.md) |
| 3. Advancement | [03-advancement.md](03-advancement.md) |
| 4. Hashing | [04-hashing.md](04-hashing.md) |
| 5. Persistence | [05-persistence.md](05-persistence.md) |
| 6. LOD estimate | [06-lod-estimate.md](06-lod-estimate.md) |
| 7. Live caller | [07-live-caller.md](07-live-caller.md) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification notes | [verification.md](verification.md) |

## Design context used

- `lat.md/spatial-realism.md#Grid truth`, `#Grid snapshots`
- `lat.md/spatial-internals.md#Cell addressing and hashing`
- `README.md`

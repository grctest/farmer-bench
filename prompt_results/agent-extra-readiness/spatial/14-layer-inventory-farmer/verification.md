# Verification (14 — Layer-inventory farmer)

## Mode

Source-only audit under `prompt_results/_rerun/RULES.md`. The prompt suggests a `--seed 1` smoke run, `bun test tests/unit/engine/grid-tick-wiring.test.ts` and `bun scripts/bench/tick-bench.ts`; the batch rules forbid runtime probes, full test suites and check chains, so none were run. Runtime behavior is **not re-probed**; every claim is source-traced.

## Context read

- `README.md` (project root)
- `lat.md/spatial-realism.md#Grid truth`, `#Grid snapshots`
- `lat.md/spatial-internals.md#Cell addressing and hashing`, `#Level of detail`
- Source: `engine/spatial/layers.ts`, `engine/spatial/io.ts`, `engine/spatial/grid.ts`, `engine/spatial/grid-tick.ts`, `engine/spatial/parallel/lod.ts`, `engine/run-config.ts`, `persistence/grid-snapshots.ts`, `tools/registry/grid.ts`

## Checks performed

- Enumerated `LAYER_NAMES` (18) and `QUALITY_CHANNELS` (6) and reconciled `GRID_ESTIMATE_LAYERS` (29) with `FieldGrid` (27) + entry thermal arrays (2) and `gridMemoryBytes`.
- `rg` for writes/reads of each raster name in `grid-tick.ts`; confirmed `emergence01`/`weedSeedbank01`/`q*` writes are inside the reserved-kernel branch.
- Traced `snapshotGrid` → `persistGridSnapshots` → `restoreGrid` and the checksum coverage of each.
- Read the `get_grid_status` handler against its own description.

## Environment

No I/O errors (EIO) on the paths read. No files outside the target folder were modified.

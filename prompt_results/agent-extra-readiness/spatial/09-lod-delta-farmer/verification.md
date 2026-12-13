# Verification (09 — LOD-delta farmer)

## Mode

Source-only audit under `prompt_results/_rerun/RULES.md`. No app, dispatcher probe, full test suite, check chain or live model provider was run. Runtime behavior is **not re-probed**; all claims are source-traced with file/symbol citations.

## Context read

- `README.md` (project root)
- `lat.md/spatial-internals.md` (Level of detail, Delta encoding, Grid IO)
- `lat.md/spatial-realism.md` (Grid truth, Grid snapshots)
- `lat.md/simulation.md` (Phase clock, Determinism)
- `lat.md/tool-domains.md` / `lat.md/tool-plumbing.md` (grid tool entry)
- Source: `engine/spatial/parallel/lod.ts`, `engine/spatial/parallel/snapshot-delta.ts`, `engine/spatial/grid-tick.ts`, `engine/spatial/grid.ts`, `engine/spatial/layers.ts`, `engine/scenario.ts`, `engine/run-config.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `tools/registry/grid.ts`, `runner/session-commit.ts`, `persistence/grid-snapshots.ts`, `cli/commands/replay.ts`

## Checks performed

- Caller graphs via `rg` for `decideLOD`, `estimateGridMB`, `lodBriefingWarning`, `enforceLOD`, `DEFAULT_MAX_GRID_MB`, `computeDirtyChunks`, `encodeDelta`, `decodeDelta`, `encodeFieldDelta`, `encodeRecordFieldDelta`, `decodeFieldDelta`, `restoreGridSnapshotsForReplay`.
- Arithmetic: 29 layers × 4 B; 40-acre and 240-acre field estimates vs the 256 MB cap.
- `maxGridMB` plumbing search across runner, CLI and tools.

## Environment

No I/O errors (EIO) encountered on the paths read. No files outside the target folder were modified.

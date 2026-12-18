# Stage 1 — Orientation

**Question (prompt §3.1):** under `--seed 1`, does the agent see snapshot ids,
checksums and a replay path before it acts?

## Docs consulted

- `lat.md/spatial-realism.md#Grid snapshots` — snapshot/restore round-trip, FNV +
  `checksumV2`, `gridLiveChecksum` lets operators compare live state across
  sessions, fixed `GRID_TICKS_PER_YEAR` cadence.
- `lat.md/persistence-formats.md#Grid snapshots` — records bound to phase commits,
  `getGridStatus` reports dirty chunk ids without decoding rasters.
- `lat.md/cli-commands.md#Replay, timeline, and diff` — `replay` / `--resume` /
  `--strict` / `--until-day` flags.
- `lat.md/tool-plumbing.md` / `lat.md/tool-catalog.md` — the public tool registry.

## What works

- `get_grid_status` is a registered public tool: `src/farmbench/tools/registry.ts:135`
  spreads `gridToolEntries`; `src/farmbench/tools/registry/grid.ts:134-256` defines
  it with `phase: '*'`, `readOnly: true`, and description promising "the persisted
  snapshot id, layer, delta checksum and dirty-chunk ids when a run store is attached."
- Its `invoke` binds `snapshot` from `getGridStatus(db, runId)` (`grid.ts:167-172`)
  and emits, per field, `snapshotId`, `layer`, `deltaChecksum` (from
  `record.deltas[].delta.checksum`, `grid.ts:178-185`), and `dirtyChunkIds`
  (`grid.ts:231-240`), plus top-level `snapshotId` (`grid.ts:251`). The live branch
  also exposes `liveChecksum`, `checksum`, LOD/tick telemetry (`grid.ts:98-131`).
- A replay path exists on the CLI surface: `src/farmbench/cli.ts#runCli` routes
  `replay <dir>` with `--resume`, `--until-day`, `--strict`, `--frames`, `--offset`,
  `--limit` (see `lat.md/cli-commands.md:43`, implemented in
  `src/farmbench/cli/commands/replay.ts`).

## What is broken or missing for an agent

- **No proactive orientation.** `buildBriefing` in `src/farmbench/engine/observe.ts:4715`
  has no grid-snapshot id, checksum, or replay-path line (source-wide grep for
  `grid|snapshot|replay|checksum` in that module returns only NAV "snapshot"
  mentions). The agent must discover and call `get_grid_status` itself; the
  snapshot/replay seam is on-demand, not part of "before it acts" orientation.
- **`get_grid_status` needs a store attached.** `grid.ts:169-172` returns
  `snapshot = null` unless both `gridContext.db` and `gridContext.runId` are set;
  with no store the snapshot/layer/chunk/checksum block is empty. A plain in-memory
  session sees live telemetry only.
- **Codec identity/geometry is not exposed (L2).** The tool reports a checksum and
  dirty-chunk ids but not `kind`, `cellsPerChunk`, `chunkLens`, or the record hash.
  The committed UX spec calls this out: `ux_playwright/specs/extra-prompts/spatial/15-field-delta-codec-farmer.e2e.ts:60,112,134`.
  An agent cannot name the writing codec or count chunks from the tool.

## Fix

- Add a short "grid truth" line to the Morning briefing (snapshot id, live grid
  checksum, replay command hint) sourced from `sessionSpatialTelemetry`/`gridSnapshotStatus`.
- In `get_grid_status` (`tools/registry/grid.ts:231-240`), add `kind`, `cells`,
  `cellsPerChunk`, `chunkLens`, and the persisted `record_hash` from the
  `grid-chunk-delta-v1` record so a codec mismatch or lost chunk is observable in a
  seeded run.

**Evidence label:** source-verified (runtime smoke probe skipped per operator).

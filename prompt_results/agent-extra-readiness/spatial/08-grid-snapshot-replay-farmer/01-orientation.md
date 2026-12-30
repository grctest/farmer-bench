# Orientation

## Question

Under `--seed 1`, does the agent see grid snapshot ids, checksums and a replay path through the public tool surface?

## Contracts (docs)

- [lat.md/spatial-realism.md#Grid snapshots](../../../../lat.md/spatial-realism.md) — snapshots round-trip a field with an FNV checksum plus `checksumV2`, and are bound to phase commits.
- [lat.md/tool-plumbing.md#Grid observability tool](../../../../lat.md/tool-plumbing.md) and `#get_grid_status entry` — `get_grid_status` is the single `observe`-domain grid tool, read-only, phase `*`, paginated to 25 rows; it overlays persisted snapshot id, per-layer dirty chunk ids when a run store is attached.
- [lat.md/architecture.md#Run lifecycle](../../../../lat.md/architecture.md) — `endPhase` is the engine boundary, run-store commits phases.

## What the code does

- `src/farmbench/tools/registry/grid.ts#gridToolEntries` registers `get_grid_status` (order 1.7, `readOnly`, `phase: '*'`). It calls `getGridStatus(db, runId)` and `readLatestGridSnapshots(db, runId)` when `db` + `runId` are present in the tool context, and returns per-layer `deltaChecksum` + `dirtyChunkIds` in `snapshotLayers`.
- `src/farmbench/runner/dispatcher.ts` (tool context, ~L1580-1600) supplies `db: session.persistence.store.db` and `runId` only when `session.persistence` exists.
- `src/farmbench/engine/observe.ts#buildObservation` has no grid/snapshot/checksum/replay projection.
- No tool in `src/farmbench/tools/registry/` takes a snapshot, restores one, or replays a run (`rg` over all registered `name:` literals: only `get_grid_status` and `report_grid_outage` match grid/snapshot/replay).

## Fixed-seed probe

`probes/probe-01-orientation.seed1.ts` (output `probe-01-orientation.seed1.out`), `seed = "1"`, one field `F-001` (161,800 cells at 1 m).

| Observation | Result |
|---|---|
| Tool names matching `grid|snapshot|replay|restore|delta` | `get_grid_status`, `report_grid_outage` |
| `buildObservation` mentions `grid`/`snapshot`/`checksum`/`replay` | **all false** |
| `get_grid_status` before any commit (with run store) | `snapshotId: 1` (opening snapshot), no grid layers |
| After one `end_phase` → `get_grid_status` | `snapshotId: 2`, 18 `snapshotLayers`, each with `deltaChecksum` and `dirtyChunkIds`, `liveGrid.liveChecksum = b657016d` == `gridLiveChecksum(session.gridWorld)` |

## What works

- After a phase commit the agent can read a snapshot id, one delta checksum and the dirty-chunk ids per layer, plus a whole-world live checksum, through `get_grid_status`.
- The response is bounded (geometry only, 25-row page) and never dumps raster bytes.

## What is broken or missing for an AI agent

- **No replay path on the tool surface.** The persona ("stop and replay from the persisted record") has no tool to trigger it: `replay` is CLI/operator-only (`src/farmbench/cli/commands/replay.ts`). `invokeTool` has no replay action; the only restore seam is the internal `createSession(..., { gridSnapshots })` option (`dispatcher.ts` L240-249, L443-445), called by the CLI, Elysia session manager and season attempt — never by an agent call.
- **Orientation is silent by default.** The main observation (`buildObservation`) says nothing about grid snapshots or checksums, so the agent must already know to call `get_grid_status`; nothing in the observation points to the enabling tool.
- **Snapshot truth disappears without persistence.** `get_grid_status` returns `snapshotId: null` and no `snapshotLayers` when `session.persistence` is absent (the handler only reads snapshot state when `db`/`runId` are in context).

## Fix

- Add a bounded `gridSnapshot` summary to `buildObservation`: `{ snapshotId?, liveChecksum, lastFieldCount }` plus `enablingTool: 'get_grid_status'`, or at minimum surface the checksum on the field view.
- Decide and document the replay contract: either expose an agent-safe read/verify tool (`get_grid_replay_status`) or state in the tool description and docs that replay is operator-only.

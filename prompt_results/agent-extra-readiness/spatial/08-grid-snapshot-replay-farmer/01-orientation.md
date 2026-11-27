# 1 — Orientation (seed 1)

A seed-1 agent can read snapshot ids and per-layer dirty chunks through `get_grid_status`, but it cannot initiate a snapshot/replay from a tool and does not see the live raster checksum in the tool payload.

- `[PROBE]` `bun run farmbench smoke --seed 1` advances four phases and ends at day 2 / morning / tick 4. It is clock plumbing only; no grid is allocated under `standard`.
- `[SOURCE]` `get_grid_status` is registered in `src/farmbench/tools/registry/grid.ts:78-183` with `readOnly:true`, `phase:'*'`. Its data payload (`:171-180`) has `grids`, `total`, `nextCursor`, `snapshotId`; each row (`:143-168`) has `fieldId`, `grid` geometry, `liveGrid`, `activeOrders`, `dirtyZones`, `snapshotLayers` (layer + dirty chunk ids). The prompt's cited `src/farmbench/tools/registry/observability.ts#get_grid_status` is stale — the tool lives in `grid.ts`.
- `[SOURCE]` `liveGridSummary` (`grid.ts:39-75`) returns `{cellM, checksum, moistureMm, zoneMoistureMm}` but only when `context.gridWorld`, `context.seed`, and `context.rollupCache` are all present; otherwise it returns `null`. A read-only agent session with a persisted store but no live world sees `liveGrid: null`.
- `[SOURCE]` `src/farmbench/cli/commands/replay.ts:80-129` is the only public replay surface; there is no `snapshot_grid`/`replay_grid` dispatcher tool. `src/farmbench/tools/input-schema-fallbacks.json` normalizes `fieldId`/`zone_id` but has no snapshot args.

**Works:** snapshot id and dirty-chunk ids are observable; replay exists as a CLI command. **Broken for an agent:** it cannot request a snapshot mid-season from a tool, and the live checksum needed to verify fidelity is conditional on hidden context. **Fix:** add `snapshot_grid` and `replay_grid` read/action tools and always include `liveChecksum` plus `lastNightClosed` in `get_grid_status` when a store/world is attached.

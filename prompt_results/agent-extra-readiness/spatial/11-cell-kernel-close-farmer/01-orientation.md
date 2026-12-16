# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see grid geometry, per-cell quality channels and the last closed day before it acts?

## What works

- **source-verified** `get_grid_status` (`tools/registry/grid.ts:60-115`) reports `cellM`, checksum and live checksum, per-zone moisture means, `lastNightClosed`, LOD state and rollup-cache stats read from `lastGridTickStats`/the grid world.
- **source-verified** `get_field_status`/`get_zone_detail` report field and zone crop state and grid geometry (`observability.ts:1290-1370`).
- **source-verified** the grid day-close receipt (`GridFieldStats`) carries `qDayByZone`, `nutrientQByZone`, `fieldQDay`, `closed` and `burn` (`grid-tick.ts:1440-1450`).

## Gaps

- Per-cell quality channels (`qWater` ... `qManagement`) and the per-zone qDay means are not exposed through any agent tool; the grid tool shows moisture means and the stats only.
- `lastGridTickStats` is process-global (last tick), so a multi-session process can show another run's stats.

## Fix

- Publish the bounded per-zone qDay/nutrient means and the last-close receipt per field in the grid status tool, and scope `lastGridTickStats` to the session.

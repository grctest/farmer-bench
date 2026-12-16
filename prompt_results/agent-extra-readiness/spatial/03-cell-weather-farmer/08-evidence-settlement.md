# Stage 8 — Evidence and settlement

Question: does the probe show per-cell weather changing grid state and downstream outcomes, or is the field advisory-only?

## What works

- **source-verified** per-cell weather changes persisted grid state every dirty tick: moisture, GDD, spray deposit, damage and the running-day quality channels, which close to `qDay` and roll up to zone means (`grid-tick.ts:990-1170,1330-1445`).
- **source-verified** the values are deterministic functions of seed/day/chunk/cell (stage 2), so two probes at the same seed/day are bit-identical by construction.
- **source-verified** `GRID_LOD_DOWNGRADE` reaches the agent briefing; the grid day-close receipt captures `qDayByZone`, nutrient means and burn summaries.

## Gaps

- The receipt (`GridFieldStats.qDayByZone`, `nutrientQByZone`, burn) is not surfaced through any agent tool (grep shows only `grid-tick.ts`), so the agent can see the LOD warning but not what the weather did to quality.
- No committed test asserts the `cellM`-specific swath band or drift effect on deposit end to end from a tool-driven order.

## Fix

- Expose the bounded receipt fields in `get_field_status`/`get_zone_detail` and add a fixed-seed probe test for the drift→deposit→damage chain.

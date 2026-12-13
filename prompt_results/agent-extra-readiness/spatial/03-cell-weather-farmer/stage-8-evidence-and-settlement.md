# Stage 8 — Evidence and settlement

Question: does the probe show per-cell weather changing grid state and downstream outcomes, or is the field advisory-only?

## What source supports

- Per-cell precip/temp/hail are written into real state: `layers.moistureMm`, `layers.gddAccum`, `runningDayQ` channels (`grid-tick.ts:752-930`).
- Night close produces `GridFieldStats.qDayByZone`, `nutrientQByZone`, `fieldQDay` and a checksum (`grid-tick.ts:962-1080`), surfaced by `get_grid_status` (`tools/registry/grid.ts`).
- `q_day` is a settlement input: harvest yield/quality (`crop-completion-harvest.ts`) and NAV (`zoneCropValues`).
- The LOD downgrade notice is agent-visible in the Morning briefing.

## What cannot be claimed

- No `--seed 1` probe comparing two `cellDelta` calls was run in this audit, so determinism is argued from purity and key coordinates, not measured.
- No agent-facing readout exposes per-cell weather or GDD; only aggregate `q_day` and moisture.
- Drift exposure has no observable effect in a fresh run (stage 7).

## Assessment

The per-cell weather path is functional and settled at the aggregate level, not advisory-only. It is not directly observable per cell, and the drift half is a dead-end until spray deposit is seeded.

Runtime behavior: **not re-probed**.

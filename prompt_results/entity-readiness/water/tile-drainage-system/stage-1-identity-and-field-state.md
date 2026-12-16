# Stage 1 — Identity and field state (tile drainage)

Verdict: **Fully functional** [source-verified].

- Per-field drainage state: `DEFAULT_TILE_SYSTEM` (15 m, 1.1 m, 12 mm/day, 95,000¢/acre), `validateTileSystem`, `get_drainage_status` exposing installed grid, condition and effective coefficient.
- Trace: `tile-drainage.ts`, `tools/registry/infrastructure.ts`.

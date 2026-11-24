# Stage 3 — Stocking (v4)

**Works.** `stockFishPond` charges fingerlings + feed and enforces `MAX_FINGERLINGS_PER_ACRE = 500` (`src/farmbench/engine/animal-enterprises.ts:37,450-507`); the tool schema exposes `pondId` (light probe: `stock_fish_pond` advertised). `manage_fish_pond` care is now properly schema'd with `pondId` (`src/farmbench/tools/input-schema-fallbacks.json`, N3 FIXED).

**Still-open.** `POND_WATER_L_PER_ACRE_DAY` (`:45,341`) is written but never checked against `state.water`/`state.power` (N7 residual), and the season window (`POND_SEASON_START_DAY`/`END_DAY`) is notice-only with no gate in stock (N8). Stocking at the published constants is strictly value-destroying (F1). Source-verified, runtime not re-probed.

# Stage 1 — Orientation

**Question:** does the agent see daily weather, THI/wind-chill, danger thresholds and herd exposure?

**Design intent:** `lat.md/weather.md#Daily weather` publishes seeded tMax/tMin/RH/wind; `lat.md/livestock-systems.md:45` says thermal hazards are never opt-in.

**Source-verified surfaces:**
- `src/farmbench/engine/weather.ts#dailyWeather` (`:319`) and `#weatherForRunDay` (`:1586`) are the seeded truth; `weatherForRunDay` consumes the climate regime.
- `src/farmbench/engine/observe.ts:896-900` declares per-herd `thi`, `windChillC`, `heatDanger`, `coldDanger`, `thermalThreshold`.
- `src/farmbench/engine/observe-views.ts:2102-2124` computes them from `weatherView.tMaxC`, `relativeHumidityPct`, `tMinC`, `windMs` inside `projectHerdBlocks` (`:2053`), which is called by `buildObservationContext` at `:2406` — so they are in `buildObservation` (not a dead type).
- `src/farmbench/tools/registry/foundation.ts:395-410` independently computes the same five fields for `get_herd_status` (`:112`).

**Assessment:** Fully oriented. The agent gets both the raw weather and the derived indices in the default observation. `get_herd_status` duplicates the derivation but uses the same engine helpers, so values agree (unlike the predation/dairy duplicate projections).

**Fix:** none for orientation; see F2 for deduplication hygiene.

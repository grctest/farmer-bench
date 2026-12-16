# Stage 8 — Drainage and water (`river_bottom_80`)

Verdict: **Fully functional** [source-verified].

- `installTile` with the 15 m/1.1 m/12 mm-per-day/95,000¢-per-acre default; `tileDrainageForSoilWater`, `drainedWaterloggingFactor` (WFPS 0.55–0.8), `drainageTrafficabilityGain` (cap 0.25), blowout probability/apply/repair (8%), `drainageNightEffects`.
- `get_drainage_status`/`repair_tile` expose and repair failures.
- Trace: `src/farmbench/engine/tile-drainage.ts`, `tools/registry/infrastructure.ts`.

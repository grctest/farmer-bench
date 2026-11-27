# Stage 3 — Tile drainage relief and field reopening

**Verdict: FUNCTIONAL — drainage removes water and reopens fields.**

- `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` (`:216-231`) computes the excess above field capacity (adjusted by controlled retention) and passes it to `#dailyTileDrainageMm` (`:199-208`), capped by `#effectiveDrainageCoefficientMmPerDay` (`:178-196`). This depth is fed into `updateSoilWithFlux` at `src/farmbench/engine/agronomy-field-weather.ts:257-272`; the soil water pool changes, a real mutation. A single `DRAINAGE_NIGHT` notice reports the applied depth (`:273-295`).
- `tileReopensField` (`tile-drainage.ts:373-414`) lets a tiled, unfrozen field exceed the normal trafficability gate when its excess can drain within the design/control capacity; `agronomy.ts:956-965` applies it. A blowout or blocked outlet cuts the gain to 0.0375 / 0.0625 of the 0.25 design gain via `effectiveDrainageCoefficientMmPerDay`, so a stale high `trafficabilityGain` cannot reopen a broken tile.
- Waterlogging relief reaches yield through `#drainedWaterloggingFactor` (`:279-316`) selected at `agronomy.ts:1244-1255`.
- **Caveat:** `updateSoilWithFlux` is called without an `hours` argument (`agronomy-field-weather.ts:266-272`), so the drainage depth is applied each tick against a quarter-day precip input with no hour conversion; the rate is per-day but applied four times a day. Source-verified; affects realism, not reachability.

Design intent: `lat.md/land-water.md#Drainage`.

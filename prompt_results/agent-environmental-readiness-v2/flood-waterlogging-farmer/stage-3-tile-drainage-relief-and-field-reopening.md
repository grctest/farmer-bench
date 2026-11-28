# Stage 3 — Tile drainage relief and field reopening

Drainage must remove water and reopen fields for work.

**Design intent:** `lat.md/land-water.md#Drainage` lists `dailyTileDrainageMm`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain` and blowout repair as the recovery chain.

**What works (source-verified):** `tileDrainageForSoilWater` (`tile-drainage.ts`) produces a depth from `agronomy-field-weather.ts:257-265`, applied once as the sole writer of drainage to soil water via `updateSoilWithFlux` (`:266-272`) with a single `DRAINAGE_NIGHT` notice (`:276-294`). `drainedWaterloggingFactor` (`:279`), `tileReopensField` (`:373`) and `drainageTrafficabilityGain` reopen fields; `repair_tile` and blowout handling are reachable.

**What is broken (source-verified, Medium):** precipitation and ET are divided by four per tick (`agronomy-field-weather.ts:252,268`) while `dailyTileDrainageMm` (`tile-drainage.ts:199-208`) is a per-day depth and no `hours` is passed into `updateSoilWithFlux`. The quarter-day drainage removal is not normalized to the per-day coefficient (F-3).

**Verdict:** drainage physically reopens fields; hours normalization is missing.

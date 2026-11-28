# Stage 4 — Drainage interaction

Tile drainage must change waterlogging and the timing of N loss.

**Design intent:** `lat.md/land-water.md#Drainage` documents tile drainage, trafficability and blowout; `lat.md/weather.md#Per-field weather and soil settlement` describes drainage wiring.

**What works (source-verified):** `tileDrainageForSoilWater` (`tile-drainage.ts`) supplies a per-tick depth from `agronomy-field-weather.ts:257-265`, which is applied as the sole writer of drainage to soil water through `updateSoilWithFlux` (`:266-272`); one `DRAINAGE_NIGHT` notice reports the posting (`:276-294`). `drainedWaterloggingFactor` (`:279`) and `tileReopensField` (`:373`) drive yield recovery and field reopening. Because denitrification reads pre-drain WFPS (`soil.ts:544-577`), drainage timing changes loss.

**Caveat (source-verified, Medium):** the field bridge divides precipitation and ET by four per tick (`agronomy-field-weather.ts:252,268`) while `dailyTileDrainageMm` (`tile-drainage.ts:199`) is a per-day depth; no `hours` is passed. The drainage coefficient is not scaled to the quarter-day step (F-5 in `findings-and-fixes.md`, shared with the flood lens).

**Verdict:** drainage physically changes waterlogging and loss timing; the hours normalization is not applied.

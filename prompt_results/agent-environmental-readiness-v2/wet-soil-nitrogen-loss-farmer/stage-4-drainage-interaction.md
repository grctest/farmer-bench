# Stage 4 — Drainage interaction

**Verdict: FUNCTIONAL — tile drainage changes saturation and loss timing.**

- `src/farmbench/engine/agronomy-field-weather.ts:257-265` computes `tileDrainageMm` via `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` (`:216-231`), which uses the design coefficient derated by condition, blowout, blocked outlet and controlled retention (`effectiveDrainageCoefficientMmPerDay`:178-196). That depth is passed into `updateSoilWithFlux` (`:266-272`), altering soil water, gravity drainage and therefore denitrification/leaching in `soil.ts:518-582`.
- The single drainage writer posts a once-per-field-night `DRAINAGE_NIGHT` notice (`agronomy-field-weather.ts:273-294`); `tileReopensField` (`tile-drainage.ts:373-414`) is applied in `agronomy.ts:956-970` so a drained field can reopen for work.
- Waterlogging relief reaches yield: `src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor` (`:279-316`) is selected in `agronomy.ts:1244-1255` whenever a drainage record exists.
- **Caveat:** the flux runs at quarter-day scale (`precipMm / 4`, `agronomy-field-weather.ts:252, 267-268`); the tile coefficient is a per-day depth applied each tick with no hour conversion, so drainage relief is stronger than a literal daily reading suggests. Source-verified, not calibrated here.

Design intent: `lat.md/land-water.md#Drainage`; `lat.md/weather.md#Per-field weather and soil settlement`.

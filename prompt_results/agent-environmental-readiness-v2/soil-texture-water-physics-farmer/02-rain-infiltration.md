# Stage 2 - Infiltration of a rain event

## What works (source-verified)

- `src/farmbench/engine/soil.ts#hydraulicConductivityMmPerHour` is a
  per-texture saturated conductivity (sand 120, sandy_loam 60, loam 25,
  silt_loam 15, clay_loam 8, clay 3 mm/h) scaled by `1 + OM/100`, and
  `#infiltrationCapacityMm` is exactly twice it.
- `#updateSoilWithFlux` caps infiltration at
  `infiltrationCapacityMm(texture, OM) * hours` and books the excess as runoff
  (lines 531-540); the single production caller
  (`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`,
  line 319-326) now passes `hours: 6`. This is the narrow F1 fix: the cap is
  texture-specific, not the flat 50 mm fallback.
- Ponding and drainage follow: `#pondingMmFromRunoff`, gravity drainage at the
  retention-scaled excess, and `#drainageRateMmPerHour` in the ponding term.

## Gaps for an agent

- **The texture cap never binds.** `settleFieldWeatherAndSoil` passes
  `precipMm: localWeather.precipMm / 4` (line 304) - a quarter-day amount -
  with `hours: 6`. The cap per phase is therefore `Ks x 2 x 6`, i.e.
  `Ks x 48` mm/day. Daily rain is capped at 150 mm
  (`src/farmbench/engine/weather.ts#MAX_DAILY_PRECIP_MM`, line 268; up to
  ~217 mm in a wet regime). Loam at OM 4.2 has an ~313 mm cap per phase and
  would need >1,000 mm/day rain; clay at OM 4.2 has ~37.5 mm per phase and
  binds only at the extreme of the weather distribution. In practice
  `waterFlux.runoffMm` is 0, the ponding carry is 0, and "rain enters at
  texture-limited capacity and the excess runs off" does not happen (new H1).
- **Actual runoff is then discarded anyway.** `runoffDepthMm =
  Math.max(precipMm/4, soilWeatherFlux.waterFlux.runoffMm)` (lines 351-354) is
  always `precipMm/4` because runoff cannot exceed precipitation. That value
  feeds `#runoffForField` (P/K runoff, lines 355-365), waterway sediment
  (`src/farmbench/engine/agronomy.ts` lines 1516-1523) and drained-field pond
  depth (lines 374-387), so those processes are texture-blind by construction
  (new M8).
- Infiltration ignores surface crust and residue even though crusting exists
  elsewhere (`timing-curves.ts#crustingEmergenceLossFraction`); old L1, still
  present.
- The ex-ante readout now publishes infiltration capacity and hydraulic
  conductivity (see Stage 1), but not expected runoff or ponding for forecast
  rain (old L2, partially resolved).
- `#pondingMmFromRunoff` is called with
  `drainageRateMmPerHour(texture) * hoursScale / 24` (line 588): the mm/hour
  rate is divided by 24 a second time, so pond drainage is ~24x too small.
  With runoff at 0 this is currently invisible (new L10).

## Verdict

**Exposed and reachable, but not consequential.** The texture-specific cap is
live in code, yet the calibration makes runoff effectively impossible for five
of six textures; the runoff that would exist is then replaced by gross
precipitation for every downstream process.

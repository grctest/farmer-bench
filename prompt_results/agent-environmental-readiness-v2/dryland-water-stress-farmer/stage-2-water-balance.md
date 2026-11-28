# Stage 2 — Water balance

**Verdict: Functional, with a calibration seam.**

## Design intent

`lat.md/land-water.md` expects soil water to update with infiltration, ET and drainage rather than holding constant.

## Traced caller chain

`updateSoilWithFlux` (`soil.ts:491-515`) called from `agronomy-field-weather.ts:266-272`.

## What works (evidence)

- [source-verified] Soil water recomputed each step from precipitation, ET0×drought and tile drainage.
- [source-verified] Tile drainage reaches soil water through the flux with a one-time nightly notice.

## What is broken or missing for an AI agent (evidence)

- [source-verified] `infiltrationCapacityMm(texture,OM) * hours` is used only when `hours` is supplied; the live caller omits it, so a flat `50` mm cap governs (`soil.ts:501-508`).

## How to fix

- Pass `hours: 0.25` (or phase fraction) from the settlement so published texture capacity governs infiltration.

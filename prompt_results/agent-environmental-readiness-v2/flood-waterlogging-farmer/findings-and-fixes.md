# Findings and fixes — flood waterlogging farmer

Severity-ranked, source-verified findings.

## M-1 (Medium-High) — Undrained pond-depth observation is a static proxy
**Evidence:** `src/farmbench/engine/observe-views.ts:1753-1760` derives `pondDepthMm` from `max(0, WFPS − 0.55) × saturationWaterMm` when no drainage record exists, while settlement's real pond depth comes from `soil.ts#pondingMmFromRunoff` inside `updateSoilWithFlux` (`agronomy-field-weather.ts:266-272, 297-334`).
**Fix:** persist the settled `waterFlux.pondedMm` on the field (as is done for `field.drainage.pondDepthMm`) and have the observation read that value.

## M-2 (Medium-High) — Calibrated major-flood band is not wired to live settlement
**Evidence:** `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES:295-304` defines `major_flood` (10-15 yr, 14-21 zero-trafficability days) but only `events-breadth.ts#EVENT_MAGNITUDES.flood:26` and `emergency-response.ts#INCIDENT_PLAYBOOKS.flood:40-53` are live; no caller applies the calibrated band.
**Fix:** drive flood event duration/trafficability from `extremeSeverityMidpoint('major_flood', 'zeroTrafficabilityDays')` and assert it in the climate tick.

## M-3 (Medium) — Quarter-day drainage rate lacks an hours conversion
**Evidence:** `agronomy-field-weather.ts:252, 266-268` divides precipitation and et0 by four per tick and applies `tileDrainageForSoilWater` each tick, while `dailyTileDrainageMm` (`tile-drainage.ts:199-208`) is a per-day depth.
**Fix:** pass `hours` to `updateSoilWithFlux` and scale the tile coefficient consistently (the `SoilUpdate.hours` seam already exists, `soil.ts:44-45`).

## M-4 (Medium) — No flood-response profitability proof
**Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 unprofitable; no drainage/playbook counterfactual driver.
**Fix:** publish a fixed-seed season contrasting no drainage / late response with tiled + immediate playbook response.

## L-1 (Low) — No dedicated replant tool
**Evidence:** drown kill sets `stage: 'failed'` (`agronomy.ts:1417-1430`) and `replantRecommended` (`:1104`); no `replant_field` tool exists — recovery is a plain `plant_field` work order.
**Fix:** either add a `replant_field` alias whose description names the failed-stand precondition, or document the standard planting path in `lat.md/crops.md`.

## Verified as working
Ponding and trafficability are real (`agronomy-field-weather.ts:297-334`, `agronomy.ts:955-970`); tile drainage changes soil water and reopens fields (`tile-drainage.ts:216-231, 373-414`); playbooks post real costs and protect assets (`emergency-response.ts:318-409`); drowned stands settle as failed (`agronomy.ts:1360-1367`).

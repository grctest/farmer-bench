# Findings and fixes — flood waterlogging farmer (current re-audit)

Severity-ranked against current `src/`. Evidence: **S** source-verified, **A** committed-artifact.

## F-1 (Medium-High) — Pond-depth observation remains partly a static proxy [S]
`observe-views.ts:1789-1796` now prefers persisted `field.drainage?.pondDepthMm` (old M-1 partially fixed), but undrained fields still fall back to `max(0, WFPS − threshold) × saturationWaterMm`, and `get_drainage_status` (`observability.ts:2263`) always uses the WFPS proxy. Settlement writes pond depth only when drainage exists (`agronomy-field-weather.ts:332-334`). **Fix:** persist `waterFlux.pondedMm` on every field and read it in both paths.

## F-2 (Medium-High) — Calibrated major-flood band is not wired to settlement [S]
`CALIBRATED_EXTREMES.major_flood` (`calibrated-weather.ts:283-304`, 10-15 yr, 14-21 zero-traffic days) has no production caller; live severity uses `EVENT_MAGNITUDES.flood` (`events-breadth.ts:26`) and `INCIDENT_PLAYBOOKS.flood`. `extremeSeverityMidpoint` is used only for pollination (`tools/registry/events.ts:135`). **Fix:** drive flood duration/trafficability from `extremeSeverityMidpoint('major_flood','zeroTrafficabilityDays')` and assert it in the climate tick.

## F-3 (Medium) — Quarter-day drainage lacks hours conversion [S]
`agronomy-field-weather.ts:252,266-268` divides precip/ET by four and applies `tileDrainageForSoilWater` per tick without `hours`; `dailyTileDrainageMm` (`tile-drainage.ts:199-208`) is per-day. **Fix:** pass `hours` to `updateSoilWithFlux` (`soil.ts:44-45` seam exists) and scale the coefficient.

## F-4 (Medium) — Counterfactual is a generic soil proxy; no profitable year [S,A]
`lensCounterfactuals.flood-waterlogging-farmer` (scripted-year-baseline.json, seed 3, delta 142479, pass true) is `soilLens(..., FERTILE, DEPLETED, ['drained','waterlogged'])` (`lifecycle-drivers-environmental.ts:716-722`), not a drainage/playbook experiment; hashes match six other lenses and all reference seeds are unprofitable. **Fix:** no-drainage/late vs tiled/immediate driver, profitable seed.

## F-5 (Low) — No dedicated replant mutation tool [S]
`replant_field` exists as a flood playbook action id (`emergency-response.ts:138`) and `get_replant_advice` is a tool (`observability.ts:2451`), but `respondToIncident` (`emergency-response.ts:318-408`) only charges cost/applies asset effects; stand recovery still needs `plant_field`. **Fix:** add a `replant_field` work-order alias gated on `stage:'failed'`, or document the standard path.

## Resolved (previously reported, no longer reproduces)
- **Old L-1 — no replant tool/advice at all:** RESOLVED partially (advice tool + playbook action id now exist); the residual mutation gap is F-5.
- **Old M-4 — no flood-response proof at all:** RESOLVED at artifact level (counterfactual published); weakness retained as F-4.
- **Old M-1 — observation ignored persisted pond depth entirely:** RESOLVED for tiled fields (`observe-views.ts:1789-1791`); residual proxy gap is F-1.

## Verified working (not findings)
Ponding and trafficability settle for real (`agronomy-field-weather.ts:318-334`, `agronomy.ts:1361`); tile drainage changes soil water and reopens fields (`tile-drainage.ts:279,373`); playbooks post real costs and protect assets (`emergency-response.ts:360-408`); drowned stands settle as failed (`agronomy.ts:1361`).

# Findings and fixes — flood waterlogging farmer (re-run against current source)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[R]** runtime-probed, **[A]** committed-artifact.

## Current findings

### F1 — Medium-High [S] Pond-depth observation remains partly a static proxy
`observe-views.ts:1520-1527` prefers persisted `field.drainage?.pondDepthMm` but undrained fields fall back to `max(0, WFPS − onset) × saturationWaterMm`; `get_drainage_status` always uses the WFPS proxy (`tools/registry/observability.ts:2263+`). Settlement now computes `waterFlux.pondedMm` for undrained fields (`soil.ts:555-558`, `agronomy-field-weather.ts:318-320`) and persists pond depth only when drainage exists (`agronomy-field-weather.ts:332-334`, `agronomy.ts:1034`). **Fix:** persist `waterFlux.pondedMm` on every field and read it in both observation paths.

### F2 — Medium [S] Calibrated major-flood band is not wired to settlement
`CALIBRATED_EXTREMES.major_flood` (`src/farmbench/engine/calibrated-weather.ts:295-304`, 10–15 years, 14–21 zero-traffic days) has no production caller; a registry grep found `extremeSeverityMidpoint` used only in `tools/registry/events.ts:137` for pollination. Live severity uses `EVENT_MAGNITUDES.flood` (`events-breadth.ts:26`) and `INCIDENT_PLAYBOOKS.flood` (`emergency-response.ts:40`). **Fix:** drive flood duration/trafficability from `extremeSeverityMidpoint('major_flood','zeroTrafficabilityDays')`.

### F3 — Medium [S] Quarter-day drainage has no hours conversion
`agronomy-field-weather.ts:252,266-272` divides precip/ET by four and applies `tileDrainageForSoilWater` per tick without `hours`; `dailyTileDrainageMm` (`tile-drainage.ts:199`) is per-day. **Fix:** pass `hours` into `updateSoilWithFlux` (the seam exists at `soil.ts:496-504`) and scale the coefficient.

### F4 — Medium [S][A] Counterfactual is a generic soil proxy; no profitable year
`lensCounterfactuals.flood-waterlogging-farmer` (`scripted-year-baseline.json:449-456`, seed 3, delta 142,479, pass true) is `soilLens(..., FERTILE, DEPLETED, ['drained','waterlogged'])` (`lifecycle-drivers-environmental.ts:719-725`), not a drainage/playbook experiment; hashes match five other lenses and all three reference seeds are unprofitable (`:21,:31,:41`). **Fix:** no-drainage/late versus tiled/immediate driver plus a profitable seed.

### F5 — Low [S][R] No dedicated replant mutation tool
`replant_field` exists as a flood playbook action id (`emergency-response.ts:138`) and `get_replant_advice` is a tool, but a runtime tool-inventory probe found no `replant_field` tool; `respondToIncident` only posts costs/asset effects, and stand recovery still needs `plant_field`. **Fix:** add a `replant_field` work-order alias gated on `stage:'failed'` or document the standard path.

## Now fixed since the previous audit

- **Former M-1 — observation ignored persisted pond depth entirely:** RESOLVED for tiled fields (`observe-views.ts:1522`), and undrained fields now get a real `waterFlux.pondedMm` from settlement (`agronomy-field-weather.ts:318-320`); the residual observation gap is F1. [S]
- **Former L-1 — no replant tool/advice at all:** RESOLVED partially (advice tool and playbook action id exist); the residual mutation gap is F5. [S][R]
- **Former proof gap:** a lens counterfactual is published; its weakness is retained as F4. [A]

## Verified working (not findings)

Ponding and trafficability settle for real (`agronomy-field-weather.ts:318-349`, `agronomy.ts:1341-1349`); tile drainage changes soil water and reopens fields (`tile-drainage.ts:286,380`); playbooks post real costs and protect assets (`emergency-response.ts:40,138,176-192`); drowned stands settle as failed (`agronomy.ts:1342-1349`); `install_tile` and `respond_to_incident` are registered tools. No provider invoked; no source, config or artifact modified.

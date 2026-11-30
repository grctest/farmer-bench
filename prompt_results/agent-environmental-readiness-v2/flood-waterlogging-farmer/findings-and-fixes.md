# Findings and fixes — flood waterlogging farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: flood/waterlogging recovery only.

## Current findings

### F1 — Medium [S] Undrained-field pond depth still read as a WFPS proxy
`observe-views.ts:1520-1527` prefers persisted `field.drainage?.pondDepthMm` but falls back to `max(0, WFPS − onset) × saturationWaterMm` for undrained fields, and `get_drainage_status` always uses the proxy. Settlement computes `waterFlux.pondedMm` (`soil.ts:549-558`, `agronomy-field-weather.ts:318-320`) but persists depth only when drainage exists (`:332-334`). **Fix:** persist `waterFlux.pondedMm` on every field and read it in both observation paths. **Positive regression:** an undrained field that drowned a stand reports `pondDepthMm >= DROWN_POND_MM` the next morning. **Negative regression:** a drained field with no pond reports 0 from both observation paths.

### F2 — Medium [S] No dedicated replant mutation; `applyReplantFieldCompletion` has no production caller
`applyReplantFieldCompletion` (`src/farmbench/engine/water-operations.ts:703`) is definition-only; the playbook's `replant_field` action id (`emergency-response.ts:138`) posts costs but does not restore a stand, and no `replant_field` tool exists. Recovery requires the ordinary `plant` work order on `stage:'failed'`. **Fix:** wire `applyReplantFieldCompletion` into a `replant_field` work-order alias gated on the failed stand. **Positive regression:** calling the alias on a drowned stand creates a fresh stand with a yield penalty and charges seed. **Negative regression:** calling it on a healthy stand returns a validation error, not a mutation.

### F3 — Medium [S][A] Profit lens is a generic soil proxy; no profitable seed
`lensCounterfactuals['flood-waterlogging-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:719-725`) is `soilLens(..., FERTILE, DEPLETED, ['drained','waterlogged'])`, sharing hashes/delta with other soil lenses; the published seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. **Fix:** no-drainage/late vs tiled/immediate driver at fixed soil plus a profitable seed. **Positive regression:** tiled/immediate arm NAV > no-drainage/late arm NAV under identical rain. **Negative regression:** equal-drainage arms differing only in starting soil reproduce the old shared delta (proxy remains).

## Resolved since the prior audit

- **Former M-1 — observation ignored persisted pond depth:** RESOLVED for tiled fields (`observe-views.ts:1522`); undrained fields now get a real `waterFlux.pondedMm` from settlement (`agronomy-field-weather.ts:318-320`); residual proxy is F1. [S]
- **Former L-1 — no replant advice/tool at all:** RESOLVED partially — `get_replant_advice` is registered and `replant_field` is a playbook action id; the residual mutation gap is F2. [S]
- **Former F3 — quarter-day drainage lacked hours normalization:** RESOLVED — `agronomy-field-weather.ts:295-299` passes `hours: 6`. [S]
- **Former F2 (part) — major-flood band unwired:** RESOLVED for armed events — `majorFloodDurationTicks` (`calibrated-weather.ts:428`) is used by `armCatalogEvent` (`events.ts:228`) to set flood duration. [S]
- **Former proof gap:** a lens counterfactual is published; its weakness is retained as F3. [A]

## Verified working (not findings)

Ponding/drowning and trafficability settle for real (`agronomy.ts:1341-1349`, `soil.ts#isTrafficable`); tile drainage changes soil water and reopens fields (`tile-drainage.ts`); playbooks post real costs and protect assets (`emergency-response.ts:176-192`); `install_tile`/`respond_to_incident`/`get_replant_advice` are registered. No runtime probe or artifact regeneration.

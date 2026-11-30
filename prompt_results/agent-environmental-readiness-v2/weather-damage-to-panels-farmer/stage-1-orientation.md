# Stage 1 — Orientation (panel-damage farmer)

Verdict: **Works.**

## What works

- **[S]** `get_field_status` and `get_enterprise_status` expose converted energy sites, `capacityKw`, `conditionFactor`, `stormDamagePct` and `cause` (`tools/registry/diversification.ts:550-563`, `observe-views.ts:1311-1316`).
- **[S]** `lat.md/enterprise-economics.md#Diversified enterprises` documents that conversion records the site as a structure so NAV and liquidation haircuts apply; `lat.md/events-markets.md#Events` documents calibrated extremes and event staging.

## What is broken / missing for an AI agent

- **[S]** `F-05`: no `effectiveCapacityKw` readout — the agent sees raw capacity and condition separately but cannot see post-damage capability.
- **[S]** The hail swath intensity that hit a field is not published alongside structure damage (`F-02`), so the agent cannot connect a localized swath to a damaged panel.

## Fix

Publish `effectiveCapacityKw` and per-site swath intensity in the structure/energy views.

## Evidence

[S] `src/farmbench/tools/registry/diversification.ts:550-563`, `src/farmbench/engine/observe-views.ts:1311-1316`, `lat.md/enterprise-economics.md#Diversified enterprises`, `lat.md/events-markets.md#Events`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Orientation'. Governing symbols re-verified in `src/`: `COLD_STORE_FLOOD_DAMAGE_FACTOR`, `COLD_STORE_FLOOD_PROTECTION_FACTOR`, `fieldInfrastructureServiceFactor`. Leading caveat: [High] the hail swath reaches crops but not panels, and fire damage still bypasses the canonical resale write.

# Stage 7 — Spatial zones (`river_bottom_80`)

Verdict: **Fully functional** [source-verified].

- Bounds 1–6 zones, yield potential 0–200, 0.01 acre tolerance, enforced by `assertFieldZones`; builders `buildFieldZonesFromSamples`/`buildFieldZonesFromPlan`.
- Effects: `fieldZonesYieldFactor`, `rollupZoneScalars`, `zoneHistories`, `realism/zone-nav.ts#zoneCropValues`; observed by `zoneBriefingAlerts` under `realism_v1`; standard runs stay byte-identical when zone keys are absent.
- Trace: `src/farmbench/engine/field-zones.ts`, `realism/zone-observation.ts`.

# Stage 7 — Spatial zones and per-zone truth (field zones)

Verdict: **Partially functional** [source-verified].

- `assertFieldZones`, bounds, builders, `rollupZoneScalars`, `fieldZonesYieldFactor`, `zoneHistories`, `realism/zone-nav.ts#zoneCropValues` and `zoneBriefingAlerts` are present under `realism_v1`; `standard` determinism holds when keys are absent.
- **Gap ZONE-A (Medium)**: `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` is exported but has no caller outside its definition (grep), so the advertised stand/planter parity check is not wired.
- Trace: `field-zones.ts`, `crop-zones.ts:576`, `realism/zone-observation.ts`.

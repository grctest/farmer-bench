# Stage 11 — Zonal settlement and NAV (field zones)

Verdict: **Fully functional** [source-verified].

- `zoneCropValues`, `rollupZoneScalars` and `fieldZonesYieldFactor` roll per-zone yield/quality into the field lot and sale; `computeNav` delegates zone values once (no whole-field double count); `standard` stays byte-identical without zone keys.
- Trace: `scoring.ts#computeNav`, `realism/zone-nav.ts#zoneCropValues`.

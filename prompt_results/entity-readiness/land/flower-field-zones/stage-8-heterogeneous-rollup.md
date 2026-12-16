# Stage 8 — Heterogeneous-field rollup and observation (flower field zones)

Verdict: **Fully functional** [source-verified].

- `fieldRollupCropId`, `isHeterogeneousField`, `describeManagementZoneSeam`, `rollupZoneScalars`, `describeFieldZones` and `buildObservation` report per-zone stage, cut counter, bunch yield and grade, and preserve a lagging or failed zone rather than averaging it away.
- `withStandTelemetry`/`CropStandTelemetry` expose per-zone stand state across cuts.
- Trace: `field-zones.ts`, `observe.ts#buildObservation`.

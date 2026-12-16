# Stage 2 — Per-zone planting and identity (flower field zones)

Verdict: **Fully functional** [source-verified].

- `parseZoneScope`, `plantZone`, `planPlantFanout`, `validateZonePlant` bind seed lots and crop identity per zone; a flower seed cannot plant another crop (closed crop ids and lot product checks).
- `applyZoneDECommit`/`isZoneDEOp` persist the planting per zone.
- Trace: `crop-zones.ts`, `zone-fanout.ts`, `crop-zone-commit.ts`.

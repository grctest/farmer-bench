# Stage 4 — Source selection under drought

Verifies deterministic filtering and the well drought cut.

| Claim | Evidence | Class |
|---|---|---|
| Filter | `catalog/water.ts#selectWaterSource:118-151`: `annual_limit_ml ≥ requiredMl`, `droughtAvailability > 0`, optional daily LPM | source-verified |
| Sort | cost per required Ml → reliability desc → id (`compareCodeUnits`) | source-verified |
| Well cut | `waterSourceDroughtAvailability:74` = `1 − 0.25·severity`; never zero in [0,1] | source-verified |
| Visible to agent | `get_water_status:144-163` exposes `droughtSeverity`, `availabilityFactor`, `capacityLpm`, `recommendedSourceId` | source-verified |
| Capacity basis | `waterSourceDailyCapacityLpm:101-109` = reliability × availability; purchase capacity uses reliable flow (`water.ts:307`) | source-verified |

**Trace:** seeded drought → `droughtSeverityForState` → selection/status → purchase → settlement cut. Deterministic for a seeded severity; no dispatcher run.
**Verdict:** PASS.

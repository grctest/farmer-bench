# Stage 4 — Source selection under drought

Verifies the surface cutoff and why selection prefers yet penalizes the river.

| Claim | Evidence | Class |
|---|---|---|
| Filter | `catalog/water.ts#selectWaterSource:135-151`: limit ≥ requiredMl, `droughtAvailability > 0`, optional daily LPM | source-verified |
| Sort | cost per required Ml → reliability desc → id; 80 ML right wins capacity needs | source-verified |
| Surface cutoff | `waterSourceDroughtAvailability:76-78`: `cutoff = 0.35 + (1 − 0.75)×0.5 = 0.475`; severity ≥ cutoff → 0, else `1 − severity/cutoff` | source-verified |
| Well/reclaimed cuts | `1 − 0.25·severity`, `1 − 0.1·severity` (`:74-75`) | source-verified |
| Agent visibility | `get_water_status:144-163` exposes severity, availability factor, capacity, recommendation | source-verified |

**Trace:** seeded drought → `droughtSeverityForState` → availability → selection/status → purchase → settlement clamp. Deterministic; no dispatcher run.
**Verdict:** PASS.

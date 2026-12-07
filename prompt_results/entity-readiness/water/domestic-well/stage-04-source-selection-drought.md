# Stage 4 — Source selection under drought

**Verdict: Fully functional for the domestic well.** Selection is deterministic and the well's drought cut is consistent between selection, status and settlement.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Filter | `annual_limit_ml ≥ requiredMl`, drought availability > 0, optional daily LPM | `catalog/water.ts:137-144` | source-verified |
| Sort | energy cost for required volume ↑, reliability ↓, id | `catalog/water.ts:145-151` | source-verified |
| Well cut | `1 − 0.25·severity` (always > 0 for severity ≤ 1) | `catalog/water.ts:74` | source-verified |
| Surface cutoff | `0.35 + (1 − reliability)·0.5`; 0 at/above cutoff | `catalog/water.ts:76-78` | source-verified |
| Reclaimed cut | `1 − 0.1·severity` | `catalog/water.ts:75` | source-verified |
| Severity source | active `drought` event magnitude (catalog severity `high` → 1) | `engine/water-rights.ts:307`, `engine/events.ts:486`, `:438` | source-verified |
| Settlement drought | `wellCapacityMm` applies `1 − 0.25·severity` | `engine/water-rights.ts:294` | source-verified |
| Visibility | `get_water_status` per-source `availabilityFactor`, `capacityLpm`, `recommended` | `tools/registry/water.ts:152-171` | source-verified |

## Trace

The domestic well is never filtered out by drought (availability ∈ [0.75, 1]); a surface right is filtered out once severity ≥ 0.475. Determinism follows from the total order (cost, reliability, id). The agent sees the severity and each source's availability factor in `get_water_status`.

## Notes

- The well's settlement cut matches its selection cut, so for `domestic_well` this stage is fully functional.
- Cross-source defect observed while tracing (reported under the surface/irrigation prompts, out of scope for this entity): `wellCapacityMm` applies the well's 25% cut to *every* source type, so a `river_surface_right` right that selection would treat as unavailable can still be pumped at 75% capacity during a severity-1 drought.

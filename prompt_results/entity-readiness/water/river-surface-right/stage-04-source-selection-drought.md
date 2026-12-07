# Stage 4 — Source selection under drought

**Verdict: Partially functional.** Selection is deterministic and the surface cutoff is applied there, but the same cutoff is not applied at settlement and selection ignores deliverable volume.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Filter | limit ≥ requiredMl, availability > 0, optional daily LPM | `catalog/water.ts:137-144` | source-verified |
| Sort | cost/ML ↑, reliability ↓, id | `catalog/water.ts:145-151` | source-verified |
| Surface cutoff | `0.35 + 0.25×0.5 = 0.475`; 0 at/above | `catalog/water.ts:76-78` | source-verified |
| Well cut | `1 − 0.25·severity` | `catalog/water.ts:74` | source-verified |
| Reclaimed cut | `1 − 0.1·severity` | `catalog/water.ts:75` | source-verified |
| Severity | active drought magnitude (high → 1) | `engine/water-rights.ts:307`; `engine/events.ts:486`, `:438` | source-verified |
| Settlement cut | always `1 − 0.25·severity` | `engine/water-rights.ts:294` | source-verified |

## Trace

At severity 0 the surface right is chosen first (9.9 < 21.6¢/ML) and also has the larger flow. As severity climbs past 0.475 it is filtered out and the well is chosen. The agent sees `droughtSeverity`, `availabilityFactor` and `recommended` in `get_water_status`. The cut is deterministic for a given seeded event.

## Findings

- **RS-01 (High):** the selection cutoff (0) and the settlement cut (75%) disagree at severity 1.
- **RS-05 (Medium):** the filter checks only `availability > 0`, not whether `limit × availability` meets `requiredMl`, so a surface source with ~16% availability can still be recommended.

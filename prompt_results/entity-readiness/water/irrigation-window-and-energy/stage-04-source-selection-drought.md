# Stage 4 — Source selection under drought

**Verdict: Partially functional.** Deterministic, but the chosen cut is not the settled cut and deliverable volume is ignored.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Filter/sort | limit, availability>0, daily LPM; cost ↑, reliability ↓, id | `catalog/water.ts:137-151` | source-verified |
| Well cut | `1 − 0.25·sev` | `catalog/water.ts:74` | source-verified |
| Surface cutoff | `0.35 + (1−rel)·0.5 = 0.475` | `catalog/water.ts:76-78` | source-verified |
| Reclaimed cut | `1 − 0.1·sev` | `catalog/water.ts:75` | source-verified |
| Severity | active drought magnitude | `engine/water-rights.ts:307`; `engine/events.ts:438` | source-verified |
| Settlement | always well cut | `engine/water-rights.ts:294` | source-verified |
| Visibility | per-source availability/recommended | `tools/registry/water.ts:152-171` | source-verified |

## Trace

The sort is a total order, so the choice is deterministic. At severity 0 the surface source wins on price (9.9 vs 21.6¢/ML); at severity ≥0.475 it is excluded and the well is chosen. Between those, it can be chosen despite reduced availability.

## Findings

- **WI-01 (High):** availability 0 at severity 1 does not prevent pumping an owned surface right.
- Cross-entity (RS-05): the filter does not require `limit × availability ≥ requiredMl`.

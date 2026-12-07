# Stage 4 — Source selection under drought

**Verdict: Partially functional.** Deterministic selection, but the surface cutoff is not the settlement cut and deliverable volume is not considered.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Filter/sort | limit, availability>0, daily LPM; cost ↑, reliability ↓, id | `catalog/water.ts:137-151` | source-verified |
| Well cut | `1 − 0.25·sev` | `catalog/water.ts:74` | source-verified |
| Reclaimed cut | `1 − 0.1·sev` | `catalog/water.ts:75` | source-verified |
| Surface cutoff | `0.35 + (1−rel)·0.5` | `catalog/water.ts:76-78` | source-verified |
| Severity | active drought magnitude | `engine/water-rights.ts:307`; `engine/events.ts:438` | source-verified |
| Settlement cut | always well's `1 − 0.25·sev` | `engine/water-rights.ts:294` | source-verified |
| Visibility | per-source availability/recommended | `tools/registry/water.ts:152-171` | source-verified |

## Trace

For a given severity and required volume the choice is deterministic. At severity 1 the surface source is filtered out (availability 0) yet settlement would still deliver 75% capacity on an owned surface right. Between 0 and 0.475 the surface may be recommended on price despite a heavily cut availability.

## Notes (cross-entity, not counted in this entity's findings)

- The surface settlement mismatch (settlement uses the well cut) is reported as RS-01 under river-surface-right and WI-01 under irrigation-window-and-energy: High.
- Selection checks only `availability > 0`, not `limit × availability ≥ requiredMl`; reported as RS-05 under river-surface-right: Medium.

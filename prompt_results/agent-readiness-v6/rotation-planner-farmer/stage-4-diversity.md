# Stage 4 — Diversity — rotation-planner

## Stage verdict

Partially functional.

## Scope

Determine whether `rotationDiversityIndex` has a live caller and whether diversity changes crop quality, yield or only a readout; test monoculture, multi-field diversity and zone diversity under the recorded ruleset.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | planning/field tools M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | plan/field keys admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `rotationDiversityIndex` `field-history.ts:128` has no caller outside its definition | Dead | source-verified |
| Engine mutation | none from diversity | Absent | source-verified |
| Scheduler / Night caller | none | Absent | source-verified |
| Persisted state / invariants | history rows written at harvest | Guarded | source-verified |
| Observation | no diversity readout | Missing | source-verified |
| Ledger / NAV / scoring | no diversity effect on quality/yield/NAV | Absent | source-verified |

## Positive path

History rows exist for each field and zone, so a diversity index could be computed from stored truth; the pure helper implements the multi-crop calculation.

## Negative / guard path

`rotationDiversityIndex` is referenced only at its definition (`field-history.ts:128`): no tool, observation, quality or settlement caller. Diversity changes nothing economically; a monoculture and a diverse multi-field series settle identically apart from their individual crop histories.

## Exact citations

- `src/farmbench/engine/field-history.ts#rotationDiversityIndex` (`:128`)
- `src/farmbench/engine/field-history.ts#withFieldHistory` (`:17`)
- `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` (`:275`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| R-01 | High | `rotationDiversityIndex` is unwired; diversity is readout-only at best. |

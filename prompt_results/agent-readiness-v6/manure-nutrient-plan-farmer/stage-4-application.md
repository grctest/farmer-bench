# Stage 4 — Application — manure and nutrient-plan farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Exposed | Functional | `tools/registry/manure.ts#manureToolEntries`; schema `field_id`, `herd_id`, `manure_kg`, `application_method`; optional incorporation/water-class/setback/snow/AU-capacity/emergency-variance | source-verified |
| Reachable | Functional | `*` phase; mutation blocked during non-interactive Night | source-verified |
| Executed | Functional | `calculateManureNutrients`, `validateManureProfile`, `validateManureApplicationRecordUnits`, `manureSetbackCheck`, `manureVolatilizationLossFraction`, `manureWinterSpreadAssessment`, `manureIncorporationTiming`; Night reads records for drawdown | source-verified |
| Effective | Functional | Records `manureApplicationRecords`; gross totalN distinguished from efficacy-scaled appliedN | source-verified |
| Observable and recoverable | Functional | `manureAlerts` surfaces setback/winter exposure | source-verified |
| Settled and durable | Functional | No direct sale; nutrient value emerges through yield at harvest; units guarded by `validateManureApplicationRecordUnits` | source-verified |
| Repeatable and economical | Partially functional | Current behavior is free will with reduced efficacy, violations and inspection exposure, not a hard winter/setback refusal (`MANURE_SETBACK_M`, `isWithinProvisionalWinterManureBan` are advisory); labor/machinery/spreading cost not modeled | source-verified |

## Complete trace

All named nutrient helpers exist and apply gross-versus-efficacy-scaled nutrients exactly once. No new application finding at `b170effb`.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/manure-management.ts#MmpCadenceStatus`. Historical stage analysis above is retained; no runtime probe was run.

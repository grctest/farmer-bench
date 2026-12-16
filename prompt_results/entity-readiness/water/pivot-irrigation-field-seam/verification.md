# Verification and limits — pivot × water-right × field seam

## Checked

- `src/farmbench/engine/water-operations.ts#servicePivot`; `src/farmbench/engine/water-rights.ts` (`checkIrrigationFeasibility`, `ensureFieldWater`, `pivotUniformityFactor`, `applyIrrigateCompletion`, `fieldWaterBudgetView`); `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`, `#withIrrigationSettlement`, `#setVariableIrrigation`; `src/farmbench/tools/registry/field-work-irrigation-gates.ts`; `src/farmbench/engine/scoring.ts#computeNav`; shared `lat.md/` documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes SEAM-01..SEAM-03, SF-01..SF-03, WF-01 (cross-checked) |

## Confidence

High on SEAM-03 (no NAV bucket) and the view/writer split; medium on SEAM-01 (depends on whether the gate persists the resolved state) and SEAM-02; low on economics.

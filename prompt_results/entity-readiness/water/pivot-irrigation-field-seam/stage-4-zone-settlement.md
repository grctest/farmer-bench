# Stage 4 — Zone settlement (pivot seam)

Verdict: **Partially functional** [source-verified].

- `settleVariableIrrigation` applies per-zone factors with a documented bound (`variableIrrigationFactor` clamps 0.5–1.5) and `withIrrigationSettlement` persists the rows; `applyIrrigateCompletion` consumes the right's litres and prices energy from the source tariff.
- **SEAM-02 (Medium)**: settlement does not re-check the right's permitted acreage, so a pass accepted earlier can settle after acres or the right change.
- Trace: `variable-irrigation.ts#settleVariableIrrigation`, `water-rights.ts#applyIrrigateCompletion`.

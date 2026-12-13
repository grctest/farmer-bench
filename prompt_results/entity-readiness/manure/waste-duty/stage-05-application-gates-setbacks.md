# Stage 5 - Application gates and setbacks

Setbacks, winter rules and prohibition gates must gate a real spread action and change the field's nutrient state, not just a report.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Base setbacks 30/30/90 m | Pass | source-verified | `src/farmbench/engine/manure-application.ts#MANURE_SETBACK_M`; `#manureSetbackCheck` |
| Calibrated feet table 200/50/800 | Pass | source-verified | `#manureSetbackMetres` |
| Winter ban state-derived | Pass | source-verified | `#manureWinterSpreadAssessment`; caller snow/frozen echoed as ignored (`src/farmbench/tools/registry/manure.ts:455-490`) |
| State-issued variance only | Pass | source-verified | `#manureVarianceActive`; caller boolean ignored (`registry/manure.ts:471-489`) |
| Field nutrient state changes | Pass | source-verified | `#calculateManureNutrients` written at `registry/manure.ts:420-455` |
| Spreader capacity / cost gate | **Absent** | source-verified | The entry admits "application labor, machinery, and cost are not modeled" (`registry/manure.ts:849`); no machine or capacity check in `applyManure` |

## Full trace

- **Public tool/action:** `apply_manure` (`src/farmbench/tools/registry/manure.ts:840-852`).
- **Handler:** `applyManure` (`registry/manure.ts:300-838`).
- **Mutation:** field N/P/K, pool/storage draw, compliance record (`registry/manure.ts:420-455`, `700-838`).
- **Night caller:** storage drawdown reconciliation (`src/farmbench/engine/manure-storage.ts:538-555`).
- **Observation:** `applicationRules` (`registry/manure.ts:833`).
- **Ledger effect:** none for the application.
- **Source symbols:** `manureSetbackCheck`, `manureWinterSpreadAssessment`, `calculateManureNutrients`.
- **Evidence class:** source-verified.

## Analysis

The regulatory gates are robust and caller-resistant, and the field state really changes. What is absent is operational friction: no machine, no hours, no labour, no cash. An agent can spread across many fields instantly, so the capacity failure in the brief cannot occur.

## Stage findings

- **WD-03 (Medium):** no spreader capacity or operating cost.

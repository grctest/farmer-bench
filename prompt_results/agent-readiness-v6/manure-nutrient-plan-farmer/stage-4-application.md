# Stage 4 - Application (setbacks, winter rules, nutrients)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `apply_manure {field_id, herd_id, manure_kg, application_method}` registered once (phase `*`; mutation blocked during non-interactive Night). |
| Reachable | pass | Requires a herd with manure and a field; AU capacity and storage checked. |
| Executed | pass | `src/farmbench/engine/manure-application.ts#calculateManureNutrients` computes nutrients; `#manureSetbackCheck`, `#manureSetbackMetres` and `#MANURE_SETBACK_M` evaluate setbacks; `#isWithinProvisionalWinterManureBan`/`#manureWinterSpreadAssessment` evaluate winter rules; `#manureVolatilizationLossFraction` and `#manureIncorporationTiming` scale efficacy. |
| Effective | pass | Gross record versus efficacy-scaled soil nutrient credit is applied exactly once (record keeps gross, soil gets scaled).
| Observable / recoverable | pass | Emergency variance and water-class arguments are explicit; violations raise inspection exposure rather than silently passing. |
| Settled / durable | pass | Application records are reconciled by `assertManureApplicationRecords` (`applied = yearOne − volatilized`, per-acre × acres = total).
| Repeatable / economical | pass | Multiple applications per season. |

## Trace

- Tool: `apply_manure`.
- Engine: `calculateManureNutrients`, `manureSetbackCheck`, `manureWinterSpreadAssessment`, `manureVolatilizationLossFraction`, `manureIncorporationTiming`.
- Night caller: storage drawdown.
- Persisted state: application records.
- Observation/alert: violation notices.
- Ledger/NAV: spreading cost is **not modeled** (explicit); nutrient value reaches soil.
- Exact symbols as above.

## Notes

Free will with reduced efficacy and violations is the current intent (not a hard refusal), matching the prompt's warning. No defect found beyond unmodeled labor/machinery cost, which is documented.

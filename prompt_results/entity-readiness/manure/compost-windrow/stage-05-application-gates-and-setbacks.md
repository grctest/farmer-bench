# Stage 5 - Application gates and setbacks

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the setback, winter and prohibition rules gate the finished-compost application and change field nutrient state?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Path | `applyFinishedCompost` (`src/farmbench/engine/manure-storage.ts:984-1152`), reached by `manage_manure action=apply`. |
| Amendment | `applySoilAmendment(state, fieldId, 'compost', clock)` (`src/farmbench/engine/soil-amendments.ts:221-...`): application window, record cap, idempotency, over-application penalty, priced cost or consumed inventory. |
| Setbacks | `manureSetbackCheck` with water/well/house distances, water class, 24h incorporation and vegetated buffer; unknown distances are treated as non-compliant (half efficacy + violation), breach cuts efficacy and records `manure_runoff` (`manure-storage.ts:1012-1064`). |
| Winter | Field-local weather drives `manureWinterSpreadAssessment` with the stored AU and species nutrient basis; a state variance is the only exemption; prohibited application halves efficacy and records `manure_window` (`:1066-1097`). |
| Real effect | `calculateManureNutrients` on finished mass, scaled by efficacy into `applyNutrients` (`:1098-1128`). |
| Mass | The windrow is removed; its mass stays in the ledger as `windrowFeedKg`. |
| Observation | Result data carries nutrients, efficacy and finished/lost kg. |
| Exact symbols | `applyFinishedCompost`, `applySoilAmendment`, `manureSetbackCheck`, `manureWinterSpreadAssessment`. |

## Trace

1. Cured windrow and valid field are required before anything is charged.
2. The amendment path charges its price/window/idempotency rules.
3. Setback and winter gates scale the nutrient write and record violations.
4. Scaled N/P/K reach soil; the windrow is consumed.

## What holds

- Caller cannot forge nutrient values or a winter variance.
- Gates change soil and create records.
- Application is idempotent per clock stamp through the amendment path.

## Gaps

- The amendment price is the market compost price even though the compost is farm-produced; this is a declared cost model, not a defect.

# Stage 3: View versus writer

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Role | Symbol | Behaviour | file:line | Evidence |
|---|---|---|---|---|
| View | `fieldWaterBudgetView` | returns rights ML, used/remaining, well LPM, drought-adjusted LPM, last event, window advice, winterisation, priority advisory | `src/farmbench/engine/water-rights.ts:2118-2194` | source-verified |
| View caller | `get_field_status` | read-only tool row | `src/farmbench/tools/registry/observability.ts:637` | source-verified |
| Writer | `applyIrrigateCompletion` | the only settlement writer of field soil water and irrigation energy in this seam | `water-rights.ts:1670-2035` | source-verified |
| Other water writes | `ensureFieldWater` normalization | allocation reset / lazy default right, invoked by the gate | `water-rights.ts:121-139`, `:180-216` | source-verified |

`fieldWaterBudgetView` performs no mutation: it reduces persisted arrays and
calls pure helpers (`irrigationWindowAdvice`, `winterisationStatus`,
`waterPriorityAdvisory`). Grep shows no assignment to farm state in its body.

The single caveat is SEAM-01: the *feasibility* path (not the view) persists
normalized water. The view itself is correctly read-only.

Stage verdict: **fully functional**.

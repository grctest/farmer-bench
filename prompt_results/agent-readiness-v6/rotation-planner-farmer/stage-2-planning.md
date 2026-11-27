# Stage 2: planning

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| record_crop_plan | record_crop_plan | field-work.ts:1261; M/A/E; single registration | `recordCropPlan` -> `cropPlanBudget` | n/a | plan seam; assumption-only figures | result carries budget | n/a | fieldWorkToolEntries, recordCropPlan | source-verified |
| set_tillage_system | set_tillage_system | field-work group | `tillagePolicyFor` consumed by crop-operations | tillage/Night settle | field `tillageSystem`, invariant | n/a | fuel/erosion multipliers | tillage-policy.ts, invariants-extra.ts:1818 | source-verified |
| get_field_budget | get_field_budget | field-work group read | `latestCropPlan` (crop-plan.ts:303) | n/a | no mutation | latest plan | n/a | crop-plan.ts:303 | source-verified |
| record_farm_plan amend | record_farm_plan | farm-plan.ts registry | `recordFarmPlan` -> `farmPlanVariance` | n/a | plan revision seam | variance readout | n/a | farmPlanToolEntries, farmPlanVariance | source-verified |

## Complete source trace

`recordCropPlan` stores caller assumptions and `cropPlanBudget` prices from those assumptions only; `lat.md/crops.md:59` is explicit that budgets are assumption-only and never decide field work. `record_farm_plan amend:true` is the re-baselining path credited in `lat.md/agent-readiness.md`, but the per-field handler drops `amend` (R-04). `set_tillage_system` is validated by `assertTillageState`.

## Stage findings

- R-04: per-field amend is dropped by the handler.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

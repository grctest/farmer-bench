# Stage 2 — Planning

Record a per-field crop plan / budget and a whole-farm plan.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `record_crop_plan`, `get_field_budget` (field-work.ts:1775, 1884), `record_farm_plan` (farm-plan.ts:39). |
| Reachable | Field domain, phase `M/A/E`; a real field must exist. |
| Executed | `recordCropPlan` (crop-plan.ts:292) validates field, crop, flower rejection, finite non-negative numbers; `recordFarmPlan` (farm-plan.ts:94). |
| Effective | Plan persisted with id `CROPPLAN-<year>-<n>`, revision/supersedes when replacing the same field/year (crop-plan.ts:352-357). Budget is explicitly assumption-only (`cropPlanBudget`, crop-plan.ts:161). |
| Observable/recoverable | `get_field_budget` returns the latest plan, its budget and ledger variance (field-work.ts:1889-1906). |
| Settled/durable | `extendedSystems.cropPlans` bounded by `MAX_CROP_PLANS` (crop-plan.ts:336). |
| Repeatable/economical | Re-recording replaces the prior plan and bumps revision. |

## Per-stage trace

- **Tool/schema:** `record_crop_plan {fieldId, cropId, plannedAcres,
  targetYieldBuPerAcre, seedCostCentsPerAcre, fertilizerCostCentsPerAcre,
  chemicalCostCentsPerAcre, expectedPriceCentsPerBu, notes?}`;
  `record_farm_plan {..., amend?}`.
- **Handler:** `src/farmbench/tools/registry/field-work.ts` (calls
  `recordCropPlan`), `src/farmbench/tools/registry/farm-plan.ts` (calls
  `recordFarmPlan`).
- **Engine mutation:** `extendedSystems.cropPlans.plans`,
  `extendedSystems.farmPlans`.
- **Persisted state/invariants:** `assertFarmPlanState` (`state/invariants-extra.ts`).
- **Observation/alert:** `get_field_budget`.
- **Ledger/NAV:** plan values are assumptions; realized variance reads ledger
  and inventory (`cropPlanLedgerVariance`).
- **Source symbol:** `src/farmbench/engine/crop-plan.ts#recordCropPlan`,
  `#cropPlanBudget`, `#latestCropPlan`, `src/farmbench/engine/farm-plan.ts#recordFarmPlan`,
  `#farmPlanVariance`.
- **Evidence class:** source-verified.

## Notes

The engine's `recordCropPlan` accepts `amend` (crop-plan.ts:332), but the public
handler at field-work.ts:1785-1801 never copies `amend` from the arguments, so a
per-field amendment is impossible through the tool (finding R-06). Plan identity
is the field+year pair, not a caller id.

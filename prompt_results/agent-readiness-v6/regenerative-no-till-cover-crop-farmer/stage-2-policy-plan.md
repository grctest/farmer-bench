# Stage 2 - Policy and plan

Persisting a no-till/reduced-till strategy and recording an advisory crop plan, and whether later operation handlers actually read the policy. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `set_tillage_system` registered once at `field_work` order 24.5, phase `M/A/E`; `record_crop_plan` and `get_field_budget` in the same group | `src/farmbench/tools/registry/field-work.ts:1692`; `#fieldWorkToolEntries` | source-verified | Pass |
| Reachable | `set_tillage_system` requires a known field id (`UNKNOWN_FIELD`) and a published system (`VALIDATION_ERROR` otherwise) | `field-work.ts:1698-1716` | source-verified | Pass |
| Executed - policy | Persists `field.tillageSystem` on the field record; no cash cost | `field-work.ts:1710-1715` | source-verified | Pass |
| Effective - policy | Every policy field has a live consumer: fuel multiplier in the scheduler, erosion multiplier in agronomy, residue retention and compaction factor in `crop-operations`, per-tick policy settlement in field weather, P stratification in agronomy | `src/farmbench/engine/scheduler/index.ts:2476`; `src/farmbench/engine/agronomy.ts:1486,1477`; `src/farmbench/engine/crop-operations.ts:1882,1944`; `src/farmbench/engine/agronomy-field-weather.ts:161`; `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES` | source-verified | Pass |
| No-till refusal | A `till` work order on `no_till`/`strip_till` returns `TILLAGE_SYSTEM_CONFLICT` with the reason before the order is appended; contractor tillage and co-op/machinery paths use the same `tillageSystemForbids`; the invariant re-asserts it on active orders | `src/farmbench/tools/registry-work-orders.ts:531-540`; `src/farmbench/tools/registry/machinery/hire-contractor.ts:298`; `src/farmbench/engine/state/invariants-extra.ts:2056` | source-verified | Pass |
| Executed - plan | `record_crop_plan` validates a real field, non-negative finite numbers, refuses flower crops (`NON_BUSHEL_LOT_CODE`), requires a prior same-field-year plan for `amend`, caps the collection, assigns `CROPPLAN-<year>-<n>` with revision/supersedes | `src/farmbench/engine/crop-plan.ts#recordCropPlan` | source-verified | Pass |
| Caller assumptions | `cropPlanBudget` is explicitly `assumptionOnly: true`, `basis: 'agent assumptions'`; the plan never changes cash, yield or rules | `crop-plan.ts#cropPlanBudget` | source-verified | Pass |
| Observable | `get_field_budget` returns budget and ledger variance; a plan's tillage system and notes are persisted records | `field-work.ts:1910-1930` | source-verified | Pass |
| Settled / durable | Plans persist on `extendedSystems.cropPlans`; the bounded collection is validated by expansion invariants | `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | source-verified | Pass |
| Replan | An amended plan keeps one record per field-year (prior replaced, not duplicated), so repeated amendments cannot grow the collection per edit | `crop-plan.ts#recordCropPlan` (retained filter) | source-verified | Pass |

## Notes

- The policy is not decorative: all five `TillagePolicy` fields reach a live engine consumer (source-verified), unlike a policy field that is only exported.
- No-till refusal is a clean domain rejection, not a harness error, at order creation; the invariant is a second line of defence (source-verified).

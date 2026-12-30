# Stage 2 — Policy and plan

| Field | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` (standard difficulty, full observability, `cellM: 1` zones + grid) |
| Opening scenario | Canonical `buildStartingState`: `F-001` (40 ac, 2 strip zones), flock `H-001`, cash `10,000,000 c` |
| Horizon | 365-day crop year (1,460 ticks) |
| Evidence class | `source-verified` (runtime not re-probed) |

## Scope

`set_tillage_system`, `record_crop_plan`, and `get_field_budget`; verify the field's persisted `tillageSystem`, caller-supplied budget assumptions, amendment/replan behavior, and whether later operation handlers read the policy.

## Verdict for this stage

**Partially functional (source-verified).** The no-till policy persists and is read by work-order creation, the scheduler fuel/wear path, and the agronomy erosion/residue path. Crop-plan budgets are explicitly caller assumptions and do not enter settlement. Two residual defects: the engine's `amend` replan flag is unreachable from `record_crop_plan` (F22-02), and realized plan variance only sees the two harvest-repair postings that carry `fieldId` (F22-01). `latestCropPlan` also ignores crop year (F22-05).

## End-to-end trace

| Check | Detail | Evidence class |
|---|---|---|
| Exposed — tillage | `set_tillage_system` (`src/farmbench/tools/registry/field-work.ts:1845`, domain `field_work`, phase `M/A/E`, generated closed schema includes `fieldId`/`field_id`, `tillageSystem`/`system`). | source-verified |
| Handler — tillage | Inline handler reads `fieldId` and `tillageSystem`/`system`, validates with `isTillageSystem` (`src/farmbench/engine/tillage-policy.ts:59`) and writes `field.tillageSystem`. Unknown system returns `VALIDATION_ERROR`; unknown field returns `UNKNOWN_FIELD`. | source-verified |
| Policy table | `TILLAGE_POLICIES` (`src/farmbench/engine/tillage-policy.ts:22`): conventional `(fuel 1, erosion 1, residue 0.5, compaction 1)`, reduced `(0.7, 0.7, 0.65, 0.9)`, strip_till `(0.5, 0.5, 0.75, 0.8)`, no_till `(0.05, 0.25, 0.9, 0.7)`, ridge `(0.8, 0.6, 0.7, 0.85)`. | source-verified |
| Live readers | (1) `createOperationWorkOrder` refuses `till` on a forbidding system with `TILLAGE_SYSTEM_CONFLICT` and `reason: tillageConflictReason(...)` (`src/farmbench/tools/registry-work-orders.ts:992-1001`; `TILLAGE_FORBIDDEN_OPERATIONS` at `tillage-policy.ts:71`). (2) `runScheduler` scales till fuel/wear by `tillagePolicyFor(field).fuelMultiplier` (`src/farmbench/engine/scheduler/index.ts:2566-2586`). (3) `createAgronomySystem` applies `tillagePolicySettlement` (residue decay + compaction relief), `tillagePolicyFor(...).erosionMultiplier`, and `tillageStratifiesPhosphorus` (`src/farmbench/engine/agronomy.ts:1537-1546`; `src/farmbench/engine/agronomy-field-weather.ts:162`). (4) `applyFieldOperationCompletion` reads the policy for residue retention and compaction on till passes (`src/farmbench/engine/crop-operations.ts:1889-1955`). (5) Invariant `assertTillageSystem` rejects a persisted conflicting till order (`src/farmbench/engine/state/invariants-extra.ts:2538`). (6) Contractor hire `hire_contractor` and coop settlement also refuse a no-till till (`src/farmbench/tools/registry/machinery/hire-contractor.ts:338`; `src/farmbench/engine/coop-system.ts:1110,1321`). | source-verified |
| Exposed — plan | `record_crop_plan` (`field-work.ts:1955`) and `get_field_budget` (`field-work.ts:2063`). Exported closed schema for `record_crop_plan` includes `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `plannedAcres`, `targetYieldBuPerAcre`, `seedCostCentsPerAcre`, `fertilizerCostCentsPerAcre`, `chemicalCostCentsPerAcre`, `expectedPriceCentsPerBu`, `notes` (from `src/farmbench/tools/input-schema-fallbacks.json`). | source-verified |
| Handler — plan | `recordCropPlan` (`src/farmbench/engine/crop-plan.ts:287`) validates field existence, non-empty ids, refuses flower bunch crops with `NON_BUSHEL_LOT_CODE`, rejects non-finite/negative numbers, enforces `MAX_CROP_PLANS = 50`, captures `tillageSystem: field.tillageSystem ?? 'conventional'`, and creates a revision (`revision`/`supersedes`) when a same-field same-year plan exists. | source-verified |
| Budget | `cropPlanBudget` (`crop-plan.ts:157`) computes cost/revenue/margin solely from the caller's six numbers; returns `assumptionOnly: true` and `basis: 'agent assumptions'`. It never reads field, market, catalog or ledger truth. `get_field_budget` also attaches `cropPlanLedgerVariance` (`crop-plan.ts:249`). | source-verified |
| Mutation | Plan record stored under `extendedSystems.cropPlans.plans`; no ledger change; `record_crop_plan` returns `{plan, budget}`. | source-verified |
| Observation | `get_field_budget` returns `plan: null` when no plan is recorded; otherwise plan, budget and ledger variance. Plan/field status is also visible through `get_field_status.tillageSystem`. | source-verified |
| Settled / durable | Plans persist across ticks via `extendedSystems`; bounded at 50 and included in state snapshots/invariants? `cropPlans` is an additive optional seam read by `crop-plan.ts` and `field-work.ts`; no Night mutator touches it except the supported-deduction ceiling (`recomputeSupportedDeductionCeilingAtNight`). | source-verified |
| Amendment / replan | **Gap:** the engine `recordCropPlan` accepts `CropPlanInput.amend`, with a `PRECONDITION_FAILED` guard when amending an unfiled field. The public `record_crop_plan` handler never passes `amend` and the generated schema omits it (F22-02). A second filing therefore always replaces the same-year plan and bumps `revision` regardless of `amend`. | source-verified |
| Realized variance | `cropPlanLedgerVariance` sums every debit in postings where `postingFieldId(posting) === plan.fieldId` and every lot with `productId === plan.cropId`. Only two postings are stamped by `withPostingFieldId` (the harvest stone-damage and rock-ingestion repairs, `crop-completion-harvest.ts:592,633`), so seed, fertilizer, chemical, field-work, storage and sale costs are not in `realizedCostCents` (F22-01). | source-verified |

## No-till refusal path

1. Agent calls `set_tillage_system {fieldId: 'F-001', tillageSystem: 'no_till'}` → field seam stores `no_till`.
2. Agent later calls `start_work_order {fieldId: 'F-001', operation: 'till', ...}` → `createOperationWorkOrder` reaches `tillageSystemForbids(field, 'till')` (`registry-work-orders.ts:992`) and returns `TILLAGE_SYSTEM_CONFLICT` with `tillageSystem: 'no_till'`, `reason: 'NO_TILL_FORBIDS_TILL'`, no order appended, no cash posted (usable refusal).
3. Same refusal applies to `hire_contractor` (`till`) and coop contractor settlement; the invariant additionally rejects any persisted conflicting till order.
4. On a allowing policy, fuel/wear is scaled and residue/compaction are settled through `applyFieldOperationCompletion` + `tillagePolicySettlement` per tick, including without a till pass.

## Findings touched

- F22-01 (Medium): plan variance misses most realized costs.
- F22-02 (Low): `amend` replan flag not exposed by `record_crop_plan`.
- F22-05 (Low): `latestCropPlan` ignores crop year.

## Regression scenarios

- Positive: set `no_till` then request `till`; expect `TILLAGE_SYSTEM_CONFLICT` with a specific reason and no work order. Record a corn plan and confirm `get_field_budget.budget.assumptionOnly === true`.
- Negative: setting an unknown tillage string returns `VALIDATION_ERROR` and leaves the field policy unchanged; a re-filing with `amend: true` on a field with no prior plan must return `PRECONDITION_FAILED` (currently unreachable through the schema — F22-02).

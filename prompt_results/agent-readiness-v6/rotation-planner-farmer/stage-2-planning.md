# Stage 2 — Planning

Record caller-assumption budgets, whole-field tillage strategy and the whole-farm
plan, then read the latest per-field plan back. Treat caller yields/prices as
assumptions, never engine truth.

Baseline (declared, not executed): seed 1 · `realism_v1` · `standard` opening ·
365-day horizon. Evidence class: **source-verified**; no runtime probe.

## Trace

| Tool / action | Schema (provider-visible) | Registry / availability | Handler → engine | Persisted state & invariants | Evidence |
|---|---|---|---|---|---|
| `record_crop_plan` (domain `field_work`, phase `M/A/E`) | Generated fallback: `field_id`, `crop_id`/`crop`; budget keys `plannedAcres`, `targetYieldBuPerAcre`, `seedCostCentsPerAcre`, `fertilizerCostCentsPerAcre`, `chemicalCostCentsPerAcre`, `expectedPriceCentsPerBu`, `notes`; **no `amend`**, no `fieldId`/`cropId` in the exported schema | One entry (`registry/field-work.ts:1955`); no `available`; validator accepts camelCase via `validateToolArgs` alias expansion and silently accepts `amend` (wide domain schema) though the handler never reads it (R-09) | `registry-work-order-planting` handler builds `CropPlanInput` with `numberArg(..., 0)` and calls `recordCropPlan` (`crop-plan.ts:287`) → validates real field, non-empty ids, non-finite/negative numbers, flower rejection | `state.extendedSystems.cropPlans.plans` (cap 50), `CROPPLAN-${yearIndex}-${plans.length+1}` — id collides on amend (R-02); `latestCropPlan` ignores year (R-14); invariants `assertCropAnimalCareState` | `source-verified` |
| `get_field_budget` (domain `field_work`, phase `*`) | `field_id` only (+ shared read keys) | One entry (`registry/field-work.ts:2063`); visible | `latestCropPlan(state, fieldId)` → `cropPlanBudget` + `cropPlanLedgerVariance` | Returns `{plan, budget, ledgerVariance}`; budget is `assumptionOnly:true`, `basis:'agent assumptions'`; variance is mis-attributed (R-08); not flagged `readOnly` | `source-verified` |
| `set_tillage_system` (domain `field_work`, phase `M/A/E`) | `action`, `fieldId`/`field_id`, `tillageSystem`/`system` | One entry (`registry/field-work.ts:1845`); visible | validates `isTillageSystem`, finds field, writes `field.tillageSystem` | `assertTillageState` only checks pending orders; a pending `till` + switch to `no_till` makes the state invalid and the call is rejected as `INVARIANT_VIOLATION` (R-11) | `source-verified` |
| `record_farm_plan` (domain `finance`, phase `M/A/E`) | Exported schema includes `amend`, `plannedRevenueCents`, `plannedExpenseCents`, `capitalIntentCents`, `acreageByEnterprise`, `note` | One entry (`registry/farm-plan.ts:22`); visible | handler forwards `amend: input['amend'] === true`; `recordFarmPlan` (`farm-plan.ts:94`) requires `amend` for a second filing and rejects non-safe-integer or negative cents | `state.extendedSystems.farmPlan.plans`; `FARMPLAN-${yearIndex}-${plans.length+1}` unique; invariants `assertFarmPlanState` checks supersedes chain and monotonic revision | `source-verified` |
| `get_farm_plan_variance` / `get_farm_plan_status` | `planId` etc. | One entry each; visible | `farmPlanVariance(state, plan.id)` derives ledger revenue/expense for the plan year; `farmPlanAlerts` raises unfiled/amended | Reads only; budget from caller assumptions | `source-verified` |

## Numeric and unit integrity

- `recordCropPlan` rejects non-finite/negative numbers and flower crops
  (`NON_BUSHEL_LOT_CODE`); the handler's `numberArg(key, 0)` silently turns a
  missing/invalid budget figure into `0`, so the engine's finite check is
  mostly unreachable from the provider path (minor; folded into R-13).
- `recordFarmPlan` requires `Number.isSafeInteger` non-negative cents; the tool's
  `numberArg` default 0 is safe-integer by construction.
- Budgets are explicitly flagged `assumptionOnly: true`, `basis: 'agent
  assumptions'`; no reference price/yield is leaked by `record_crop_plan`
  (`cropPlanBudget(plan)` is called without a reference).

## Gate assessment

- **Exposed:** yes (one registry entry per tool; correct domain/phase/aliases).
- **Reachable:** yes for all four; no `prerequisite`. `record_crop_plan`'s
  exported schema lacks `fieldId`/`cropId` spelling and `amend` (R-13).
- **Executed:** yes for planning; amendment id collision (R-02) and the
  year-blind latest-plan read (R-14) are defects. `set_tillage_system` has an
  invalid-state path (R-11).
- **Effective:** the plan is a record, not a rule; budgets never settle.
  Tillage strategy feeds `tillagePolicyFor`/`tillagePolicySettlement` and
  `assertTillageSystem` in crop operations (live).
- **Settled/durable:** plans persist on `extendedSystems` and survive retries;
  `assertCropAnimalCareState` and `assertFarmPlanState` guard them. The
  ledger-variance attribution is not a reliable settlement read (R-08).

**Stage verdict:** partially functional (source-verified). No runtime claim.


---

**Post-remediation status (2026-12-31):** findings in this stage were implemented and verified; see the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md). The audit trace above is preserved as the pre-remediation snapshot.

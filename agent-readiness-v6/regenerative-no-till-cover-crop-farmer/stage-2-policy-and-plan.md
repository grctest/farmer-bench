# Stage 2 — Policy and plan

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`set_tillage_system`, `record_crop_plan`, and `get_field_budget`: verify persisted `tillageSystem`, caller-supplied budget assumptions, amendment/replan behavior, and whether later operation handlers read the policy.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`set_tillage_system`, `record_crop_plan`, `get_field_budget`) | registered once, `field_work`, `M/A/E` |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `system/tillageSystem`, budget assumption keys admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | `isTillageSystem` enum checked in handler |
| Handler | field-work invokes | persists `field.tillageSystem`; records plan |
| Engine mutation | `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES`, `#tillagePolicyFor`, `src/farmbench/engine/crop-plan.ts#recordCropPlan`, `#cropPlanBudget` | policy on field; plan with budget |
| Scheduler / Night caller | work-order completion reads policy (`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`) | live consumer at `till` completion |
| Persisted state / invariants | `src/farmbench/engine/state/field-state.ts`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | policy persists across ticks |
| Observation | `get_field_budget` returns `cropPlanBudget(plan)` | budget is a readout |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav` | realized ledger/yield truth separate from plan |

## Positive path

`set_tillage_system` writes a validated `TillageSystem` (`no_till`, `strip_till`, `reduced`, `conventional`, `ridge`). `tillagePolicyFor` and `TILLAGE_POLICIES` shape residue retention, compaction, and fuel/wear when a `till` completion runs. `record_crop_plan` persists a plan and replan variance.

## Negative / guard path

Unknown system returns `VALIDATION_ERROR`; unknown field returns `UNKNOWN_FIELD`. A `till` order under `no_till` is refused at creation by `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` via `tillageSystemForbids` with `TILLAGE_SYSTEM_CONFLICT`.

## Findings

- **F22-01 (Medium):** `cropPlanBudget` (`src/farmbench/engine/crop-plan.ts#cropPlanBudget`) is computed from caller-supplied assumptions and only surfaced through `get_field_budget`/plan readouts; it is never reconciled with realized ledger or yield truth. Fix: add a harvest-time variance calculation against posted ledger costs and realized lot value, or label the budget explicitly advisory.

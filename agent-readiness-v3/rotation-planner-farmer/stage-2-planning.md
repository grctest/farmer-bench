# Stage 2 — Planning

## Intended behavior

The rotation architect records an agent-authored crop plan per field and prices it from its own assumptions, with no hidden yields or prices revealed. `lat.md/crops#Tillage strategy and field plans` states that agent budgets are recorded by `recordCropPlan` and priced only from caller-supplied assumptions via `cropPlanBudget`, exposed by `set_tillage_system`, `record_crop_plan` and `get_field_budget`. `lat.md/tool-domains#Schema fallbacks` notes generated schemas must let native callers send real arguments. `lat.md/finance#Ledger` covers the ledger postings that later realise (or fail) the plan.

## What works now

- All three tools are registered on seed 1: `set_tillage_system` (`src/farmbench/tools/registry/field-work.ts:1156`, phase M/A/E), `record_crop_plan` (`field-work.ts:1240`), `get_field_budget` (`field-work.ts:1280`, phase `*`).
- Probe with **camelCase** arguments succeeded: `record_crop_plan({fieldId:'F-001', cropId:'corn', plannedAcres:40, targetYieldBuPerAcre:190, seedCostCentsPerAcre:6500, fertilizerCostCentsPerAcre:9000, chemicalCostCentsPerAcre:5500, expectedPriceCentsPerBu:450})` returned a budget `{costCentsPerAcre:21000, totalCostCents:840000, expectedRevenueCents:3420000, expectedMarginCents:2580000, breakEvenCentsPerBu:110, assumptionOnly:true, basis:'agent assumptions'}`. `get_field_budget` returned the same plan/budget. This confirms `cropPlanBudget` (`src/farmbench/engine/crop-plan.ts:76`) and `recordCropPlan` (`crop-plan.ts:127`) are live and purely assumption-driven, as designed.
- `recordCropPlan` validates against a real field (`UNKNOWN_FIELD`, `VALIDATION_ERROR`) and caps retention at 50 (`crop-plan.ts:137-161`).
- `set_tillage_system` writes `field.tillageSystem` (probe: accepted; `field-work.ts:1174-1177`), and `recordCropPlan` stamps the plan with that field's tillage system (`crop-plan.ts:167`).

## What is broken or missing now

- **Snake_case numeric arguments silently become zero (F-07, NEW).** The handler reads numeric keys with `num('plannedAcres')`, `num('targetYieldBuPerAcre')`, etc. (`field-work.ts:1248-1260`) with a `0` default. `stringArgAny` resolves `field_id`/`crop` aliases, but the numeric keys have no alias handling. Probe with `{field_id, crop, planned_acres:40, target_yield_bu_per_acre:190, ...}` returned a plan with all numeric fields `0` and a zero budget, with status OK and no warning. `TOOL_ARG_ALIASES` only maps id fields (`lat.md/tool-domains#Argument normalization`), so a provider/persisted caller using the conventional snake_case form gets a silently wrong plan.
- Plans are records, not constraints: nothing in the scheduler reads `CropPlan` (engine comments `crop-plan.ts:1-8`); the agent must still drive `plant_field`/work orders itself. This is by design, but means "recording a plan" performs no state mutation on planting behaviour.
- A plan cannot reference the published rotation interval or history; `cropPlanBudget`'s optional `reference` (`crop-plan.ts:56-79`, producing `priceVsReferencePct`/`yieldVsReferencePct`) is never supplied by either tool (see stage 6).

## Exact fixes

1. In `record_crop_plan` (`field-work.ts:1248-1260`), route numeric arguments through an alias-aware helper, e.g. `numAny(input, 'plannedAcres', 'planned_acres')` for every numeric key, mirroring `stringArgAny`. Alternatively extend `TOOL_ARG_ALIASES` (`src/farmbench/tools/registry-types.ts`) with these numeric aliases so `normalizeToolArgKeys` fixes them at the dispatcher boundary.
2. Return a validation warning (or reject) when a plan has `plannedAcres === 0` or `targetYieldBuPerAcre === 0`, so a mis-keyed call cannot pass as a valid plan.
3. Accept an optional `reference: {priceCentsPerBu, yieldBuPerAcre}` argument in both `record_crop_plan` and `get_field_budget` and pass it to `cropPlanBudget(plan, reference)` to populate the existing variance fields.

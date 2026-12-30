# Verification

Static re-verification on 2026-12-28 against the current `src/`, `lat.md/`, `README.md` and `CHANGELOG.md` tree. No runtime probe was run.

## Audit header

| Field | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` (standard difficulty, full observability, `cellM: 1` zones + grid) |
| Opening scenario | Canonical `buildStartingState`: `F-001` (40 ac, 2 strip zones), flock `H-001`, cash `10,000,000 c` |
| Horizon | 365-day crop year (1,460 ticks) |
| Evidence classes | `source-verified`, `committed-artifact`, `runtime-probed`, `historical` |
| Runtime probes | none (operator authorization absent) |

## Source symbol anchors

`callers` is the number of distinct `src/` files matching the identifier (`rg -o -w`).

| Anchor | Present | Declared / exported | `src/` files |
|---|---|---|---|
| `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES` | yes | yes | 5 |
| `src/farmbench/engine/tillage-policy.ts#tillagePolicyFor` | yes | yes | 10 |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | 11 |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | 3 |
| `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` | yes | yes | 5 |
| `src/farmbench/engine/soil.ts#applyNutrients` | yes | yes | 19 |
| `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | 4 |
| `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | yes | yes | 8 |
| `src/farmbench/engine/field-history.ts#rotationPenaltyForFieldZone` | yes | yes | 4 |
| `src/farmbench/engine/field-history.ts#rotationAcceptance` | yes | yes | 13 |
| `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` | yes | yes | 6 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | 12 |
| `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES` | yes | yes | 12 |
| `src/farmbench/engine/intercropping.ts#plantIntercrop` | yes | yes | 3 |
| `src/farmbench/engine/intercropping.ts#terminateIntercrop` | yes | yes | 5 |
| `src/farmbench/engine/intercropping.ts#intercropFactor` | yes | yes | 5 |
| `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` | yes | yes | 3 |
| `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES` | yes | yes | 13 |
| `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | yes | yes | 5 |
| `src/farmbench/engine/soil-amendments.ts#amendmentUptakeFactor` | yes | yes | 7 |
| `src/farmbench/engine/soil-amendments.ts#amendmentWaterFactor` | yes | yes | 7 |
| `src/farmbench/engine/soil-amendments.ts#amendmentNitrogenCredit` | yes | yes | 5 |
| `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries` | yes | yes | 3 |
| `src/farmbench/engine/crop-plan.ts#recordCropPlan` | yes | yes | 3 |
| `src/farmbench/engine/crop-plan.ts#cropPlanBudget` | yes | yes | 6 |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | 6 |
| `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` | yes | yes | 33 |
| `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | yes | yes | 5 |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | 7 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | 32 |
| `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 43 |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | 5 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | 40 |
| `src/farmbench/engine/soil.ts#coverFractionForField` | yes | yes | 7 |
| `src/farmbench/engine/soil.ts#nitrateLeachingKgHa` | yes | yes | 6 |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | yes | 3 |

## Zero-caller / dead-symbol audit

| Symbol | `src/` files | Note |
|---|---|---|
| `tillagePolicyFor` | 10 | live in crop-operations, agronomy, scheduler, coop |
| `fieldWorkToolEntries` | 3 | wired into registry |
| `intercroppingToolEntries` | 3 | wired into registry |
| `soilAmendmentToolEntries` | 3 | wired into registry |
| `terminateIntercrop` | 5 | live via tool + terminate_cover completion |
| `withPostingFieldId` | 1 (definition) + 2 call sites in `crop-completion-harvest.ts` | confirms F22-01 |
| `latestCropPlan` | 1 call site (`field-work.ts:2072`) | confirms F22-05 |
| `COVER_MIX_NITROGEN_CREDIT_LB_AC` | read from catalog `cover_mix.json` (38 lb/ac) | confirms whole-field cover path |

No prompt-anchored symbol had zero live callers beyond its declaration. The only dead branch found is the `amend` guard in `recordCropPlan` (F22-02) and the doc-only `till`-terminates-cover claim (F22-06).

## Cited source files

- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-nutrients.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/crop-plan.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/field-history.ts` — present
- `src/farmbench/engine/intercropping.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/soil-amendments.ts` — present
- `src/farmbench/engine/soil.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/tillage-policy.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry-work-order-planting.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/intercropping.ts` — present
- `src/farmbench/tools/registry/soil-amendments.ts` — present
- Additional files traced: `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry/observability.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/tools/registry/inputs.ts`, `src/farmbench/engine/scenario.ts`, `src/farmbench/engine/crop-zone-commit.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-quality.ts`.

## Schema-parity checks (source-verified)

| Tool | Exported schema source | Required/relevant args covered | Verdict |
|---|---|---|---|
| `set_tillage_system` | generated `fallbackInputSchema` + extras | `fieldId`/`field_id`, `tillageSystem`/`system` | pass |
| `record_crop_plan` | generated from `input-schema-fallbacks.json` | field, crop, six budget numbers, notes; **no `amend`** | gap (F22-02) |
| `get_field_budget` | generated read schema | `fieldId`/`field_id` | pass |
| `plant_field` | declared `schemaWithExtraArgs` + zone scope | crop, seed, machine/operator, zone scope | pass |
| `plant_intercrop` | generated schema | field, companion id | pass (note F22-07 catalog gap) |
| `apply_soil_amendment` | generated schema | field, amendment id; unmodelled keys echoed | pass |
| `get_amendment_status` | generated read schema (description names "field") | `fieldId`/`field_id` retained | pass |
| `terminate_intercrop` | generated schema | field id | pass |
| `get_intercrop_status` | generated read schema | no args read by handler | pass |
| `scout_field` / `spray_field` / `fertilise_field` / `irrigate_field` | declared/generated schemas | full arg surfaces | pass |
| `harvest_field` | declared schema | combine settings, header, frost override, acres | pass |
| `sell_spot` | declared schema | lot/crop/quantity; price keys ignored | pass |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/state-seams.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/scoring.md` | yes |

## Checks not run (by instruction)

- No `bun test`, no full `bun run check`, no live model provider, and no fixed-seed public-dispatcher probe (no operator authorization).
- Committed artifacts (golden/reference outputs) were not treated as proof of today's source behaviour; runtime behaviour remains **not re-probed**.

## Summary

- Anchors checked: 37
- Missing anchors: 0
- Zero-caller prompt anchors: 0
- lat.md references unresolved: 0
- Open findings: 3 Medium (F22-01, F22-B, F22-04) + 4 Low (F22-02, F22-05, F22-06, F22-07)

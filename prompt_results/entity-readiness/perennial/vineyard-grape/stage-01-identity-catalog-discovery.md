# Stage 1 — Identity, catalog exclusion and discovery (`grape`)

**Verdict: Partially functional.** The profile, predicates, discovery and catalog exclusion pass; the `training_system` schema alias does not.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `PERENNIAL_PROFILES.grape` matches the advertised facts | S | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:43–58` | pass |
| `PerennialCropId`, `isPerennialCropId`, `isTrainingSystem` admit grape | S | `perennial-blocks.ts:150`, `:159`, `:164` | pass |
| `get_perennial_profiles` exposes grape, care windows and `noMonetizationPath` | S | `src/farmbench/tools/registry/perennial-blocks.ts:250–299` | pass |
| Grape absent from `CROP_IDS` and annual crop data | S | `src/farmbench/catalog/schemas.ts#CROP_IDS:43–59`; `catalog/data/crops/` | pass |
| `plant_field` refuses a field with a block | S | `src/farmbench/tools/registry/field-work.ts:116–126` | pass |
| `get_crop_guide` discloses the grape profile | S | `src/farmbench/tools/registry/observability.ts:1311`, `:1622–1630` | pass |
| Exactly one registry entry per perennial tool, none placeholder | S | `src/farmbench/tools/registry.ts#orderedTools:151`, `#TOOL_BY_NAME:453` | pass |
| Exported schema admits `training_system` alias | S | `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:506–609`; `registry-types.ts#TOOL_ARG_ALIASES:231–304` | fail P-10 |

## Trace

`TOOL_REGISTRY` (`registry.ts:401`) → `providerVisibleTools` (`:541`) → `exportToolSchemas` (`:607`) → `availableToolsForState` (`:519`) → `validateToolArgs` (`tool-validation.ts:30`) → `normalizeToolArgKeys` (`registry-types.ts:311`) → `invokeTool` (`dispatcher.ts:805`) → `establish_perennial_block` (`registry/perennial-blocks.ts:60–96`) → `establishBlock` (`perennial-blocks.ts:206`). No engine mutation, scheduler/Night caller, ledger or NAV effect in stage 1. Observation is read-only via `get_perennial_profiles` and `get_crop_guide`. Display facts are profile-derived, never caller-supplied. Doc drift P-11 applies (`lat.md/crops.md:61` omits strawberry but lists grape correctly).

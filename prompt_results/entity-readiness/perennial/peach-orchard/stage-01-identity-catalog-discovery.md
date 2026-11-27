# Stage 1 — Identity, catalog exclusion and discovery (`peach`)

**Verdict: Partially functional.** Profile and discovery pass; `training_system` schema alias fails.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `PERENNIAL_PROFILES.peach` matches advertised facts | S | `engine/perennial-blocks.ts#PERENNIAL_PROFILES:59–74` | pass |
| `PerennialCropId`, `isPerennialCropId`, `isTrainingSystem` admit peach | S | `perennial-blocks.ts:150`, `:159`, `:164` | pass |
| `get_perennial_profiles` exposes bearing 3, windows, costs, price | S | `tools/registry/perennial-blocks.ts:250–299` | pass |
| Peach absent from `CROP_IDS` and crop data | S | `catalog/schemas.ts#CROP_IDS:43–59`; `catalog/data/crops/` | pass |
| `plant_field` refuses occupied block field | S | `tools/registry/field-work.ts:116–126` | pass |
| `get_crop_guide` discloses peach profile | S | `tools/registry/observability.ts:1311`, `:1622–1630` | pass |
| Exactly one registry entry per perennial tool | S | `tools/registry.ts#orderedTools:151`, `#TOOL_BY_NAME:453` | pass |
| Exported schema admits `training_system` alias | S | `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`; `registry-types.ts#TOOL_ARG_ALIASES` | fail P-10 |

## Trace

`TOOL_REGISTRY` (`registry.ts:401`) → `providerVisibleTools:541` / `exportToolSchemas:607` → `availableToolsForState:519` → `validateToolArgs` (`tool-validation.ts:30`) → `normalizeToolArgKeys` (`registry-types.ts:311`) → `invokeTool` (`dispatcher.ts:805`) → `establish_perennial_block` handler (`registry/perennial-blocks.ts:60–96`) → `establishBlock` (`perennial-blocks.ts:206`). No mutation, scheduler/Night, ledger or NAV in stage 1; observation via `get_perennial_profiles` and `get_crop_guide` is read-only. Facts are profile-derived. Doc drift P-11 (`lat.md/crops.md:61` omits strawberry) does not affect peach facts.

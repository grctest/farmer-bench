# Stage 1 — Identity, catalog exclusion and discovery (`strawberry`)

**Verdict: Partially functional.** Profile and discovery pass, including the provisional tag; `training_system` schema alias fails.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `PERENNIAL_PROFILES.strawberry` matches advertised facts | S | `engine/perennial-blocks.ts#PERENNIAL_PROFILES:96–111` | pass |
| `isPerennialCropId` / `isTrainingSystem` admit strawberry | S | `perennial-blocks.ts:159`, `:164`, `:150` | pass |
| `get_perennial_profiles` exposes strawberry, windows, `noMonetizationPath: false`, `provisional` tag | S | `tools/registry/perennial-blocks.ts:261–296`, `:283`, `:285–287` | pass |
| Strawberry absent from `CROP_IDS` and crop data | S | `catalog/schemas.ts#CROP_IDS:43–59`; `catalog/data/crops/` | pass |
| `plant_field` refuses block-occupied field | S | `tools/registry/field-work.ts:116–126` | pass |
| `get_crop_guide` discloses strawberry profile | S | `tools/registry/observability.ts:1311`, `:1622–1630` | pass |
| Exactly one registry entry per perennial tool | S | `tools/registry.ts#orderedTools:151`, `#TOOL_BY_NAME:453` | pass |
| Provisional tag registered in catalog provenance | S | `catalog/provisional.ts#PROVISIONAL_REGISTER`, `catalog/source-register.ts` — no entry | fail P-12/P-13 |
| Exported schema admits `training_system` alias | S | `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`; `registry-types.ts#TOOL_ARG_ALIASES` | fail P-10 |

## Trace

`TOOL_REGISTRY` (`registry.ts:401`) → `providerVisibleTools:541`/`exportToolSchemas:607` → `availableToolsForState:519` → `validateToolArgs` (`tool-validation.ts:30`) → `normalizeToolArgKeys` (`registry-types.ts:311`) → `invokeTool` (`dispatcher.ts:805`) → `establish_perennial_block` handler (`registry/perennial-blocks.ts:60–96`) → `establishBlock` (`perennial-blocks.ts:206`). Stage 1 is read-only: disclosure tools derive facts from `PERENNIAL_PROFILES` and `FAST_BEARING_PERENNIAL_PROVISIONAL`, not caller input. The tag honestly marks yield/price unverified but has no live settlement effect (P-13). `lat.md/crops.md:61` omits strawberry entirely (P-11), though `lat.md/plan-prompts.md:29` mentions the provisional one-year profile.

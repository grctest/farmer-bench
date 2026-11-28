# Stage 1: Identity, catalog and discovery — winter wheat

**Stage verdict: Fully functional.** `winter_wheat` is unique with vernalization and a discoverable `year_offset=1` harvest; no phantom straw lot.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Catalog row | `src/farmbench/catalog/data/crops/winter_wheat.json:1-72 / schemas.ts#CROP_IDS:43` | source-verified | GDD 0/25/1650, `vernalization_included:true`, 80 bu/ac, 600¢, 1.35M seeds/ac, 0.85 stand |
| Flags/offset | `src/farmbench/catalog/data/crops/winter_wheat.json:45-58,72` | source-verified | `stubble_crop`, `storage_sensitive`, `straw_yielding`; harvest `year_offset:1` |
| Horizon disclosure | `src/farmbench/tools/registry/observability.ts:1693-1707` | source-verified | `harvestHorizon` publishes `requiresMultiYear:true` and `enablingTool:'season --days 730'` |

## Complete end-to-end trace

- Catalog: JSON row in `src/farmbench/catalog/data/crops/` validated by `src/farmbench/catalog/schemas.ts#CROP_IDS` and loaded by `src/farmbench/catalog/crops.ts#loadCropCatalog`/`#findCropDefinition` (`:15-43,220-225`).
- Registration: `get_crop_guide`/`get_field_status` are single entries in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; crop work and sales register once via `src/farmbench/tools/registry.ts:49,135` and `exportToolSchemas` (`:802`). Provider-visible schema admits `crop_id`/`field_id`/order and lot args.
- The harvest horizon is explicitly published, so an agent can discover the multi-year requirement before planting.
- Observation: `get_crop_guide`/`get_field_status` from `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (`:884-928`, `:1528-1561`, `:1687-1707`) publish window, stage, stress, vernalization (winter wheat) and `harvestHorizon`/`requiresMultiYear` with enabling tool; `buildObservation` (`src/farmbench/engine/observe.ts`) carries alerts and opportunities.

## Findings at this stage

WW-01: the published horizon cannot be reached in the default 365-day run (see stage 6/13).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

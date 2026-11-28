# Stage 1: Identity, catalog and discovery — corn (field)

**Stage verdict: Fully functional.** `corn`, `corn_early`, three seed SKUs and `ip_corn` are distinct resolvable choices; no alias hides a choice.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Catalog row | `src/farmbench/catalog/data/crops/corn.json / schemas.ts#CROP_IDS:43` | source-verified | id `corn`, `Corn (field)`, GDD 10/30/1425, 220 bu/ac, 460¢, 33500 seeds/ac, 148 lb N |
| Varieties/SKU | `src/farmbench/engine/varieties.ts#VARIETIES:29-120 / specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:638` | source-verified | `corn-95rm/105rm/115rm`, `corn_early_95rm` separate; `ip_corn` approves `seed-corn` |
| Alias scope | `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP:89 / yield.ts#waterStressCropIdFor:215-219` | source-verified | early corn aliased only for bushel weight and Ky |

## Complete end-to-end trace

- Catalog: JSON row in `src/farmbench/catalog/data/crops/` validated by `src/farmbench/catalog/schemas.ts#CROP_IDS` and loaded by `src/farmbench/catalog/crops.ts#loadCropCatalog`/`#findCropDefinition` (`:15-43,220-225`).
- Registration: `get_crop_guide`/`get_field_status` are single entries in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; crop work and sales register once via `src/farmbench/tools/registry.ts:49,135` and `exportToolSchemas` (`:802`). Provider-visible schema admits `crop_id`/`field_id`/order and lot args.
- Aliases are narrow and live: `SEED_BUSHEL_CROP.corn_early='corn'` and `waterStressCropIdFor('corn_early')='corn'` only for weight/Ky; identity, GDD and ceiling remain distinct.
- Observation: `get_crop_guide`/`get_field_status` from `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (`:884-928`, `:1528-1561`, `:1687-1707`) publish window, stage, stress, vernalization (winter wheat) and `harvestHorizon`/`requiresMultiYear` with enabling tool; `buildObservation` (`src/farmbench/engine/observe.ts`) carries alerts and opportunities.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

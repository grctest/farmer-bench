# Stage 1: Identity, catalog and discovery — corn early hybrid

**Stage verdict: Fully functional.** `corn_early` is a distinct catalog row with its own GDD/ceiling/SKU; aliases are narrow and do not erase identity.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Catalog row | `src/farmbench/catalog/data/crops/corn_early.json / schemas.ts#CROP_IDS:43` | source-verified | id `corn_early`, `Corn (early hybrid)`, GDD 10/30/1250, 195 bu/ac, 150 lb N, 460¢, 33500 seeds/ac |
| SKU | `src/farmbench/engine/varieties.ts:42-51` | source-verified | `corn_early_95rm` RM 92, GDD 1150, disease 0.55, yield 0.96, cost 9408 vs 9800 |
| Narrow aliases | `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP:89 / yield.ts#waterStressCropIdFor:219 / storage profile aliases` | source-verified | early corn aliases to corn only for bushel weight, Ky, stress weights, specialty spread and grain profile |
| Specialty | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:638` | source-verified | `ip_corn` resolves to approved `seed-corn` SKU with isolation/cleanout gates |

## Complete end-to-end trace

- Catalog: JSON row in `src/farmbench/catalog/data/crops/` validated by `src/farmbench/catalog/schemas.ts#CROP_IDS` and loaded by `src/farmbench/catalog/crops.ts#loadCropCatalog`/`#findCropDefinition` (`:15-43,220-225`).
- Registration: `get_crop_guide`/`get_field_status` are single entries in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; crop work and sales register once via `src/farmbench/tools/registry.ts:49,135` and `exportToolSchemas` (`:802`). Provider-visible schema admits `crop_id`/`field_id`/order and lot args.
- Identity, GDD (1,250) and ceiling (195) are NOT inherited from corn; aliases are lookup-only.
- Observation: `get_crop_guide`/`get_field_status` from `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (`:884-928`, `:1528-1561`, `:1687-1707`) publish window, stage, stress, vernalization (winter wheat) and `harvestHorizon`/`requiresMultiYear` with enabling tool; `buildObservation` (`src/farmbench/engine/observe.ts`) carries alerts and opportunities.

## Findings at this stage

CE-04: the advertised '-8 day' maturity is a catalog GDD delta (1425→1250) and a -3 RM-day variety delta, not a maturityDays field.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

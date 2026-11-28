# Stage 1: Identity, catalog and discovery — soybean

**Stage verdict: Fully functional.** `soybean` is a distinct row with unique GDD/ceiling/price and a separate food-grade SKU.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Catalog row | `src/farmbench/catalog/data/crops/soybean.json:1-72 / schemas.ts#CROP_IDS:43` | source-verified | `Soybeans`, GDD 10/30/1200, 70 bu/ac, 1150¢, 140000 seeds/ac, 0.875 stand |
| Flags | `src/farmbench/catalog/data/crops/soybean.json:71-77` | source-verified | `pollination_dependent` (light), `storage_sensitive`, row/stubble |
| Specialty | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:638` | source-verified | food-grade/high-oleic programme resolves to an approved SKU with isolation/cleanout and price spread |

## Complete end-to-end trace

- Catalog: JSON row in `src/farmbench/catalog/data/crops/` validated by `src/farmbench/catalog/schemas.ts#CROP_IDS` and loaded by `src/farmbench/catalog/crops.ts#loadCropCatalog`/`#findCropDefinition` (`:15-43,220-225`).
- Registration: `get_crop_guide`/`get_field_status` are single entries in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; crop work and sales register once via `src/farmbench/tools/registry.ts:49,135` and `exportToolSchemas` (`:802`). Provider-visible schema admits `crop_id`/`field_id`/order and lot args.
- Observation: `get_crop_guide`/`get_field_status` from `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (`:884-928`, `:1528-1561`, `:1687-1707`) publish window, stage, stress, vernalization (winter wheat) and `harvestHorizon`/`requiresMultiYear` with enabling tool; `buildObservation` (`src/farmbench/engine/observe.ts`) carries alerts and opportunities.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

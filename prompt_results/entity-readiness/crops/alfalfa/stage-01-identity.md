# Stage 1 — Identity, catalog and discovery

Verdict: **fully functional**. Evidence: source-verified + committed-artifact.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | one catalog row `alfalfa`, one `CROP_IDS` entry, `get_crop_guide`/`get_field_status` registered once (phase `'*'`, observe domain). |
| Reachable | pass | `findCropDefinition` guarded by `isCatalogCropId`; catalog bundle loads every JSON crop; no hidden state needed to read guide/status. |
| Executed | pass | `loadCropCatalog`/`parseCropCatalog` validate at bundle load; guide/status handlers derive from resolved catalog crop. |
| Effective | pass | guide publishes gdd/basis/harvest months/price/windows; status publishes stand facts. |
| Observable | pass | `get_crop_guide`, `get_field_status`, `get_fields`, `get_inventory`. |
| Settled/durable | pass | catalog is immutable bundle; no money moves in discovery. |
| Repeatable | pass | catalog hash stable; no probe needed for static resolution. |

## Evidence matrix

| Claim | Source symbol / location | Class |
|---|---|---|
| ID `alfalfa`, name `Alfalfa (perennial forage)` | `src/farmbench/catalog/data/crops/alfalfa.json#id/#name` | committed-artifact |
| In `CROP_IDS` | `src/farmbench/catalog/schemas.ts:58` | source-verified |
| In `SPECIALTY_CROP_IDS` | `src/farmbench/catalog/crops.ts:219-229` | source-verified |
| `loadCropCatalog` / `findCropDefinition` resolve it | `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` (canonical-id guard first) | source-verified |
| GDD basis `per_cut`, 5/30 °C, 1,000 °C-days, no vernalization | `alfalfa.json#gdd`; `catalog/loader` `assertCanonicalGddUnits` | committed-artifact + source-verified |
| Harvest months [5,6,8,9] (four cuts) | `alfalfa.json#harvest.months` | committed-artifact |
| N credit and N reference both null | `alfalfa.json#nitrogen_credit_lb_ac / #nitrogen_reference_lb_ac` | committed-artifact |
| Final planting day 250 | `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS` line 969 → `FINAL_PLANTING_DAYS` line 982 | source-verified |
| 17.5 lb/ac seed, 0.5 stand, 25 L/ha FS25 rate | `alfalfa.json#planting`; `seed-populations.ts#SEED_COUNT_ROWS` (200,000 seeds/lb → 3.5 M planted, 1.75 M final band basis planted) | committed-artifact + source-verified |
| Hay moisture bands 20–30 / 14–16 / 15–18 / 22 | `src/farmbench/catalog/data/grain-handling.json` hay profile | committed-artifact |
| Specialty premium programme exists | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `premium_alfalfa` (800¢/t, delivery day 152) | source-verified |
| Guide exposes window, stages, gdd, months, price | `src/farmbench/tools/registry/observability.ts#getCropGuide` `catalogDetail` (1777-1820), `bulletin.stages` (1998-2006), `cropGuide` (1821-1840) | source-verified |
| Status exposes GDD/stage/standing facts | `observability.ts#getFieldStatus` (see stage 7) | source-verified |
| Provider schema & availability | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (844), `#TOOL_BY_NAME` (908, duplicates throw), `#providerVisibleTools` (968), `#exportToolSchemas` (1157), `#availableToolsForState` (1054) | source-verified |

## Complete trace

- **Exposed / schema**: `get_crop_guide` order 7.5 and `get_field_status` order
  1.5 are `observe` entries; provider schemas are closed per tool and
  alias-expanded for dispatch (`registry.ts#withRequiredArgs`,
  `#aliasExpandedSchema`). No placeholder/shadow registration.
- **Available**: both phase `'*'`, no domain prerequisite; `availableToolsForState`
  keeps them in every phase.
- **Handler → mutation**: read-only; `findCropDefinition(catalog, 'alfalfa')`
  plus `SPECIALTY_PROGRAMME_TERMS.filter(...)`. No state mutation.
- **Persistence/NAV**: none; the crop's reference price is later consumed by
  `crop-completion.ts#referencePriceCentsPerUnit` and harvest settlement.
- **Observation**: guide text includes `bud/bloom = flowering; dormancy =
  resting stand; canonical machine stage stays mature at a ready cut`.
- **Findings**: AF-26-08 (Low) — provisional provenance not badged on the GDD
  basis. Everything else passes.

# Stage 1 — Identity, catalog and discovery

**Verdict: fully functional.** Gates: Exposed ✓, Reachable ✓, Executed ✓,
Effective ✓, Observable/recoverable ✓, Settled/durable ✓, Repeatable/economical
✓ (technical support only). Evidence class: **source-verified**.

## Public tool / action and schema

- `get_crop_guide` (`src/farmbench/tools/registry/observability.ts#getCropGuide`,
  observe domain, phase `*`, order 7.5) and `get_field_status`
  (`src/farmbench/tools/registry/observability.ts#get_field_status`, phase `*`,
  order 1.5) are the discovery reads. Provider schemas are generated/closed;
  read tools keep only identity/filter/paging args
  (`tool-catalog.md#Provider schema surface`, `tool-domains.md#Schema fallbacks`).
- Registry assembly: `src/farmbench/tools/registry.ts#TOOL_REGISTRY` →
  `providerVisibleTools` / `exportToolSchemas`; duplicate names throw at load
  (`TOOL_BY_NAME`). `get_crop_guide`/`get_field_status` are `phase '*'`, so
  available in every phase; no domain prerequisite.

## Evidence matrix

| Claim | Symbol / file | Evidence class |
|---|---|---|
| Catalog ID `canola`, display name exact | `catalog/data/crops/canola.json#id/#name`; `catalog/schemas.ts#crops#CROP_IDS` (contains `canola`) | source-verified |
| Loader resolves it | `catalog/crops.ts#findCropDefinition` (canonical-id guard → catalog find); `catalog/loader.ts#loadCropCatalog`/`#buildCatalogBundle` cross-check canonical registry | source-verified |
| 5.5 lb/ac seed rate, among the smallest | `canola.json#planting.seed_rates[0]` = 5.5 lb/ac; `catalog/seed-populations.ts#seedPopulationForCrop` converts to 605,000 planted seeds/ac (5.5 × 110,000) | source-verified |
| 0.65 final stand | `canola.json#planting.typical_final_stand_fraction` = 0.65; `seed-populations.ts#seedPopulationForCrop` finalStand = 393,250/ac | source-verified |
| `pollination_dependent` + `fs25_boosted` + `storage_sensitive` | `canola.json#pollination_effect`, `#flags`; `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS` mirrors the flag; `engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY.fs25_boosted` = 0.5 | source-verified |
| GDD base 5 / upper 30 / 1,100; spring type | `canola.json#gdd` (base 5, upper 30, to_maturity 1100, `vernalization_included: false`); `crop-zones.ts#ZONE_GDD_BASE_C.canola` = 5, `#ZONE_GDD_TARGETS.canola` = 1100; `varieties.ts#varietiesForCrop` has spring canola rows (`canola-early-1000gdd`, `canola-full-1100gdd`) | source-verified |
| 60 bu/ac ceiling, 1,050¢/bu unique | `canola.json#yield_ceiling.quantity` = 60, `#base_price.amount_cents` = 1050 (unit `bu`); `engine/calibrated-finance.ts#canola` mirrors 1050/60 for insurance | source-verified |
| Specialty oil programme resolves | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` entry `programmeId:'canola_oil'`, `approvedSkuIds:['seed-canola']`, own documents/gates, `premiumCentsPerBu: 120` | source-verified |
| Hive-density decision discoverable | `observability.ts#getCropGuide` publishes `pollinationEffect`/sensitivity and an enabling hint to `manage_bees`/pollination contract; `get_field_status` publishes realised `pollinationFactor` and deficit (`observability.ts#get_field_status`) | source-verified |

## Complete trace

- **Registration/availability:** observe-domain entries in `observability.ts`;
  sorted into `TOOL_REGISTRY`; `availableToolsForState` keeps them in all
  phases; no livestock/domain gate hides them.
- **Handler → engine mutation:** both are read-only projections over catalog and
  `FarmState`; no mutation. `getCropGuide` derives stages from the catalog crop
  and publishes the canola `pod fill`→`grain_fill` alias map (one of four
  crops; `tool-domains.md#Crop guide aliases`).
- **Scheduler/Night:** none (reads).
- **Persisted state/invariants:** catalog bundle is immutable/validated
  (`catalog/loader.ts#buildCatalogBundle`, `#hashCatalogBundle`); seeding IDs
  unique (`tool-domains.md#Registry groups`, `tools.md#Tool registry`).
- **Observation/alert:** `get_field_status` surfaces stand window, forecast,
  stage; the guide marks the flowering forecast advisory, not a booking.
- **Ledger/NAV:** none for discovery.
- **Recovery:** unknown crop ids refused by the canonical-id guard; the guide
  returns no stages for a crop absent from the catalog.

## Finding

CN-01 (Low): canola's catalog provenance is uniformly `estimate`/`fs25_reference`
at `low` confidence and is not surfaced as an `evidenceStatus` on the guide.
See `findings-and-fixes.md`.

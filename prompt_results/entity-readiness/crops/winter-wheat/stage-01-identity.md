# Stage 1 — Identity, catalog and discovery (`winter_wheat`)

**Verdict: Fully functional** (Low finding WW-05). Evidence class: `source-verified`.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Catalog ID `winter_wheat`, display name `Winter wheat` | `catalog/data/crops/winter_wheat.json#id/#name` | source-verified |
| Loaded via `loadCropCatalog` and resolvable by `findCropDefinition` | `catalog/crops.ts#loadCropCatalog:19`, `#findCropDefinition:236` | source-verified |
| `CROP_IDS` includes `winter_wheat` (closed 17-id union) | `catalog/schemas.ts#CROP_IDS:44-48` | source-verified |
| 1.35M seeds/ac, 0.85 final stand | `winter_wheat.json#planting.seed_rates[0]` = 1,350,000 `seeds/ac`; `#typical_final_stand_fraction` = 0.85; `catalog/seed-populations.ts#seedPopulationForCrop:229-264` | source-verified |
| Flags `stubble_crop`, `storage_sensitive`, `straw_yielding` | `winter_wheat.json#flags:72`; `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:256-267`; `catalog/schemas.ts:279` | source-verified |
| GDD base 0 / upper 25 / 1,650, `vernalization_included: true` (only crop) | `winter_wheat.json#gdd:4-10`; all 17 crop JSONs checked — only `winter_wheat` is `true` | source-verified |
| 80 bu/ac ceiling unique to this value | `winter_wheat.json#yield_ceiling:59-62` | source-verified |
| `year_offset: 1` harvest discoverable (Jul 5–20 → absolute 551–566) | `winter_wheat.json#harvest.year_offset:57`; `catalog/crops.ts#cropCalendarWindow:275-287` | source-verified |
| Distinct sellable straw byproduct lot | `engine/crop-completion-harvest.ts:1629-1666` (`straw_yielding` → `strawLot` appended to inventory) | source-verified |
| `get_crop_guide` / `get_field_status` expose window, stages, forecast, horizon | `tools/registry/observability.ts#getCropGuide:1887-1948`, `#getFieldStatus:1036-1091` (both phase `*`, observe domain) | source-verified |
| 90 lb/ac N reference | `winter_wheat.json#nitrogen_reference_lb_ac:103` | source-verified |
| All magnitudes provisional / low confidence | `winter_wheat.json#provenance:73-102` → WW-05 (Low) | source-verified |

## Complete trace

- **Public tool / action + schema:** `get_crop_guide` (observability tool group, order 7.5, phase `*`, read-only — admits `cropId`; no `dry_run` per `lat.md/tool-domains.md#Dry run`); `get_field_status` (order 1.5, phase `*`, read-only, admits field id/detail).
- **Registration / availability:** `tools/registry/observability.ts#observabilityToolEntries`; assembled by `tools/registry.ts#TOOL_REGISTRY`, filtered by `#availableToolsForState` (phase `*` ⇒ always available), provider schema via `#exportToolSchemas`/`#fallbackInputSchema`.
- **Handler:** `#getCropGuide` builds `harvestHorizon = {runDays, yearOffset, requiresMultiYear, enablingTool: 'season --days 730'}` and a wheat-specific `wheatNote` (Feekes 10.5.1); `#getFieldStatus` computes `vernalizing`, `harvestWindow` from `cropCalendarWindow(..., year_offset)` and `requiresMultiYear`.
- **Engine mutation:** none — pure reads (catalog + state).
- **Scheduler / Night caller:** none needed for discovery.
- **Persisted state / invariants:** identity comes from the hashed catalog bundle (`catalog/loader.ts#loadCatalogBundle`, `#buildCatalogBundle` cross-reference validation, `#hashCatalogBundle`); `CROP_IDS` uniqueness enforced at catalog load.
- **Observation / alert:** `harvestHorizonNotice` (`HARVEST_OUTSIDE_HORIZON`, `requiredAbsoluteDay: 566`, enabling tool `season --days 730`) in field status; `vernalizationIncluded` and `yieldCeiling` in guide.
- **Ledger / NAV settlement:** none in this stage.
- **Exact source symbol summary:** `catalog/crops.ts#loadCropCatalog/#findCropDefinition/#cropCalendarWindow`; `catalog/schemas.ts#CROP_IDS`; `catalog/seed-populations.ts#seedPopulationForCrop`; `engine/varieties.ts#varietiesForCrop:190`; `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:667` (winter-wheat programmes discovered in guide at `observability.ts:1812`); `engine/markets.ts#marketCrop:770-774` maps `winter_wheat → wheat` for pricing.

## Findings

- **WW-05 (Low):** all winter-wheat magnitudes carry `estimate`/`low` provenance. Fix/disclosure in `findings-and-fixes.md`. No functional defect in discovery itself; `year_offset = 1` and `vernalization = TRUE` are both discoverable.
- `year_offset` discoverability is correct; the fact that the discovered window is outside the horizon is tracked as WW-01 (Critical), not as an identity defect.

## Resolved since prior audit

- Prior "vernalization flag not unique / not published" concern: resolved — only `winter_wheat.json` has `vernalization_included: true`, and both guide and field status publish it.

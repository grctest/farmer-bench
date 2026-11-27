# Stage 1 — Identity, catalog and discovery

`potato`/`Potatoes` resolves from the catalog with the published seed, windows and tuber profile; the specialty/contract memberships are live flags but there is no potato specialty programme and `get_crop_guide` is a generic bulletin.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `loadCropCatalog`/`findCropDefinition` resolve `potato`; `CROP_IDS` includes it | source-verified | PASS | `catalog/crops.ts#loadCropCatalog:10`, `#findCropDefinition:165`; `catalog/schemas.ts#CROP_IDS:43,55` |
| 2,200 lb/ac seed pieces + 3,733 pieces/ha, null final stand | source-verified + committed-artifact | PASS | `catalog/data/crops/potato.json:33-43`; `catalog/seed-populations.ts#seedPopulationForCrop:207-243`, `SEED_COUNT_ROWS:72` |
| GDD 7.2/29 °C, 1,350 °C-days, no vernalization; `final_planting_days=140` published | source-verified | PASS | `potato.json:4-10`; `engine/timing-curves.ts#FINAL_PLANTING_DAYS:744-753` (potato 140 at :729) |
| Tuber profile 75–80% water, 4–10 °C / 90–95% RH, 7–14 d holding, cure note | committed-artifact | PASS (data), PARTIAL (reader) | `catalog/data/grain-handling.json:270-289`; reader only informational at `storage.ts:1489-1491` |
| `root_crop`/`row_crop`/`pollination_dependent` (fs25_boosted) flags live | source-verified | PARTIAL | `potato.json:71-72`; `agronomy.ts#canonicalPollinationFactor` used at harvest `crop-completion.ts:1129-1137`; flags are catalog labels, not per-flag gates |
| `CONTRACT_GATED_CROPS` / `SPECIALTY_CROP_IDS` membership live | source-verified | PARTIAL | `catalog/crops.ts#SPECIALTY_CROP_IDS:153-162`; `timing-curves.ts#CONTRACT_GATED_CROPS:798-802`; consumed at `crop-completion.ts:953-955` via generic forward contract |
| `SPECIALTY_PROGRAMME_TERMS` has a potato entry | source-verified | FAIL | `specialty-contracts.ts:584-693` has only ip_corn/ip_soybean/malting_barley/high_oleic_soybean/ethanol_processor; `catalog/data/realism/specialty_contracts.json:1-17` is a stub |
| `get_crop_guide` / `get_field_status` expose potato window/stages/forecast | source-verified | PARTIAL | `observability.ts#getCropGuide:774-844` generic bulletin; `observability.ts#getFieldStatus:315-325` publishes blight/flowering/trafficability |

## Full trace

- **Public tool/action + exact schema.** `get_crop_guide` (`observe` domain, `*`, keys `crop`/`cropId`/`crop_id`); `get_field_status` (`observe`, `*`, `field_id`/`fieldId`). Catalog resolution is via `loadCropCatalog` → `findCropDefinition`, not a tool. Schemas come from `registry.ts#TOOL_REGISTRY:380` → `exportToolSchemas:586`; generated fallbacks are from `input-schema-fallbacks.ts`.
- **Registration/availability predicate.** Both read tools are provider-visible (`providerVisibleTools:520`) and phase-`*`; `availableToolsForState:498` applies no domain prerequisite. `TOOL_BY_NAME:432` asserts name uniqueness (no duplicate guide/status registration).
- **Handler.** `getCropGuide` returns `ZONE_GDD_TARGETS[crop]` (potato 1350 at `crop-zones.ts:126`) plus a generic stage/intercrop bulletin; `get_field_status` projects stand/soil/cropQuality fields including `blightPressure` and `predictedFloweringDay` (`observability.ts:285-325`).
- **Engine mutation.** None (read-only tools). Catalog identity is resolved from `catalog/data/crops/potato.json` bundled by `catalog/loader.ts#loadCatalogBundle`.
- **Scheduler/Night caller.** Not applicable to discovery; blight pressure is written nightly by `agronomy.ts:860-889`.
- **Persisted state + invariants.** `field.cropStand.cropId`, `field.cropQuality`, `fieldHistory[].cropId`; `assertStateInvariants` (`state/invariants.ts:89`) validates id collections and crop-stand quality ledger.
- **Observation/alert.** `buildObservation` (`observe.ts:1669`) carries field observations; `get_field_status` exposes the potato-specific reads. No alert advertises the absent specialty programme.
- **Ledger/NAV settlement.** None at discovery; catalog `base_price` 1,200¢/cwt (`potato.json:64-68`) is the price authority used at harvest (`crop-completion.ts:1182-1184`).
- **Exact source symbols.** `catalog/crops.ts#loadCropCatalog#findCropDefinition#SPECIALTY_CROP_IDS`, `catalog/schemas.ts#CROP_IDS`, `catalog/seed-populations.ts#seedPopulationForCrop`, `catalog/data/crops/potato.json`, `catalog/data/grain-handling.json`, `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `engine/timing-curves.ts#FINAL_PLANTING_DAYS#CONTRACT_GATED_CROPS`, `tools/registry/observability.ts#getCropGuide#getFieldStatus`, `tools/registry.ts#TOOL_REGISTRY#exportToolSchemas#providerVisibleTools#availableToolsForState`.
- **Evidence class.** Catalog values committed-artifact; wiring source-verified; runtime not re-probed.

## Gate notes

Exposed PASS (unique, `*`, provider-visible). Reachable PASS. Executed/Effective PASS for identity reads, PARTIAL for memberships (no potato programme). Observable PARTIAL (generic guide). Settled/durable n/a. Repeatable PASS. F-01 (High), F-05 (Medium).

## Stage verdict

**Partially functional.** The crop and its profile are discoverable, but the advertised specialty/contract identity has no potato-specific implementation and the guide does not publish potato-specific decisions.

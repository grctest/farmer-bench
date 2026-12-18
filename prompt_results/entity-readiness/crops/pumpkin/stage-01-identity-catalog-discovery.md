# Stage 1 — Identity, catalog and discovery

**Verdict: fully functional** (with Low finding PU-01). All claims source-verified
unless noted.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Catalog row `pumpkin` / "Pumpkins", GDD 10–32 °C, 1,100 °d, no vernalization | `src/farmbench/catalog/data/crops/pumpkin.json:2-10` | source-verified |
| Window May 10–Jun 10, optimum May 15–30, 1.5 lb/ac, 0.85 stand | `pumpkin.json:11-44` | source-verified |
| Harvest Oct 1–20, ceiling 25,000 lb/ac, base 4 ¢/lb, N ref 100 lb/ac | `pumpkin.json:45-68,103` | source-verified |
| Strongest pollination effect + `pollination_dependent` flag | `pumpkin.json:71-72`; `engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY.strong = 1` | source-verified |
| `loadCropCatalog` loads one file per crop, filename=id | `catalog/crops.ts#loadCropCatalog:19-47` | source-verified |
| `findCropDefinition` resolves a crop id | `catalog/crops.ts#findCropDefinition:236` | source-verified |
| `CROP_IDS` includes `pumpkin` | `catalog/schemas.ts#CROP_IDS:44-62` | source-verified |
| 1.5 lb/ac → seeds/ac band resolves | `catalog/seed-populations.ts#seedPopulationForCrop:229-264`, seed row `:80`, band `:143` | source-verified |
| Specialty/direct programme terms exist and are pumpkin-specific | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `fresh_pumpkin:888-912`; `catalog/data/markets/markets.json:64-99` (`direct_local`, `direct_csa`) | source-verified |
| Final planting day 160 published | `engine/timing-curves.ts#FINAL_PLANTING_DAYS`/`NON_RMA_FINAL_PLANTING_DAYS.pumpkin = 160:960-991` | source-verified |
| Produce holding profile (80–85% harvest water, 10–13 °C, 70–75% RH, 168–336 h, <10 °C injury note) | `catalog/data/grain-handling.json:248-267` | source-verified |
| Provenance estimate/low; guide has no confidence badge | `pumpkin.json:73-102`; `tools/registry/observability.ts#get_crop_guide:1674+` | source-verified (PU-01) |

## End-to-end trace

| Gate | Trace |
|---|---|
| **Exposed** | `get_crop_guide` (`tools/registry/observability.ts:1674`) and `get_field_status` (`:498`) are `observe`-domain entries in `observeToolEntries` (`tools/registry/observe.ts:312`), read-only, phase `'*'`, provider-visible via `TOOL_REGISTRY` (`tools/registry.ts:844`) and `exportToolSchemas` (`:1157`). Duplicate names are rejected at `:912`. `get_crop_guide` publishes pumpkin window, canonical stages and the `stageAliases` note (`:2026-2027`) plus `finalPlantingDay` (`:1715,1828`). `get_field_status` publishes the same final day and the catalog window. |
| **Reachable** | `availableToolsForState` (`registry.ts:1054-1088`) applies phase + `available(state)` + prerequisite gates; observe reads are phase `'*'` with no domain prerequisite, so a fresh pumpkin farm can call both. |
| **Executed** | Dispatcher `invokeToolCore` validates/normalizes args and calls the read handlers; `findCropDefinition(context.catalog.crops, id)` is the resolver (`observability.ts:1686,2250,2588`). |
| **Effective** | Crop identity drives GDD target (`gddForDay`, `createCropStand`), seed rate (`seedPopulationForCrop`), pollination sensitivity (`CROP_POLLINATION.pumpkin`), contract gating (`CONTRACT_GATED_CROPS`), specialty programme documents (`fresh_pumpkin`) and the produce handling profile; none falls through a grain-only default. |
| **Observable / recoverable** | Guide and field status carry enabling tools (`get_field_status`, `manage_bees`, `sign_forward_contract`) for the next step. An unknown crop id is rejected by `isCatalogCropId`/`findCropDefinition` (no silent default). |
| **Settled / durable** | Identity fields are stamped onto the persisted stand and lot (`cropId`, `varietyId`, `programmeId` in `crop-completion-harvest.ts:1507-1510`), so catalog truth is carried into settlement. |
| **Repeatable** | Catalog load is deterministic (files sorted, filename=id check); `CROP_IDS` membership is validated at catalog load (`catalog/loader.ts:499-514`). |

## Finding

- **PU-01 (Low)** — catalog provenance is estimate/low and is not surfaced in the
  guide. Fix: add `evidenceStatus`/`confidence` to the pumpkin `get_crop_guide`
  bulletin from `catalogCrop.provenance`. See `findings-and-fixes.md`.

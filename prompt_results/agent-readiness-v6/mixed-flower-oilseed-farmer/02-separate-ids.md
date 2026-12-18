# Stage 2 — Separate IDs

> **Audit config:** seed `1` (recorded, not executed); ruleset `realism_v1`; opening scenario `standard`; horizon 365 days / 1,460 ticks. Runtime **not re-probed**. Evidence: **source-verified** unless marked otherwise.

**Stage verdict: Fully functional.** Distinct crop ids, a disjoint `FL-` flower lot namespace, and a canonical quote-unit map are present. A generic `sunflower` id cannot stand in for a cut-flower enterprise. MX-04 and MX-05 are confirmed resolved and are not re-reported.

## Evidence matrix

| Claim | Evidence class | Source symbol / location | Result |
| --- | --- | --- | --- |
| Closed 17-id crop union includes both flower ids plus oilseed `sunflower` | source-verified | `catalog/schemas.ts:40-62` (`CROP_IDS`), `:69` (`FLOWER_CROP_IDS = ['cut_flowers','sunflower_flowers']`), `:83` (`CropIdSchema` derived from tuple) | Pass |
| `isFlowerCropId` rejects oilseed `sunflower` | source-verified | `engine/flower-contract.ts#isFlowerCropId:67-69`; `FLOWER_CROP_IDS` at `:8` | Pass |
| Flower identity sealed by contract (sale unit, yield unit, grades, stems, net weight) | source-verified | `engine/flower-contract.ts#FLOWER_SALE_UNIT:25` (`'bunch'`), `#FLOWER_YIELD_UNIT:26` (`'bunch/ac'`), `#FLOWER_GRADES:33`, `#FLOWER_STEMS_PER_BUNCH:46`, `#FLOWER_NET_WEIGHT_LB_PER_BUNCH:57`, `#FLOWER_HANDLING_CLASS:17` | Pass |
| Named flower variety rows exist and reach the agent | source-verified | `catalog/data/varieties/varieties.json` (rows 95-132); `engine/varieties.ts#rankVarietiesCanonical:279-327`; `tools/registry/observe.ts#get_variety_ranking:1632` | Pass (MX-04 resolved) |
| `varietiesForCrop`/`rankVarieties` engine-only arrays do **not** contain flower rows | source-verified | `engine/varieties.ts#varietiesForCrop:190-192`, `#rankVarieties:198-238`, `VARIETIES` array ends `:186` | Nuance only — the public paths use the canonical catalog-aware ranker; planting validates a named flower variety through `catalogVariety` at `registry-work-order-planting.ts:779-793` |
| Flower lots mint `FL-${order.id}`, disjoint from oilseed `L-` ids | source-verified | `engine/crop-completion.ts:1592`; oilseed lot id `harvestToInventory` (`engine/harvest.ts:808`) receives `L-<order.id>...` from `engine/crop-completion-harvest.ts` | Pass (MX-05 resolved) |
| Zoned flower cuts mint distinct `-cutN` lot ids with a `cutNumber` | source-verified | `engine/crop-zones.ts#harvestZone` (cut id construction), `engine/crop-zone-commit.ts` flower cut handling (`:708, 1034, 1132`) | Pass |
| Provenance: flower lots carry storage handling class + persisted quality snapshot | source-verified | `engine/flower-contract.ts#isFlowerLot:74-82`; `engine/crop-completion.ts:1594, 1602-1604`; `engine/flower-quality.ts#evaluateFlowerQuality:85-130` | Pass |
| Quote-unit separation: flower → `bunch`, oilseed sunflower → `lb` | source-verified | `engine/markets.ts#MARKET_PRICE_UNITS:307-311`, `#marketPriceUnit:320` | Pass |

## Complete trace

- **Public tool / action and schema.** `get_variety_ranking` (`tools/registry/observe.ts:1586`), `get_fields` / `get_field_status` (stage 1), `plant_field` (`tools/registry/field-work.ts:291`), `record_crop_plan` (`field-work.ts:1803`). Provider schemas for the reads keep `cropId`/`fieldId`; mutation schemas admit crop/variety through the described-word filter (`registry.ts#mutationToolArgKeys:392`).
- **Registration and availability predicate.** All entries are in `TOOL_REGISTRY` (`registry.ts:844`), filtered by `availableToolsForState:1054`. Crop identity gates are catalog-driven, not caller-driven; `CROP_IDS` is the closed union used by bundle assembly (`catalog/loader.ts#buildCatalogBundle`).
- **Handler.** `applyPlantCompletion` (`engine/crop-completion.ts`) creates stands with valuation terms; `flowerHarvestReady` (`flower-contract.ts:130`) gates cutting; `createFlowerCuttingState` (`:162`) validates the plan.
- **Engine mutation.** A flower stand carries `flowerCutting` state and a `bunch`-denominated yield; invariant `engine/state/invariants.ts:1141` asserts a flower stand has `flowerCutting !== undefined`. A lot carries `productId ∈ FLOWER_CROP_IDS`, `unit === 'bunch'`, `handlingClass === 'ornamental'` (`crop-completion.ts:1591-1612`).
- **Scheduler / Night caller.** `runScheduler` (`engine/scheduler/index.ts:655`) binds plant/harvest work orders; `applyCropWorkOrderCompletion` (`crop-completion.ts:1738`) settles stands. Flower cut labour is posted through `engine/labor.ts#postFlowerCutLabour` (per cut-labour key). Night flower quality decay uses `engine/flower-quality.ts#advanceFlowerQuality`.
- **Persisted state and invariants.** `FlowerCuttingState` (`flower-contract.ts:150`) on stands/zones; `assertHistoryAndGradedLots` (`engine/state/invariants-extra.ts:2318`), `assertStateInvariants` (`engine/state/invariants.ts:127`), ledger once-keys for cut labour.
- **Observation / alert.** `get_field_status` exposes stand stage, cut count, `floweringHotDays` (`observability.ts:712`); `domainObservationAlerts` (`observe-alerts.ts:3003`) surfaces flower expiry/settlement notices keyed by lot id (`engine/flower-enterprise.ts#advanceFlowerEnterpriseNight`).
- **Ledger / NAV settlement.** Lot value posted to `inventory`; flower stands valued by `engine/crop-valuation.ts#growingCropValueCents` (remaining-cut multiplier) into `growingCrops`. No separate flower NAV bucket (see MX-07, stage 7).
- **Exact source symbols.** `catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS`; `engine/flower-contract.ts` (whole module); `engine/varieties.ts#varietiesForCrop`, `#rankVarietiesCanonical`; `engine/crop-completion.ts` (`FL-` mint at `:1592`); `engine/markets.ts#MARKET_PRICE_UNITS`.
- **Evidence class.** **source-verified** throughout; flower enterprise contract prose is **committed-artifact** (`lat.md/flowers.md`).

## Guard checks

- **Exposed:** one registry entry per discovery/planting tool; catalog ids are a closed union; no shadow registration.
- **Reachable:** no hidden state required to name `cut_flowers`, `sunflower_flowers`, or `sunflower`; catalog hash binds ids (`catalog/loader.ts#hashCatalogBundle`).
- **Executed:** stand and lot creation are live completion paths with invariant coverage.
- **Effective:** a flower crop cannot be addressed as oilseed `sunflower` at the catalog or contract layer; a `bunch` lot cannot inherit the `lb` quote (`marketPriceForLot` fails closed to 0 on unit mismatch, `engine/markets.ts:656-662`).
- **Observable:** both ids and units are published through reads.
- **Settled/durable:** id namespaces and units survive tick/year rollover (`engine/crop-zones.ts#assertFlowerCutRolloverReplay`, per `lat.md/crops.md`).
- **Repeatable:** cut-cycle ids are minted per cut/year and deduped.

No findings filed against this stage (MX-04 and MX-05 are resolved).

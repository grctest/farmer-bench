# Stage 1 — Identity, catalog and discovery (`corn_early`)

**Stage verdict:** Partially functional (technical support). Identity/GDD/ceiling are distinct and robust; the variety SKU and its 55% disease trait are dead for this crop. Economic result: not verifiable (source-only).

## Evidence matrix

| Material claim | Evidence class | Source symbol / file:line | Result |
|---|---|---|---|
| Catalog loads `corn_early` by filename↔id agreement; duplicate ids and invalid windows rejected | source-verified | `catalog/crops.ts#loadCropCatalog:10`, `#parseCropCatalog:87`, `:94-120` | Pass |
| `CROP_IDS` includes `corn_early` as a closed union member | source-verified | `catalog/schemas.ts#CROP_IDS:43-59` | Pass |
| `findCropDefinition` resolves by exact id (no collapse to `corn`) | source-verified | `catalog/crops.ts#findCropDefinition:165-170` | Pass |
| Distinct display name, GDD 10/30/1250, no vernalization, ceiling 195 bu/ac, N ref 150, 33,500 seeds/ac, 0.955 stand, 53 L/ha, 460¢/bu | committed-artifact | `catalog/data/crops/corn_early.json:2-10,33-43,59-68,103` | Pass (data) |
| `seedPopulationForCrop` returns 33,500 planted seeds/ac and 31,992.5 final stand, accepted | source-verified | `catalog/seed-populations.ts#seedPopulationForCrop:207-243`, band `:115-119` | Pass |
| `SEED_BUSHEL_CROP.corn_early = 'corn'`, used only for bu/ac seed-rate bridging | source-verified | `catalog/seed-populations.ts:82-91`, `#seedRateSeedsPerAcre:186-199` | Pass (correct alias site) |
| `corn_early` is not in `SPECIALTY_CROP_IDS` | source-verified | `catalog/crops.ts:153-162` | Pass (grain rules) |
| `waterStressCropIdFor(corn_early) = corn`, `CROP_STRESS_WEIGHTS.corn_early` distinct key | source-verified | `engine/yield.ts:202-221`, `engine/phenology.ts:466-493` | Pass |
| Catalog `corn_early_95rm` exists with −8/96%/55%/−4% but `crop_id:'corn'` | committed-artifact | `catalog/data/varieties/varieties.json:5-13` | Defect source |
| `varietiesForCrop('corn_early')` empty; catalog lookup by `crop_id='corn_early'` empty | source-verified | `engine/varieties.ts#VARIETIES:29-102`, `catalog/varieties.ts#varietiesForCropFromCatalog:41-46` | Fail (CE-05) |
| `resolveVarietyTraits` requires exact crop_id match → disease/drought/cold traits dead | source-verified | `engine/crop-completion.ts#resolveVarietyTraits:259-296`, caller `:515` | Fail (CE-01) |
| `ip_corn` approves only `seed-corn`; `corn_early` planting consumes `seed-corn_early*` | source-verified | `engine/specialty-contracts.ts:584-609`, `tools/registry-work-order-planting.ts:226-241`, `:752-764` | Fail (CE-02) |
| Specialty spread alias live at sale via `marketCrop` | source-verified | `engine/markets.ts#marketCrop:523-526`; sale tools `markets-tool-sell-spot.ts:141`, `logistics.ts:993`, `markets-specialty.ts:1022` | Pass |

## Full trace

**Public tool / action + exact schema.** `get_crop_guide` (domain `observe`, action `get_crop_guide`, phase `*`, read-only) takes `crop`/`cropId`/`crop_id` (defaults `corn`) via generated closed fallback schema (`tools/registry/observability.ts:774-879`; `tools/registry.ts#fallbackInputSchema:234`). `get_field_status` (domain `observe`, phase `*`, paginated with `field_ids`/`fieldId` and `include_zones`, limit ≤ 25) publishes crop id/stage at `observability.ts:250-362`. `plant_field` requires argument alternatives `[field_id|fieldId]`, `[crop|cropId|crop_id]`, `[seed_units|seedUnits]` (`tools/registry.ts#REQUIRED_TOOL_ARGS:262-266`) plus optional `variety`/`varietyId`/`variety_id`, `seedLotId`, `machine_id`, `operator`, `trafficOverride` (`registry-work-order-planting.ts:500-511, 656-667, 1466-1483`).

**Registration / availability predicate.** All are registered once in `TOOL_REGISTRY` (`tools/registry.ts:380-429`); uniqueness asserted (`:431-441`); `providerVisibleTools` hides placeholders (`:520-522`); `exportToolSchemas` publishes closed schemas (`:586-639`); `availableToolsForState` filters by phase/domain/predicate/prerequisite (`:498-517`). No phase lock or opening-state predicate hides `corn_early` tools; no duplicate registration was found.

**Handler.** `getCropGuide.invoke` returns the crop echo, `ZONE_GDD_TARGETS[crop]` (1250 for `corn_early`, `engine/crop-zones.ts:116`) and a stages bulletin (`observability.ts:783-878`). `getFieldStatus.invoke` maps fields to soil/stand rows (`:191-362`). `createPlantingWorkOrder` resolves crop via catalog and variety via engine/catalog id (`registry-work-order-planting.ts:500-531`).

**Engine mutation.** None for the read tools. `plant_field` creates a `plant_crop` work order with `cropId: crop.id`, `seedUnits`, `populationFactor`, `varietyEffect`, and binds/queues resources (`registry-work-order-planting.ts:887-912, 1023-1061`). Seed inventory is consumed for catalog runs (`:1046-1058`).

**Scheduler / Night caller.** Work order activated via `activateOperationWorkOrder` or queued via `bindRunnableCropWorkOrder` (`registry-work-orders.ts:1453-1533`); `runScheduler` (`engine/scheduler/index.ts:369`) advances and calls `applyCropWorkOrderCompletion` (`:1674`).

**Persisted state + invariants.** Catalog id is validated against `CROP_IDS` and filenames at load (`catalog/crops.ts:25-35, 94-99`). Stand stores `cropId`, `gddTarget`, `baseTempC/upperTempC`, `sensitivities` (`engine/phenology.ts:56-118`). `assertStateInvariants` (`engine/state/invariants.ts:89`) checks crop-stand quality-ledger and sensitivities-sum-to-one for all stands including `corn_early`.

**Observation / alert.** `get_field_status` shows `crop: {id, stage}`, predicted flowering, soil and stress readouts; `get_crop_guide` shows stages/GDD but not the planting window (CE-07) and no `corn_early` variety SKU (CE-05). `UNKNOWN_VARIETY` returns an "available" list that omits `corn_early_95rm` (`registry-work-order-planting.ts:516-530`).

**Ledger / NAV settlement.** Identity itself posts nothing. The −4% seed premium is charged at `order_input` when `variety:'corn_early_95rm'` is requested (`tools/registry/inputs.ts:119-138` with the alias exception at `:94-97`) and at planting via `varietySeedCostCentsPerAcre` (`registry-work-order-planting.ts:674-686`). The 96% yield and 1150 GDD target post into the lot at harvest (`crop-completion.ts:596, 644`); the 55% disease trait does not (CE-01).

**Exact source symbols.** `catalog/crops.ts#loadCropCatalog:10`, `#findCropDefinition:165`; `catalog/schemas.ts#CROP_IDS:43`; `catalog/seed-populations.ts#seedPopulationForCrop:207`, `SEED_BUSHEL_CROP:82`; `engine/varieties.ts#VARIETIES:29`, `#varietiesForCrop:100`; `catalog/varieties.ts#varietiesForCropFromCatalog:41`; `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:584`, `#isApprovedSeedSku:503`; `engine/crop-completion.ts#resolveVarietyTraits:259`; `engine/markets.ts#marketCrop:523`.

**Gate assessment.** Exposed: Pass (one registration, correct observe/field_work phases, exported schema). Reachable: Pass. Executed: Pass. Effective: Partial (CE-01, CE-02). Observable/recoverable: Partial (CE-05). Settled/durable: Pass for identity; partial for traits. Repeatable/economical: not probed.

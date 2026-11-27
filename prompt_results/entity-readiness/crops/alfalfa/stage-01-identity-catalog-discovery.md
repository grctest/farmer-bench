# Stage 1 — Identity, catalog and discovery

**Gate result:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective (partial) · Observable ✗ · Settled ✓ · Repeatable ✓ → **Partially functional**.

## Persona

Seed `1`, `standard` ruleset, default `createRun` opening, 365-day/4-phase horizon. Runtime **not re-probed**; all claims below are **source-verified** against current `src/`, with **committed-artifact** design intent from `lat.md/crops.md` and `lat.md/tool-catalog.md`.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Catalog `id=alfalfa`, `name=Alfalfa (perennial forage)`, GDD 5/30 °C, 1000, `basis=per_cut`, vernalization false | `src/farmbench/catalog/data/crops/alfalfa.json:1-10` | source-verified | Exposed |
| Planting Aug 10–Sep 10, no optimum, 17.5 lb/ac, 0.5 stand fraction, 25 L/ha | ` alfalfa.json:11-35` | source-verified | Exposed |
| Harvest months `[5,6,8,9]` (four cuts); yield ceiling 6 t/ac; `nitrogen_credit_lb_ac=null`, `nitrogen_reference_lb_ac=null` | `alfalfa.json:36-44,84` | source-verified | Exposed |
| Base price 20,000¢/t spot reference; hay handling profile 20–30% field / 14–16% ideal / 15–18% safe / 22% severe | `alfalfa.json:45-49`; `catalog/data/grain-handling.json:203-224` | source-verified | Exposed |
| Loader matches filename→id, rejects duplicate ids, validates temperature bounds and date windows | `catalog/crops.ts#loadCropCatalog:10`, `parseCropCatalog:87`, `validateDateWindow:126` | source-verified | Executed |
| `CROP_IDS` includes `alfalfa`; `CropIdSchema` union admits it; catalog requires exactly 15 crops | `catalog/schemas.ts#CROP_IDS:43-59`, `CropCatalogSchema:245` | source-verified | Exposed |
| `findCropDefinition` resolves by id; `SPECIALTY_CROP_IDS` contains `alfalfa`; `isSpecialtyCrop` live | `catalog/crops.ts#findCropDefinition:165`, `#SPECIALTY_CROP_IDS:153`, `#isSpecialtyCrop:173` | source-verified | Reachable |
| 17.5 lb/ac × 200,000 seeds/lb = 3.5M planted, 0.5 final stand = 1.75M; band 1.5–6M → accepted (lowest published final-stand fraction) | `catalog/seed-populations.ts#SEED_COUNT_ROWS:62`, `#SEED_POPULATION_BANDS:99`, `seedPopulationForCrop:207` | source-verified (source-derived arithmetic) | Effective |
| Ambiguous °F GDD keys rejected; no ±32 conversion path in catalog | `catalog/crops.ts#assertCanonicalGddUnits:54` | source-verified | Effective |
| `get_crop_guide` is registered once in `observe` domain, phase `*`, provider-visible | `tools/registry/observability.ts#getCropGuide:774-881`; `tools/registry.ts#TOOL_REGISTRY:380`, `#providerVisibleTools:520` | source-verified | Exposed |
| **Guide does not publish** alfalfa window, basis, cuts, seed rate, final day 250 or null N fields; emits generic grain stages; `PERENNIAL_PROFILES` excludes alfalfa so the perennial/no-monetization branch is absent | `observability.ts#getCropGuide:787-832`; `engine/perennial-blocks.ts#PERENNIAL_PROFILES:26`, `#isPerennialCropId:159` | source-verified | **Observable ✗** (ALF-07) |
| `get_field_status` registered, phase `*`, paginated, returns stand `id`/`stage`, soil, water, moisture preview | `observability.ts#getFieldStatus:182`; `engine/observe-views.ts#projectFieldBlocks:1272` | source-verified | Observable (partial) |

## Full trace

- **Public tool/action + schema.** `get_crop_guide` (`action: get_crop_guide`, domain `observe`, phase `*`, generated closed fallback schema; `crop`/`cropId`/`crop_id` aliases read at `observability.ts:785`). `get_field_status` (`action: get_field_status`, `field_ids[]`, `cursor`, `limit ≤25`, `include_zones`; `observability.ts:182-222`).
- **Registration/availability predicate.** `TOOL_REGISTRY` (`tools/registry.ts:380`) de-duplicates by name at `TOOL_BY_NAME:432-441`; `providerVisibleTools:520` hides only `placeholder===true`; `availableToolsForState:498` filters by phase, `available`, `prerequisite`, and the livestock-only set (neither alfalfa tool is in it). `exportToolSchemas:586` projects all provider-visible tools.
- **Handler.** `getCropGuide.invoke` (`observability.ts:783`) reads `ZONE_GDD_TARGETS[crop]` (`engine/crop-zones.ts#ZONE_GDD_TARGETS:114`, alfalfa 1000 at `crop-zones.ts:128`) and a hard-coded generic `bulletin.stages` array; `getFieldStatus.invoke` (`observability.ts:191`) delegates to `projectFieldBlocks`.
- **Engine mutation.** None — both are read-only.
- **Scheduler/Night caller.** Not applicable; discovery is synchronous.
- **Persisted state and invariants.** Reads `FarmState.fields`, `state.fields[].zones`, `field.cropStand`; `runTick` re-checks `assertStateInvariants(current)` each tick (`engine/tick.ts#runTick:102-104`).
- **Observation/alert.** `FieldObservation.crop.{id,stage}` (`observe-views.ts:1286-1293`); enabling tools come from `observe-alerts.ts#noticeEnablingTool`. No alfalfa-specific deadline or guide link is emitted.
- **Ledger/NAV settlement.** None at this stage; no cash or NAV effect.
- **Source symbols.** `catalog/data/crops/alfalfa.json`; `catalog/crops.ts#loadCropCatalog:10`, `#findCropDefinition:165`, `#SPECIALTY_CROP_IDS:153`, `#assertCanonicalGddUnits:54`; `catalog/schemas.ts#CROP_IDS:43`; `catalog/seed-populations.ts#seedPopulationForCrop:207`; `tools/registry/observability.ts#getCropGuide:774`, `#getFieldStatus:182`; `tools/registry.ts#TOOL_REGISTRY:380`, `#exportToolSchemas:586`; `engine/perennial-blocks.ts#PERENNIAL_PROFILES:26`.

## Defects

ALF-07 (Medium): the guide is live but advertises generic grain mechanics; an alfalfa-only agent cannot learn the Aug 10–Sep 10 window, `per_cut` basis, four cuts, 17.5 lb/ac, day-250 deadline or null N fields through the public observation surface.

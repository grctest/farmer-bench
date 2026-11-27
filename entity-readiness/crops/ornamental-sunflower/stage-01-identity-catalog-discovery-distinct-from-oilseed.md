# Stage 1 — Identity, catalog and discovery, distinct from oilseed `sunflower`

**Gate result:** Exposed ✗ · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled n/a · Repeatable ✗ → **Not functional** (SF-01, SF-09, SF-13).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. Runtime **not re-probed**; claims are **source-verified (S)** against current `src/` with **committed-artifact (CA)** design intent from `lat.md/catalog.md`, `lat.md/catalog-domains.md`, `lat.md/plan-prompts.md`.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `CROP_IDS` contains `sunflower` but no `sunflower_flowers` | `catalog/schemas.ts#CROP_IDS:43-59` (line 50), `CropIdSchema:70` | source-verified | Exposed ✗ |
| Oilseed row is "Sunflowers", season GDD 1200, 2,200 lb/ac, 25¢/lb, `pollination_dependent`+`storage_sensitive` | `catalog/data/crops/sunflower.json` | source-verified | Exposed ✓ (oilseed only) |
| Loader globs `data/crops/*.json` with filename=id validation | `catalog/crops.ts#loadCropCatalog:11-39`, `#parseCropCatalog:88-127` | source-verified | Executed ✗ (flower) |
| `findCropDefinition` can only resolve the oilseed row | `catalog/crops.ts#findCropDefinition:169-174` | source-verified | Effective ✗ |
| `marketCrop` already aliases `corn_early→corn` and `winter_wheat→wheat`; no flower alias today | `engine/markets.ts#marketCrop:535-539` | source-verified | Effective (guard absent, SF-09) |
| Canonical GDD is Celsius; ambiguous °F keys rejected | `catalog/crops.ts#assertCanonicalGddUnits:55-85` | source-verified | Effective ✓ (generic) |
| `get_crop_guide` resolves catalog crop; unknown id → empty window/stages | `observability.ts#getCropGuide:1438-1447,1450-1457,1525-1527` | source-verified | Observable ✗ |
| Varieties/populations resolve by crop id; ornamental rows absent | `engine/varieties.ts#varietiesForCrop:189`; `catalog/seed-populations.ts:84,163-167` | source-verified | Effective ✗ |
| Design docs contain no flower/stem/florist text | `lat.md/plan-prompts.md:9,55`; grep of `lat.md/*.md`, `README.md`, `CHANGELOG.md` | committed-artifact | CA (SF-13) |

## Full trace

- **Public tool / action + schema.** `get_crop_guide` (`observe`, `*`, crop aliases at `observability.ts:1449`), `get_field_status` (`:399`). Dispatcher path: `runner/dispatcher.ts#invokeTool:832`, `#invokeToolCore:915`, `runner/tool-validation.ts:39`, `tools/registry-types.ts:325`, `tools/input-schema-fallbacks.ts:881`.
- **Registration / availability predicate.** `tools/registry.ts#TOOL_REGISTRY:578`, `#TOOL_BY_NAME:635`, `#providerVisibleTools:736`, `#availableToolsForState:714`. Both tools are reachable, but a `sunflower_flowers` argument has no catalog row.
- **Handler.** `getCropGuide.invoke` (`:1447-1547`) resolves `findCropDefinition`, projects `window`/`stages`/`advisoryEconomics`; absent row → null/empty. `getFieldStatus.invoke` → `observe-views.ts#projectFieldBlocks:1589`.
- **Engine mutation.** None. Identity resolution is pure; no flower state exists.
- **Scheduler / Night caller.** None at discovery; downstream plant/harvest orders reject the id.
- **Persisted state and invariants.** `field.cropStand.cropId` is the identity key; `state/invariants.ts#assertStateInvariants:102` validates ids. No flower stand can be created.
- **Observation / alert.** No flower bulletin, no bloom/pollination readout, no enabling tool.
- **Ledger / NAV settlement.** None at this stage.
- **Exact symbols.** `catalog/schemas.ts:43,70`; `catalog/crops.ts:11,55,88,169`; `catalog/data/crops/sunflower.json`; `engine/markets.ts:535`; `observability.ts:399,1438`; `registry.ts:578,635,714,736`.

## Defects

SF-01 (Critical): no distinct identity. SF-09 (High): no explicit guard against an oilseed alias. SF-13 (Low, CA): docs omit the entity.

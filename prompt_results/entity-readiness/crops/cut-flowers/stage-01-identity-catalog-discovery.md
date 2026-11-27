# Stage 1 — Identity, catalog and discovery

**Gate result:** Exposed ✗ · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled n/a · Repeatable ✗ → **Not functional** (CF-01, CF-07, CF-12).

## Persona

Seed `1`, `standard` ruleset, default `createRun` opening, 365-day horizon. Runtime **not re-probed**; all claims are **source-verified (S)** against current `src/`, with **committed-artifact (CA)** intent from `lat.md/crops.md` and `lat.md/plan-prompts.md`.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `CROP_IDS` has 15 ids, no `cut_flowers`; `CropIdSchema` is a union of those literals | `src/farmbench/catalog/schemas.ts#CROP_IDS:43-59`, `CropIdSchema:70` | source-verified | Exposed ✗ |
| `loadCropCatalog` globs `data/crops/*.json`, enforces filename=id, then validates | `catalog/crops.ts#loadCropCatalog:11-39`, `#parseCropCatalog:88-127` | source-verified | Executed ✗ |
| Crops directory holds 15 JSON files; no `cut_flowers.json` | `catalog/data/crops/` (directory read) | source-verified | Exposed ✗ |
| `findCropDefinition` resolves by id; no row to resolve | `catalog/crops.ts#findCropDefinition:169-174` | source-verified | Effective ✗ |
| Canonical GDD keys force Celsius `base_c`/`upper_c`/`to_maturity_c_days`; ambiguous °F keys rejected | `catalog/crops.ts#assertCanonicalGddUnits:55-85` | source-verified | Effective (generic only) |
| `per_cut` basis is a `CropDefinition.gdd.basis` value but has no flower row | `catalog/schemas.ts` crop GDD schema; `crop-completion.ts:980` | source-verified | Effective ✗ |
| `get_crop_guide` is registered once in `observe`, phase `*`, provider-visible | `tools/registry/observability.ts#getCropGuide:1438-1447`; `tools/registry.ts#TOOL_REGISTRY:578` | source-verified | Exposed ✓ (tool), ✗ (entity) |
| Guide returns `window:null`, `stages:[]`, `advisoryEconomics:null` when the crop row is absent | `observability.ts#getCropGuide:1450-1457,1525-1527,1544-1547` | source-verified | Observable ✗ (CF-07) |
| `get_field_status` publishes stand id/stage but no flower identity | `observability.ts#getFieldStatus:399`; `engine/observe-views.ts#projectFieldBlocks:1589` | source-verified | Observable ✗ |
| Varieties and seed populations resolve by crop id; no flower entries | `engine/varieties.ts#varietiesForCrop:189`; `catalog/seed-populations.ts#seedPopulationForCrop:214` | source-verified | Effective ✗ |
| Current design docs contain zero flower/bunch/florist references | `lat.md/plan-prompts.md:9,55`; full-text grep of `lat.md/*.md`, `README.md`, `CHANGELOG.md` | committed-artifact | CA (CF-12) |

## Full trace

- **Public tool / action + schema.** `get_crop_guide` (`action:'get_crop_guide'`, domain `observe`, phase `*`, crop aliases `crop|cropId|crop_id` read at `observability.ts:1449`) and `get_field_status` (`action:'get_field_status'`, paginated fields, `observability.ts:399`). Dispatcher/validation path: `runner/dispatcher.ts#invokeTool:832`, `#invokeToolCore:915`, `runner/tool-validation.ts#validateToolArgs:39`, `tools/registry-types.ts#normalizeToolArgKeys:325`, `tools/input-schema-fallbacks.ts#fallbackArgKeysFor:881`.
- **Registration / availability predicate.** `TOOL_REGISTRY:578` de-duplicates by name at `TOOL_BY_NAME:635`; `providerVisibleTools:736` hides only `placeholder===true`; `availableToolsForState:714-733` filters by phase, `available`, `prerequisite` and the livestock-only set. Both tools are `phase:'*'`, so they are reachable, but a flower crop argument resolves to no catalog row.
- **Handler.** `getCropGuide.invoke` (`observability.ts:1447-1547`) looks up `findCropDefinition(context.catalog.crops, crop)` (`:1450-1453`), builds `window` from the catalog (`:1455-1484`), `stages` from `STAGE_GDD_FRACTIONS` (`:1525-1537`) and `advisoryEconomics` from `cropEconomicIndicators` (`:1508-1524`). With no row, all three are null/empty.
- **Engine mutation.** None — read-only. Catalog identity is pure; no flower id enters state.
- **Scheduler / Night caller.** None. Identity is consumed later by planting/harvest work orders that a flower crop cannot create (CF-02).
- **Persisted state and invariants.** `field.cropStand.cropId` is the persisted identity key; `assertStateInvariants` (`engine/state/invariants.ts:102`) validates stand ids at commit boundaries. No flower stand can be created because `CropIdSchema` rejects the id.
- **Observation / alert.** `get_crop_guide` returns an empty bulletin for a flower crop; `buildObservation` (`engine/observe.ts:2280`) emits no flower opportunity.
- **Ledger / NAV settlement.** None at this stage; downstream settlement requires a catalog id and price that do not exist.
- **Exact symbols.** `catalog/schemas.ts:43,70`; `catalog/crops.ts:11,55,88,169`; `catalog/data/crops/` (15 files); `catalog/seed-populations.ts:214`; `engine/varieties.ts:189`; `tools/registry/observability.ts:399,1438`; `tools/registry.ts:578,635,714,736,802`.

## Defects

CF-01 (Critical): the entity has no catalog identity. CF-07 (High): discovery returns an empty bulletin. CF-12 (Low, CA): design docs do not describe the entity.

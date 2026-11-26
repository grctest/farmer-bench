# Stage 1 — Identity, catalog and discovery

**Verdict: Partially functional.** The catalog identity, seed rate, GDD basis, `vernalization = TRUE` flag, `year_offset = 1` harvest and quality flags are all present in the shipped catalog and loaders. The `year_offset` value has no live consumer outside catalog validation, and no public tool publishes the cross-year harvest or the vernalization flag to the agent.

Persona/frame: seed `ww-audit-2026`, `standard` ruleset, horizon 730 days (default 365 flagged separately), runtime not re-probed. All claims below are `source-verified` against current `src/` unless labelled `committed-artifact`.

## Evidence matrix

| Claim | Evidence (file:symbol) | Class | Gate | Result |
|---|---|---|---|---|
| ID `winter_wheat`, display name "Winter wheat" | `src/farmbench/catalog/data/crops/winter_wheat.json:2-3` | source-verified | Exposed | pass |
| `loadCropCatalog` loads one JSON per crop, filename must match ID | `src/farmbench/catalog/crops.ts#loadCropCatalog:10-38` | source-verified | Reachable | pass |
| `findCropDefinition` resolves by ID | `src/farmbench/catalog/crops.ts#findCropDefinition:165-170` | source-verified | Reachable | pass |
| `CROP_IDS` includes `winter_wheat` | `src/farmbench/catalog/schemas.ts#CROP_IDS:43-59` (entry at :47) | source-verified | Exposed | pass |
| 1.35M seeds/ac planted, 0.85 final stand | `winter_wheat.json:33-39`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop:207-243` | source-verified | Effective | pass |
| Population guide exposes planted/final/accepted | `src/farmbench/tools/registry/w3-read-tools.ts#seedPopulationGuideTool:307-350` | source-verified | Observable | pass |
| GDD base 0 / upper 25 / 1650, `vernalization_included: true` | `winter_wheat.json:4-10`; schema `schemas.ts:156-165` | source-verified | Exposed | pass |
| Only crop with `vernalization_included` true | every other `catalog/data/crops/*.json` lacks the flag; `src/farmbench/engine/agronomy.ts#quarterlyCropGdd:558-578` uses it as the discriminator | source-verified | Effective | pass |
| 80 bu/ac ceiling unique to this crop | `winter_wheat.json:59-62`; catalog comparison across `data/crops/` | source-verified | Exposed | pass |
| Flags `stubble_crop`, `storage_sensitive`, `straw_yielding` | `winter_wheat.json:72`; `schemas.ts#flags:217-227` | source-verified | Exposed | pass |
| `year_offset = 1` harvest Jul 5–20 is valid and discoverable in the catalog | `winter_wheat.json:45-58`; `crops.ts#validateDateWindow:126-150`; schema `schemas.ts#HarvestWindowSchema:118-149` | source-verified | Exposed | pass (catalog only) |
| `year_offset` has no live scheduler/harvest consumer | only `crops.ts:118,130,136,180-188` reference it; zero engine/tool callers of `crop.harvest.window` | source-verified | Executed | **fail** (WW-01) |
| Straw byproduct flag produces a distinct sellable lot | `straw_yielding` appears only in `schemas.ts:224` and the JSON; `bale_straw` is a separate work order (`crop-operations.ts:1278-1310`) | source-verified | Executed | **fail** (WW-05) |
| `get_crop_guide` exposes wheat window/stages/forecast | `observability.ts#getCropGuide:777-879` returns a generic bulletin + `ZONE_GDD_TARGETS` only | source-verified | Observable | **fail** (WW-10) |
| `get_field_status` exposes the crop window | `observability.ts#getFieldStatus:182-375` has crop id/stage only | source-verified | Observable | **fail** (WW-10) |

## Full trace

**Public tool/action + exact schema.** `get_field_status` (`domain: 'observe'`, `action: 'get_field_status'`, `phase: '*'`) accepts `field_ids`/`fieldIds`/`fieldId`, `cursor`, `limit`, `include_zones`; required keys are absent from `REQUIRED_TOOL_ARGS`. `get_crop_guide` (`domain: 'observe'`, `action: 'get_crop_guide'`, `phase: '*'`) accepts `crop`/`cropId`/`crop_id`. `get_seed_population_guide` accepts `cropId`/`crop`/`crop_id` and is `readOnly: true`. `get_variety_ranking` (`observe.ts:1292`) is the only other crop-identity reader. **No tool accepts `year_offset`, `harvest_window`, or `vernalization`.** (source-verified)

**Registration/availability predicate.** All three are single entries in `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY:380-429`), uniqueness asserted at `:432-441`; `providerVisibleTools():520-521` filters only `placeholder === true`, and none of these are placeholders. `availableToolsForState():498-504` applies `tool.available` and phase gating; `phase: '*'` keeps them open every phase. (source-verified)

**Handler.** `getFieldStatus.invoke` at `observability.ts:191-374`; `getCropGuide.invoke` at `:783-879`; `seedPopulationGuideTool.invoke` at `w3-read-tools.ts:317-349`. `getCropGuide` discards `context` (`void context` at `:786`), so it cannot read the catalog bundle that would disclose the window. (source-verified)

**Engine mutation.** None — these are read-only tools. Catalog construction mutates nothing at runtime; `loadCropCatalog` validates but does not persist. (source-verified)

**Scheduler/Night caller.** Not applicable to discovery. The catalog is built into `createRun` context and read by planting/harvest handlers later. (source-verified)

**Persisted state + invariants.** Catalog data is hashed by `hashCatalogBundle` (`committed-artifact`: `lat.md/catalog.md:9-11`). `CropCatalogSchema` pins 15 crops (`schemas.ts:245-251`); `parseCropCatalog` rejects duplicate IDs and impossible windows (`crops.ts:87-123`). No state seam is written at discovery time. (source-verified + committed-artifact)

**Observation/alert.** `get_field_status` publishes `crop: { id, stage }` and `gddAccrued` (`observability.ts:311-314`); `get_seed_population_guide` publishes `plantedSeedsPerAcre`, `finalStandSeedsPerAcre`, band and acceptance (`w3-read-tools.ts:334-344`). No observation publishes `year_offset`, the Jul 5–20 next-year harvest window, or `vernalizationIncluded`. (source-verified)

**Ledger/NAV settlement.** No settlement at discovery. `growingCropValueCents` (`src/farmbench/engine/crop-valuation.ts#growingCropValueCents`) uses the stand's valuation populated at planting, not the catalog record read here. (source-verified)

**Exact source symbols.** `catalog/crops.ts#loadCropCatalog:10`, `#findCropDefinition:165`, `#validateDateWindow:126`, `#cropCalendarWindow:178`; `catalog/schemas.ts#CROP_IDS:43`, `#CropDefinitionSchema:152`, `#HarvestWindowSchema:118`; `catalog/seed-populations.ts#seedPopulationForCrop:207`, `#assertSeedPopulations:246`; `engine/agronomy.ts#quarterlyCropGdd:542`; `tools/registry/observability.ts#getFieldStatus:182`, `#getCropGuide:777`; `tools/registry/w3-read-tools.ts#seedPopulationGuideTool:307`. (source-verified)

**Findings touching this stage.** WW-01 (Critical), WW-05 (High), WW-10 (Low), WW-11 (Low), WW-12 (Low). See `findings-and-fixes.md`.

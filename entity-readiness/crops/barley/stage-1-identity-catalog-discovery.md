# Stage 1 — Identity, catalog and discovery

**Verdict: Partially functional.** `barley` is resolvable, seeded at 90 lb/ac with a 0.85 stand fraction, and `malting` programme terms resolve; the three catalog flags and the `fs25_reference` seed rate are stored but never read as barley branches (B-06), and `get_crop_guide` is a generic bulletin (B-12). No runtime probe.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Catalog ID/name | `src/farmbench/catalog/data/crops/barley.json:2-3` (`barley`, "Barley (spring type)") | source-verified | Exposed/Effective |
| Loader validates ID | `loadCropCatalog` `src/farmbench/catalog/crops.ts:10-38`; `findCropDefinition` `:165-170` | source-verified | Executed |
| CROP_IDS membership | `src/farmbench/catalog/schemas.ts:54`; `SPECIALTY_CROP_IDS` `crops.ts:161` | source-verified | Exposed |
| GDD 4/28 °C, 1100, no vernalization | `barley.json:4-10`; canonical units guard `catalog/crops.ts:54-84` | source-verified | Effective |
| Window Mar 20–Apr 25 / optimum Mar 25–Apr 10 | `barley.json:11-31`; validated `crops.ts:105-120` | source-verified | Effective |
| Harvest Jul 5–Aug 10, 95 bu/ac, 450¢ feed | `barley.json:45-68` | source-verified | Effective |
| 90 lb/ac and 0.85 stand | `barley.json:33-39`; `seedPopulationForCrop` `catalog/seed-populations.ts:207-243`; 13,600 seeds/lb `:63` | source-verified | Executed/Effective |
| fs25 265 L/ha provenance-only | `barley.json:40-43,86-89`; not read by `seedRateSeedsPerAcre` (`seed-populations.ts:186-199`) | source-verified | Effective (B-06) |
| Grain profile 16–20 / 12.5–13 / 12–13 / 48 lb / 15% | `catalog/data/grain-handling.json` barley profile | source-verified | Effective |
| Flags stubble/storage/straw | `barley.json:72`; schema `schemas.ts:217-227`; no engine reader (`grep`) | source-verified | Effective (B-06) |
| Malting programme +150¢/bu | `engine/specialty-contracts.ts:635-657,709-719` | source-verified | Effective |
| `get_crop_guide` / `get_field_status` expose it | `tools/registry/observability.ts:777-879` (generic), `:182-376` (field) | source-verified | Exposed (B-12) |

## Full trace

- **Public tool/action + exact schema.** `get_crop_guide` (`domain: observe`, `action: get_crop_guide`, `phase: '*'`, `inputSchema` accepts `crop|cropId|crop_id`; `src/farmbench/tools/registry/observability.ts:777-783`); `get_field_status` (`:182-190`, accepts `field_ids[]`, `cursor`, `limit`, `include_zones`); `get_specialty_terms` (`tools/registry/markets-specialty.ts:716`). No hand-written closed schema excludes a correct barley call; generated fallback schemas admit the id aliases via `normalizeToolArgKeys` (`tools/registry-types.ts:206-320`).
- **Registration/availability predicate.** Single registration each, no `placeholder: true`; `TOOL_REGISTRY` uniqueness assertion `tools/registry.ts:432-441`; `providerVisibleTools()` `:520-522` (placeholders excluded); `exportToolSchemas()` `:586-644`; `availableToolsForState()` `:498-517` applies phase + `available`/`prerequisite` — none of these three tools has a barley-excluding predicate, both are `phase: '*'`.
- **Handler.** `get_crop_guide.invoke` (`observability.ts:783-878`) returns a static bulletin plus `ZONE_GDD_TARGETS[crop]`; `get_field_status.invoke` (`:191-374`) maps fields; `get_specialty_terms.invoke` (`markets-specialty.ts:716+`) returns `specialtyProgrammeTerms(programmeId)`.
- **Engine mutation.** None — all three are read-only. Catalog resolution is via `findCropDefinition`/`loadCropCatalog` (`catalog/crops.ts`), and `assertSeedPopulations` uses `seedPopulationForCrop`.
- **Scheduler/Night caller.** Not applicable to discovery; catalog bundle is loaded at run creation (`engine/facade.ts:289`, `catalog/loader.ts:194`) and passed into harvest settlement as `grainHandling` (`crop-completion.ts:1402,1494`).
- **Persisted state + invariants.** Catalog IDs are validated by `CropCatalogSchema` (`maxItems: 15`, `minItems: 15`, `schemas.ts:245-251`); duplicate IDs rejected (`crops.ts:94-99`); no mutable farm state; `assertNoCatalogReferences` (`engine/state/catalog-reference.ts`) protects committed state.
- **Observation/alert.** `get_field_status` publishes soil texture/pH/N/P/K, trafficability, compaction, stone load, predicted flowering/harvest moisture (`:250-357`); `get_crop_guide` gives generic stages and thresholds (`:824-876`). Neither publishes the FS25 provenance nor barley-specific window (B-06/B-12).
- **Ledger/NAV settlement.** None at discovery. Seed population sanity affects later establishment but posts no cash here.
- **Exact source symbols.** `catalog/crops.ts#loadCropCatalog:10`, `#findCropDefinition:165`; `catalog/schemas.ts#CROP_IDS:43`, `#CropDefinitionSchema:152`; `catalog/seed-populations.ts#seedPopulationForCrop:207`; `catalog/data/crops/barley.json:1-104`; `catalog/data/grain-handling.json` barley row; `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:584`; `tools/registry/observability.ts#getFieldStatus:182`, `#getCropGuide:777`.
- **Evidence class.** `source-verified` throughout. `historical`: a prior audit recorded no caller for `maltingBarleyQuality`; current source disproves it (`crop-completion.ts:981`). `runtime-probed`: none.

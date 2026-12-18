# Stage 1 — Identity, catalog and discovery

Result: **fully functional** (all gates pass). Evidence class: `source-verified`
(current source read); catalog values are `committed-artifact`.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `barley` appears once in `CROP_IDS`; `get_crop_guide` (order 7.5) and `get_field_status` (1.5) are phase `'*'` reads in the `observe` domain. |
| Reachable | pass | Catalog loaded at run construction; no enterprise/domain prerequisite for a read; opening fields can plant a catalog crop. |
| Executed | pass | Handler reads resolve through `findCropDefinition` / `context.catalog.crops`; no caller can name a custom crop id. |
| Effective | pass | The same catalog object feeds population, phenology, quality, storage and settlement. |
| Observable | pass | Guide publishes window, GDD, stage names, seed rates and final-stand fraction; field status publishes stand, stage, flowering day and projected protein. |
| Settled / durable | pass | Identity fields are persisted on the lot (`programmeId`, `varietyId`, `grade`) and survive ticks. |
| Repeatable | pass | Re-reading the guide is idempotent; a second season reloads the same catalog row. |

## Complete trace

| Layer | Exact source symbol / artifact | Behavior | Evidence |
|---|---|---|---|
| Catalog row | `src/farmbench/catalog/data/crops/barley.json` | `id: barley`, `name: Barley (spring type)`, 90 lb/ac `seed_rates`, `typical_final_stand_fraction: 0.85`, `fs25_reference_seed_rate` 265 L/ha, flags `stubble_crop`/`storage_sensitive`/`straw_yielding`. | committed-artifact |
| Schema | `src/farmbench/catalog/schemas.ts#...` (CROP_IDS includes `'barley'` at line 55); crop schema literal `stubble_crop`/`straw_yielding` (lines 276/279) | `barley` is an accepted crop id and its flags are schema-valid. | source-verified |
| Loader | `src/farmbench/catalog/crops.ts#findCropDefinition` (line 236), `#isStorageSensitiveCrop` (270); `catalog/loaders.ts#loadCropCatalog` | Loads and validates `barley.json`; no duplicate id. | source-verified |
| Population | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` (229), `#SEED_COUNT_ROWS` barley 13,600 seeds/lb (70), `#SEED_POPULATION_BANDS.barley` 0.7–2.0M planted (111) | 90 lb/ac × 13,600 = 1.224M planted; final stand = 1.0404M; accepted. The 265 L/ha fs25 value is **not** in `seed_rates` and never enters population. | source-verified |
| Test weight | `src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS.barley = 48` (35) | Bushel conversions use 48 lb/bu. | source-verified |
| Grain profile | `src/farmbench/catalog/data/grain-handling.json` barley profile | 16–20% harvest moisture, 12.5–13% ideal, 12–13% safe, 15% severe gate, 48 lb/bu, documented 43 °C drying ceiling. | committed-artifact |
| Malting programme | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` entry `malting_barley` (720–743), 150¢/bu premium, required docs incl. `malting_spec` | Resolves through the same constant used by grading and observation. | source-verified |
| Tool registration | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` — `get_field_status` (1.5), `get_crop_guide` (7.5); spread of `#w3ReadToolEntries` | One entry each, phase `'*'`, read-only. | source-verified |
| Observation | `observability.ts` catalogDetail (1777–1809) publishes `seedRates`, `typicalFinalStandFraction`, `fs25ReferenceSeedRate`, `gdd`, `yieldCeiling`, `nitrogenReferenceLbAc`, `flags`; field status (740–764) publishes `projectedGrainProteinPct` for barley. | Agent sees the canonical population and the malting protein projection. | source-verified |
| fs25 provenance | `registry-work-order-planting.ts:1764–1772` `seedRateAdvisory` with `advisoryOnly: true` and note "never charged from this rate"; `observability.ts:1787–1790` `fs25ReferenceNote: 'provenance-only FS25 rate; not used for planted population'` | **Resolved:** the unusual fs25 source cannot silently override canonical population. | source-verified |
| Mulch / straw flags | `timing-curves.ts#MULCH_BONUS_CROPS` includes `barley` (1143); `crop-completion.ts:999` `MULCH_BONUS_CROPS.has(crop.id)`; `crop-completion-harvest.ts:1619–1629` stubble residue + `straw_yielding` recovery | Flags are live branches, not catalog strings. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| `barley` resolvable via `loadCropCatalog`/`findCropDefinition` | `catalog/crops.ts#findCropDefinition`, `schemas.ts#CROP_IDS` | source-verified | pass |
| 90 lb/ac loads despite `fs25_reference` provenance | `barley.json`, `seed-populations.ts#seedPopulationForCrop`; fs25 path is advisory-only in both tool call sites | source-verified | pass |
| `malting` resolves to live terms | `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | source-verified | pass |
| Grain profile 16–20 / 12.5–13 / 12–13 / 48 lb / ~15% gate | `grain-handling.json` | committed-artifact | pass; 43 °C ceiling is dead (BAR-H2, stage 11) |
| Stubble, storage and straw flags live | `crop-completion.ts`, `crop-completion-harvest.ts`, `drying.ts` via `isStorageSensitiveCrop` | source-verified | pass |

## Findings

None at this stage. Prior BA-01 (fs25 provenance overriding population) is
**resolved since the prior audit** — see `findings-and-fixes.md`.

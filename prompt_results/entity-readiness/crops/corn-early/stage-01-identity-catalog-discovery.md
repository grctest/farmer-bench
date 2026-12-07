# Stage 01 - Identity, catalog and discovery

**Stage question:** Is `corn_early` a distinct catalog entity ("Corn (early hybrid)") with its own seed SKU, GDD, yield ceiling and windows, and do the deliberate `corn` aliases apply only where agronomically correct?

**Evidence base:** source-only. No runtime probe was authorised; nothing in this document is a runtime claim. Ruleset/horizon for any future probe: `realism_v1`, 365 days, fixed seed recorded by the probe operator.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | PASS | source-verified | `corn_early` is in `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-61`), its own JSON file loads through `loadCropCatalog`, and it is a distinct tool-facing crop id. |
| Reachable | PASS | source-verified | `findCropDefinition` is a plain id lookup (`src/farmbench/catalog/crops.ts:231-236`); no gate excludes `corn_early` from planting or sale discovery. |
| Executed | PASS (catalog) / PARTIAL (programme discovery) | source-verified | Variety selection and trait resolution run for `corn_early`; `get_crop_guide` does not surface the `ip_corn` programme for it. |
| Effective | PARTIAL | source-verified | GDD 1,250, harvest window Sep 5-Oct 15 and ceiling 195 are its own; the -8-day/96%/55%/-4% SKU resolves to 92 RM days and a 1,150 GDD target from the 1,250 base. |
| Observable & recoverable | PARTIAL | source-verified | `get_crop_guide` exposes window/stages/varieties but omits the inherited corn handling profile and `ip_corn`; `get_field_status` exposes stand and frost-escape data. |
| Settled & durable | PASS | source-verified | The harvested lot carries `productId: corn_early`, planted `varietyId` and optional `programmeId` (`src/farmbench/engine/harvest.ts:81-95`, `:940-964`). |
| Repeatable & economical | NOT PROBED | - | No fixed-seed cycle was run. |

## Evidence matrix

| Claim | Evidence (file:line / symbol) | Class | Verdict |
|---|---|---|---|
| Catalog id is `corn_early`, display name "Corn (early hybrid)" | `src/farmbench/catalog/data/crops/corn_early.json:2-3` | source-verified | confirmed |
| GDD base 10, upper 30, 1,250 C-days, no vernalization | `catalog/data/crops/corn_early.json:5-9` | source-verified | confirmed |
| Planting Apr 10-May 25, optimum Apr 15-May 5 | `catalog/data/crops/corn_early.json:13-29` | source-verified | confirmed |
| Seed rate 33,500 seeds/ac, final stand fraction 0.955 | `catalog/data/crops/corn_early.json:35-39`; `src/farmbench/catalog/seed-populations.ts:229-265` | source-verified | confirmed |
| Harvest Sep 5-Oct 15, year offset 0 | `catalog/data/crops/corn_early.json:48-56` | source-verified | confirmed |
| Yield ceiling 195 bu/ac; spot 460c/bu; N reference 150 lb/ac | `catalog/data/crops/corn_early.json:59-67`, `:103` | source-verified | confirmed |
| `CROP_IDS` contains `corn_early` | `src/farmbench/catalog/schemas.ts:43-61` | source-verified | confirmed |
| `loadCropCatalog` loads one file per crop and enforces filename = id | `src/farmbench/catalog/crops.ts:18-46` | source-verified | confirmed |
| `seedPopulationForCrop` returns 33,500 planted and 31,992.5 final stand | `src/farmbench/catalog/seed-populations.ts:229-265` (33,500 x 0.955) | source-verified (arithmetic) | confirmed |
| `SEED_BUSHEL_CROP.corn_early = 'corn'` | `src/farmbench/catalog/seed-populations.ts:89-98` | source-verified | confirmed; only used for bu/ac rates |
| `corn_early_95rm` engine SKU: 92 RM days, 1,150 GDD, yield 0.96, disease 0.55, seed 9,408c/ac | `src/farmbench/engine/varieties.ts:43-52` | source-verified | confirmed |
| Catalog SKU: `crop_id: corn`, maturity offset -8, yield 96, disease 55, seed premium -4 | `src/farmbench/catalog/data/varieties/varieties.json:5-14` | source-verified | confirmed |
| Catalog discovery keeps the SKU under `corn_early` only | `src/farmbench/catalog/varieties.ts:40-52` | source-verified | confirmed |
| -8 days resolves as 92 RM days and 1,250 x 0.92 = 1,150 GDD | `catalog/varieties.ts:172-185`; `tools/registry-work-order-planting.ts:733-740`; `engine/crop-completion.ts:1109-1112` | source-verified (arithmetic) | confirmed; the two authorities agree |
| Trait resolution prefers the catalog row for disease/yield, engine rows for cold/drought | `src/farmbench/engine/crop-completion.ts:415-456` | source-verified | confirmed |
| `waterStressCropIdFor` maps `corn_early` to the corn Ky group | `src/farmbench/engine/yield.ts:222-246` | source-verified | confirmed (stage 04) |
| Stress weights duplicate corn's six weights | `src/farmbench/engine/phenology.ts:792-814` (corn_early at :796) | source-verified | confirmed |
| Specialty band spread duplicates corn's 0.12/0.08 | `src/farmbench/engine/crop-quality.ts:1791-1808` (corn_early at :1803) | source-verified | confirmed |
| Grain handling resolves `corn_early -> corn` in drying | `src/farmbench/engine/drying.ts:102-110` | source-verified | confirmed (stage 11) |
| `ip_corn` terms: approved SKU `seed-corn`, +50c/bu, 2% off-type | `src/farmbench/engine/specialty-contracts.ts:684-709` | source-verified | confirmed |
| `seed-corn_early` normalises to `seed-corn` for the SKU gate | `src/farmbench/engine/specialty-contracts.ts:596-613` | source-verified | confirmed |
| A `corn_early` variety is blocked on `ip_corn` unless the off-type sample is in tolerance | `src/farmbench/engine/specialty-contracts.ts:1200-1227` | source-verified | confirmed |
| `get_crop_guide` returns window, stages, final planting day, varieties | `src/farmbench/tools/registry/observability.ts:1633-1882` | source-verified | confirmed |
| `get_crop_guide` handling-profile lookup does **not** alias `corn_early -> corn` | `src/farmbench/tools/registry/observability.ts:1730-1735` | source-verified | gap (F-05) |
| `get_crop_guide` programme filter `programmeId.includes(cropId)` omits `ip_corn` for `corn_early` | `src/farmbench/tools/registry/observability.ts:1771-1777` | source-verified | gap (F-05) |
| `get_field_status` is phase `*` and publishes stand, harvest window, frost escape | `src/farmbench/tools/registry/observability.ts:460-466`, `:1005-1054`, `:851-868` | source-verified | confirmed |

## End-to-end trace

1. **Public tool.** `get_crop_guide` (`observe` domain, order 7.5, phase `*`) and `get_field_status` (order 1.5, phase `*`) are registered in `src/farmbench/tools/registry/observability.ts` and assembled by `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:586`). `plant_field` and `harvest_field` are registered by `fieldWorkToolEntries` (`src/farmbench/tools/registry/field-work.ts:269-347`, `:625-677`).
2. **Schema / registration / availability.** Both reads are provider-visible through `providerVisibleTools`/`exportToolSchemas` (`src/farmbench/tools/registry.ts:778-780`, `:844-869`) and available in every phase through `toolsForPhase`/`availableToolsForState` (`:730`, `:747-771`). `plant_field` is phase `*`; its generated schema is the fallback inventory plus zone scope (`field-work.ts:280-284`).
3. **Handler.** `get_crop_guide` resolves the catalog row with `findCropDefinition` (`observability.ts:1642-1645`); `get_field_status` reads fields and catalog rows (`observability.ts:498-1167`).
4. **Engine mutation.** Identity is not mutated here. The catalog is immutable data loaded by `loadCropCatalog` (`catalog/crops.ts:18-46`). Variety traits are consumed at planting through `resolveVarietyTraits` (`crop-completion.ts:845`, `:415-456`) and at planning through `varietiesForCrop` (`tools/registry-work-order-planting.ts:693-741`).
5. **Scheduler / Night.** No Night pass is needed for identity. The planted variety is stamped on the harvest lot from the latest completed plant order (`crop-completion-harvest.ts:1293-1305`).
6. **Observation.** `get_crop_guide` publishes the catalog window, stages, final planting day, base price, flags and engine varieties; `get_field_status` publishes crop id, stage, variety id, harvest window run days and yield ceiling.
7. **Ledger / NAV.** No direct ledger entry; variety seed cost reaches the seed expense (stage 10).
8. **Invariants.** `assertStateInvariants` validates crop-stand and inventory structures, not catalog identity; the catalog is validated once by `parseCropCatalog` (`catalog/crops.ts:95-143`).

## Source-verified specifics

- `corn_early` is a first-class catalog file, not a label on `corn`. Its GDD (1,250), harvest window (Sep 5-Oct 15), ceiling (195) and N reference (150) differ from `corn` (1,425; Sep 20-Nov 10; 220; 148), while its seed rate (33,500 seeds/ac), final-stand fraction (0.955), base price (460c) and flags match.
- The prompt's "-8-day/96%/55%/-4%" traits are real: the catalog SKU carries `maturity_offset_days: -8`, `yield_potential_pct: 96`, `disease_resistance_pct: 55`, `seed_cost_premium_pct: -4`. The engine SKU agrees on 92 RM days (`100 - 8`), 1,150 GDD (`1,250 x 0.92`), 0.96 yield, 0.55 disease and 9,408c seed cost (`9,800 x 0.96`).
- Aliases that are agronomically correct: Ky group, stress weights, specialty band, grain handling, bushel weight, market crop. Aliases that erase identity: none found for GDD, window or ceiling.
- The `ip_corn` gate is intentionally conservative for the hybrid: the SKU alias passes, but a `corn_early` variety is blocked unless a filed off-type sample is inside 2%.

## Gaps

- **Discovery gap (F-05).** `get_crop_guide` cannot resolve `corn_early`'s inherited corn handling profile and does not list `ip_corn`; the seed-SKU alias exists in settlement but is invisible in the guide.
- The catalog `corn_early_95rm` row declares `crop_id: corn` and relies on the `startsWith('corn_early_')` shim for discovery. That is deliberate and tested by construction, but it means a future catalog row without the prefix would silently disappear from `corn_early`'s variety list.

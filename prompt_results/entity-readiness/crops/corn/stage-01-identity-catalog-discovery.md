# Stage 1 - Identity, catalog and discovery

## Stage question

Is `corn` a first-class catalog entity - ID `corn`, display name "Corn (field)" - and are the early hybrid, the seed varieties and the `ip_corn` programme distinct resolvable choices rather than aliases that collapse into one?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | One `plant_field`/`harvest_field`/`sell_spot`/`get_crop_guide`/`get_field_status` registration each; no duplicate tool names in `src/farmbench/tools`. |
| Reachable | Pass | source-verified | `CROP_IDS` includes `corn` and `corn_early`; the opening fleet has a planter, combine and corn header; `plant_field` is phase `*` and has no domain prerequisite. |
| Executed | Pass | source-verified | `get_crop_guide` resolves `findCropDefinition` and publishes windows, stages, varieties and specialty programmes; `plant_field` routes to `createPlantingWorkOrder`. |
| Effective | Pass | source-verified | `corn.json` is the single catalog row; `corn_early` resolves to its own GDD (1,250 vs 1,425), ceiling (195 vs 220) and window; the `ip_corn` programme has its own SKU/isolation/cleanout/tolerance gates. |
| Observable & recoverable | Pass | source-verified | Unknown crop IDs return `unknownId` with a reason in `get_crop_guide`; `UNKNOWN_VARIETY` returns the available list. |
| Settled & durable | N/A | - | Read/discovery stage; no settlement. |
| Repeatable & economical | Pass (technical) | source-verified | Catalog load is validated on every run (`parseCropCatalog` rejects duplicate IDs and invalid windows). Economics not assessed here. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Catalog row: id `corn`, name `Corn (field)`, GDD 10/30 C, 1,425 C-days, no vernalization | `src/farmbench/catalog/data/crops/corn.json:2-9` | committed-artifact | Confirmed |
| Planting window Apr 15 - Jun 5, optimum Apr 25 - May 20, 33,500 seeds/ac, final stand 0.955 | `src/farmbench/catalog/data/crops/corn.json:11-39` | committed-artifact | Confirmed |
| Harvest window Sep 20 - Nov 10, `year_offset: 0` | `src/farmbench/catalog/data/crops/corn.json:45-57` | committed-artifact | Confirmed |
| Yield ceiling 220 bu/ac, spot reference 460 c/bu, N reference 148 lb/ac | `src/farmbench/catalog/data/crops/corn.json:59-72,103` | committed-artifact | Confirmed |
| `CROP_IDS` includes `corn`, `corn_early` | `src/farmbench/catalog/schemas.ts:43-46` | source-verified | Confirmed |
| Catalog loader reads one JSON per crop and validates filename-to-ID agreement | `src/farmbench/catalog/crops.ts:18-45` (`loadCropCatalog`) | source-verified | Confirmed |
| Lookup by ID | `src/farmbench/catalog/crops.ts:231` (`findCropDefinition`) | source-verified | Confirmed |
| Early hybrid is a separate catalog entry | `src/farmbench/catalog/data/crops/corn_early.json:2` (id), `:7` (1,250 C-days), `:59` (ceiling) | committed-artifact | Confirmed |
| Seed product SKUs are `seed-corn` and `seed-corn_early` | `src/farmbench/catalog/data/products/seed.json:6,22` | committed-artifact | Confirmed (prompt calls `corn_early_95rm` a "SKU"; it is a variety id) |
| Engine variety registry: `corn-95rm`, `corn_early_95rm` (cropId `corn_early`), `corn-105rm`, `corn-115rm` | `src/farmbench/engine/varieties.ts:30-70`, `varietiesForCrop` at `:190` | source-verified | Exists; divergence below |
| Catalog variety registry: `corn_early_95rm` and `corn_full_110rm` both with `crop_id: corn` | `src/farmbench/catalog/data/varieties/varieties.json:5-19` | committed-artifact | Diverges from engine ownership of `corn_early_95rm` |
| `plant_field` accepts engine or catalog varieties | `src/farmbench/tools/registry-work-order-planting.ts:694-740` | source-verified | Confirmed |
| `get_crop_guide` publishes only engine varieties | `src/farmbench/tools/registry/observability.ts:1767-1770` | source-verified | Gap: catalog-only varieties hidden |
| `ip_corn` programme terms: approved SKU `seed-corn`, 50 c/bu premium, isolation/cleanout/off-type documents | `src/farmbench/engine/specialty-contracts.ts:683-720` (`SPECIALTY_PROGRAMME_TERMS`) | source-verified | Confirmed |
| `SEED_BUSHEL_CROP.corn_early = 'corn'` | `src/farmbench/catalog/seed-populations.ts:89-99` | source-verified | Confirmed |
| `waterStressCropIdFor` aliases both corn ids to the `corn` Ky group | `src/farmbench/engine/yield.ts:222-246` | source-verified | Confirmed (agronomically correct: same Ky table) |
| `get_field_status` exposes stand, stage, predicted flowering, water/N stress | `src/farmbench/tools/registry/observability.ts:460-465`, `:600-720` | source-verified | Confirmed |
| Exactly one registration per tool name | `name: '...'` sweep over `src/farmbench/tools/**/*.ts` | source-verified | No duplicates |

## Full trace (discovery path)

- Public tool: `get_crop_guide` (`src/farmbench/tools/registry/observability.ts:1633`), `get_field_status` (`:460`).
- Schema/registration/availability: both are `observe`-domain read tools with phase `*`; `TOOL_REGISTRY` is built at `src/farmbench/tools/registry.ts:586`; schemas are exported by `exportToolSchemas` (`registry.ts:844`); state/phase filtering by `availableToolsForState` (`registry.ts:747`). No `prerequisite` domain applies, so a corn-less farm can still read the guide.
- Handler: guide handler `observability.ts:1639-1990` resolves `crop` (default `corn`) through `findCropDefinition`, builds `window`, `windowRunDays`, stage GDD targets from `STAGE_GDD_FRACTIONS`, variety list, specialty programme rows and handling profile.
- Engine mutation: none (read-only).
- Scheduler/Night: none.
- Observation: the guide itself; `get_field_status` publishes per-field stand data including `predictedFloweringDay`, `floweringProjection` (advisory), `waterStressKyStage`, replant fields.
- Ledger/NAV: none.
- Invariants: catalog validation at load (`parseCropCatalog`, `src/farmbench/catalog/crops.ts:92-160`) rejects duplicate IDs, bad windows and seed populations outside their band.

## Source-verified specifics

- `corn` GDD is Celsius-based (`base_c: 10`, `upper_c: 30`); `gddForDay` (`src/farmbench/engine/phenology.ts:439-462`) consumes Celsius directly and the catalog loader rejects ambiguous Fahrenheit-labelled GDD keys (`assertCanonicalGddUnits`, `src/farmbench/catalog/crops.ts:56-89`). Fahrenheit degree-days are converted by the shared scale factor in `src/farmbench/core/units.ts:168-181`, never by a 32-degree offset.
- `corn_early` is not an alias: own catalog file, own GDD, own ceiling, own calibrated planting window (`CALIBRATED_PLANTING_WINDOWS.corn_early`, `src/farmbench/engine/timing-curves.ts:351-360`).
- `waterStressCropIdFor` maps `corn_early` to `corn` for Ky only; that is one shared stress table, not an identity collapse (the stand keeps `cropId: corn_early`).

## Gaps

- **CR-F02 (Medium)**: two variety authorities. `corn_early_95rm` is owned by `corn_early` in the engine (`varieties.ts:43-44`) and by `corn` in the catalog (`varieties.json:5-7`); `corn_full_110rm` is catalog-only; `get_crop_guide` omits catalog-only varieties even though `plant_field` accepts them, and the planting seedbed cold-tolerance read (`registry-work-order-planting.ts:1798-1802`) consults only the engine list.
- **CR-F03 note (Low)**: the prompt's "`corn_early_95rm` SKU" is a variety id; the purchasable seed SKUs are `seed-corn`/`seed-corn_early`.
- All catalog magnitudes for corn (yield, calendar, economics, N) are `confidence: low` in `corn.json:73-102`; treat them as provisional (CR-08 caveat carried from the prompt).

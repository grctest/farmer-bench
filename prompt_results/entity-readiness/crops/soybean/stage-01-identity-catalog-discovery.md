# Stage 01 - Identity, catalog and discovery

**Stage question.** Is `soybean` a first-class catalog entity - ID `soybean`, display name `Soybeans` - loaded by `loadCropCatalog`/`findCropDefinition`, admitted by `CROP_IDS`, seeded at 140,000 seeds/ac with a 0.875 final-stand fraction, flagged row/stubble/light-pollination/storage-sensitive, carrying GDD 10/30/1,200 and a 70 bu/ac ceiling at 1,150¢/bu, with a resolvable food-grade/high-oleic programme, and visible through `get_crop_guide` and `get_field_status`?

**Path reality.** Both the whole-field and the zoned paths read the same catalog row. This stage is about the identity surface, which is shared.

**Verdict: Fully functional.**

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | One catalog row, one `get_crop_guide` entry, one `get_field_status` entry; registry name index asserts uniqueness. |
| Reachable | Pass | source-verified | `get_crop_guide` and `get_field_status` are phase `*` tools with no prerequisite. |
| Executed | Pass | source-verified | Guide reads `findCropDefinition` and the grain-handling profile; status reads the field state. |
| Effective | Pass | source-verified | Window, GDD, stages, ceiling, price, N reference/credit, flags and both soybean programmes are published. |
| Observable & recoverable | Pass | source-verified | Unknown crop returns `catalog: null` and the guide falls back to corn; no mutation. |
| Settled & durable | n/a | - | Read-only reference surface; no settlement. |
| Repeatable & economical | Pass | source-verified | Pure read of immutable catalog data. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Catalog row exists with `id: "soybean"`, `name: "Soybeans"` | `src/farmbench/catalog/data/crops/soybean.json` (id/name fields) | source-verified | Confirmed |
| GDD basis is 10/30 °C, 1,200 C-days, no vernalization | `soybean.json` `gdd` block; `src/farmbench/engine/crop-zones.ts:139` (`ZONE_GDD_TARGETS.soybean = 1200`); `src/farmbench/engine/crop-zones.ts:158` (base 10) | source-verified | Confirmed; 1,200 is explicit, also used by sunflower in the zone table, so "unique" only in the sense of explicit-not-default |
| Planting window May 10 - Jun 25, optimum May 20 - Jun 5 | `soybean.json` `planting.window` / `optimal_window` | source-verified | Confirmed |
| Harvest window Sep 25 - Nov 15, year offset 0 | `soybean.json` `harvest` | source-verified | Confirmed |
| Seed rate 140,000 seeds/ac, final stand 0.875, FS25 214 L/ha | `soybean.json` `seed_rates`, `typical_final_stand_fraction`, `fs25_reference_seed_rate` | source-verified | Confirmed |
| 140,000 seeds/ac is inside the published band and accepted | `src/farmbench/catalog/seed-populations.ts:153-157` (band 90,000-220,000), `:229-265` (`seedPopulationForCrop`), `:268-281` (`assertSeedPopulations`) | source-verified | Confirmed: 140,000 x 0.875 = 122,500 final stand; band check uses planted because `basis: 'planted'` |
| `CROP_IDS` includes `soybean` | `src/farmbench/catalog/schemas.ts:43` (list), `:46` (`'soybean'`) | source-verified | Confirmed |
| Catalog loader requires exactly one row per `CROP_IDS` entry | `src/farmbench/catalog/loader.ts:462`, `:477` | source-verified | Confirmed |
| `loadCropCatalog` / `findCropDefinition` resolve it | `src/farmbench/catalog/crops.ts:18`, `:231` | source-verified | Confirmed |
| Yield ceiling 70 bu/ac, spot 1,150¢/bu, N reference 30, N credit 40 | `soybean.json` `yield_ceiling`, `base_price`, `nitrogen_reference_lb_ac`, `nitrogen_credit_lb_ac` | source-verified | Confirmed |
| Flags `row_crop`, `stubble_crop`, `pollination_dependent`, `storage_sensitive` | `soybean.json` `flags`; `src/farmbench/catalog/crops.ts:133-140` (storage flag must mirror the engine set), `:250-261` (`STORAGE_SENSITIVE_CROP_IDS` includes soybean) | source-verified | Confirmed |
| Pollination effect is `light` and the engine sees it | `soybean.json` `pollination_effect: "light"`; `src/farmbench/engine/bees.ts:626-647` (`CROP_POLLINATION.soybean = [0.25, 0.25]`), `:603-609` (light = 0.25) | source-verified | Confirmed |
| Two engine varieties exist | `src/farmbench/engine/varieties.ts:76-96` (`soybean-2.0mg`, `soybean-2.8mg`), `:190` (`varietiesForCrop`) | source-verified | Confirmed |
| One purchasable catalog variety exists | `src/farmbench/catalog/data/varieties/varieties.json` (`soybean_early_group_1`, 97% yield potential) | source-verified | Confirmed |
| Seed SKU `seed-soybean` exists | `src/farmbench/catalog/data/products/seed.json:38` | source-verified | Confirmed |
| `ip_soybean` and `high_oleic_soybean` resolve to terms | `src/farmbench/engine/specialty-contracts.ts:684` (list), `:711-733` (IP, 50¢/bu), `:759-777` (high-oleic/food-grade, 75¢/bu) | source-verified | Confirmed |
| The guide publishes them | `src/farmbench/tools/registry/observability.ts:1771-1777` (`SPECIALTY_PROGRAMME_TERMS.filter(terms => terms.programmeId.includes(catalogCrop.id))`) | source-verified | Confirmed |
| `get_crop_guide` is a real registered tool | `src/farmbench/tools/registry/observability.ts:1633`; uniqueness via `src/farmbench/tools/registry.ts:643-651` | source-verified | Confirmed |
| `get_field_status` is a real registered tool | `src/farmbench/tools/registry/observability.ts:460` | source-verified | Confirmed |
| Stage ladder and aliases published | `src/farmbench/tools/registry/observability.ts:1717-1729` (stages from `STAGE_GDD_FRACTIONS`); pod-fill alias asserted by `tests/unit/entity-readiness/crops-soybean.test.ts` (SB-07) | source-verified | Confirmed (test is committed artifact) |

## End-to-end trace

- **Public tool:** `get_crop_guide` (`observability.ts:1633`), `get_field_status` (`observability.ts:460`).
- **Schema / registration / availability:** both are `phase: '*'` entries in the single `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:586`); `availableToolsForState` (`registry.ts:747`) applies no prerequisite or `available` predicate to either; `providerVisibleTools` (`registry.ts:778`) exposes all non-placeholder tools; `exportToolSchemas` (`registry.ts:844`) exports the same registry.
- **Handler:** `get_crop_guide` reads `findCropDefinition` and the grain-handling profile; `get_field_status` maps fields into status rows.
- **Engine mutation:** none - both are read-only.
- **Scheduler / Night:** not applicable.
- **Observation:** the guide returns `window`, `windowRunDays`, `bulletin.stages`, `catalog.seedRates`, `catalog.yieldCeiling`, `catalog.basePriceCentsPerUnit`, `catalog.pollinationEffect`, `catalog.nitrogenCreditLbAc`, `catalog.specialtyProgrammes` and `catalog.handlingProfile`.
- **Ledger / NAV:** none.
- **Invariants:** none written.

## Source-verified specifics

- The catalog row is the authority for every soybean identity value; the zone table (`crop-zones.ts:136-186`) repeats GDD 1,200, base 10, N credit 40 and max yield 70 consistently.
- `STORAGE_SENSITIVE_CROP_IDS` (`catalog/crops.ts:250-261`) includes `soybean`, and catalog load rejects any row whose flag disagrees, so the `storage_sensitive` flag cannot drift from the engine set.
- Pollination is light: 0.25 hives/ac required, sensitivity 0.25, so the realized factor spans 0.9625-1.0375 (`bees.ts:690-715`).

## Gaps

- **Low:** programme discovery is a substring match (`programmeId.includes(cropId)`, `observability.ts:1772`). A future programme id containing a shorter crop id would be shown to the wrong crop. Fix: filter on an explicit `cropIds`/`allowedCropIds` field on the terms row.
- **Low:** `ip_soybean` and `high_oleic_soybean` share the single approved SKU `seed-soybean` (`specialty-contracts.ts:719`, `:767`); they differ by premium and text, not by a programme-specific seed SKU.
- **Low:** `isSpecialtyCrop('soybean')` is false (`catalog/crops.ts:218-241` excludes soybean) while the guide lists two soybean programmes, so `catalog.specialtyCrop` reads false beside `specialtyProgrammes`. That is a naming collision, not a broken gate.

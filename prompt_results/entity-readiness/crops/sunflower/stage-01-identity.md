# Stage 1 — Identity, catalog and discovery (`sunflower`)

Verdict: **fully functional** (all applicable gates pass on static evidence).

Persona seed 42 / realism_v1 / standard opening / 365-day horizon. All claims source-verified.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| ID `sunflower`, display name "Sunflowers" | `catalog/data/crops/sunflower.json:2-3` | source-verified |
| `CROP_IDS` includes `sunflower` | `catalog/schemas.ts:51` | source-verified |
| Catalog loads via `loadCropCatalog`/`findCropDefinition` | `catalog/crops.ts` (crop registry `:224`, `:265`) | source-verified |
| 22,000 seeds/ac; 19,800 final stand; band 12k–40k accepted | `seed-populations.ts#seedPopulationForCrop:229`, band `:163` | source-verified |
| GDD 6.7 / 38 / 1,200 °C-days, no vernalization | `sunflower.json:4-10` | source-verified |
| Yield 2,200 lb/ac; price 25¢/lb (unique) | `sunflower.json:59-68` | source-verified |
| Yield/price stored and settled in **pounds** | `core/units.ts#BUSHEL_WEIGHT_POUNDS` (no sunflower); `crop-quality.ts#oilseedLbPerBushel:2609`; `markets.ts#sellSpotLot:1040` | source-verified |
| Pollination flag `fs25_boosted`; flags row/stubble/pollination_dependent/storage_sensitive | `sunflower.json:71-77`; `bees.ts#CROP_POLLINATION:621` | source-verified |
| Specialty oil programme `sunflower_oil`, approved SKU `seed-sunflower`, 120¢/bu premium, oil/FFA/off-type gates | `specialty-contracts.ts:843-871` | source-verified |
| Two sunflower varieties bracket 1,200 GDD | `varieties.ts:136-160` | source-verified |
| `get_crop_guide` / `get_field_status` expose window, stages, forecast, pollination discovery | `tools/registry/observability.ts:1790-1819`, `:804-818` | source-verified |
| 30 lb/bu midpoint used only for lb↔bu capacity/IP conversion | `crop-quality.ts:2609-2618`; `markets-specialty.ts:1348-1359` | source-verified |

## Complete trace

- **Public tool / action + schema:** `get_crop_guide` (observe, phase `*`) publishes
  `gdd`, `yieldCeiling`, `basePriceCentsPerUnit`, `basePriceUnit`, `pollinationEffect`,
  `pollinationSensitivityFromFlag`, `nitrogenReferenceLbAc`, `flags`, `varieties`,
  `specialtyProgrammes`, `handlingProfile` (`observability.ts:1791-1819`). `get_field_status`
  publishes stand/window/forecast and a pollination discovery block (`observability.ts:804-818`).
  Schemas are exported once via `registry.ts#exportToolSchemas:1157` and aliases normalized.
- **Registration / availability:** `TOOL_REGISTRY` (`registry.ts:844`),
  `providerVisibleTools` filters non-placeholder/agent-safe entries (`:968`),
  `availableToolsForState` (`:1054`). `sunflower` resolves through
  `loadCropCatalog → findCropDefinition`; `CROP_IDS` closure and catalog bundle cross-checks
  (`catalog/loader.ts#buildCatalogBundle`) reject unknown ids.
- **Handler / engine mutation:** discovery is read-only; no mutation. `seedPopulationForCrop`
  resolves the catalog seed rate to a seeds/ac count used by planting acceptance.
- **Scheduler / Night caller:** none (identity is static catalog data).
- **Persisted state / invariants:** catalog bundle is hashed (`hashCatalogBundle`) and frozen;
  `restoreRun` refuses a snapshot whose hash differs. Identity is stable across ticks.
- **Observation / alert:** `get_crop_guide` publishes the `fs25_boosted` flag and a numeric
  sensitivity (0.5) so the agent knows a hive-density decision matters; `get_field_status`
  publishes required vs effective hives at flowering.
- **Ledger / NAV:** none at discovery; downstream lot value uses the catalog 25¢/lb base.
- **Exact source symbols:** as listed in the matrix.

## Notes

- 2,200 lb/ac and 25¢/lb are unique to sunflower among lb-denominated crops (oilseed sibling
  `sunflower_flowers` is a bunch enterprise). Source-verified.
- SF-01 (provisional provenance) is the only caveat and is recorded in findings-and-fixes.md.
- Runtime dispatcher success not probed.

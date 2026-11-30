# Stage 1 — Identity and catalog (`seed-* / variety ids`)

Seed and variety catalogs are validated and loaded, but the prompt's counts (15 SKUs, 9 variety ids) are stale: current source has 17 and 13, and five crop ids have no variety row in either source.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Seed SKUs | `seed.json`: 17 `seed-*` products (1¢/seed, 45¢/bu canola, 4200¢/lb pumpkin, etc.) | source-verified | gap vs prompt (F-01) |
| Catalog varieties | `varieties.json`: 13 rows across 9 crops | source-verified | gap vs prompt (F-01) |
| Engine varieties | `VARIETIES` (engine/varieties.ts:26-181): 13 rows across 8 crop ids | source-verified | present |
| Catalog validation | `ProductCatalogSchema`/`loadProductCatalog` (products.ts:177,211); `VarietyCatalogSchema`/`loadVarietyCatalog` (catalog/varieties.ts) | source-verified | present |
| Crop identity set | `CROP_IDS` (catalog/schemas.ts:43): 17 crop ids | source-verified | present |
| Coverage | uncovered: `pumpkin`, `dry_bean`, `barley`, `sugar_beet`, `cover_mix` | source-verified | gap (F-04) |
| Realism table | `realism/seed_skus.json` is one boolean rule, no SKU rows | source-verified | gap (F-03) |

## Complete trace

- **Public tool/action:** `order_input` (seed SKU), `get_seed_population_guide`, `plant_field`/work-order planting with `variety`.
- **Registration/availability:** `TOOL_REGISTRY` (tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), dispatcher `invokeTool` (runner/dispatcher.ts:901).
- **Handler:** `loadProductCatalog` validates SKU price/units; `varietiesForCrop`, `rankVarieties`, `rankVarietiesCanonical` (engine/varieties.ts:194,228) rank catalog + engine rows.
- **Engine mutation:** seed lot in inventory; stand gets `populationFactor` and (canola only) `targetPlantsPerAcre`.
- **Scheduler/Night caller:** crop-completion and crop-zones consume the stand on completion.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** `get_seed_population_guide` (registry/w3-read-tools.ts:350).
- **Ledger/NAV:** `postLedgerEntry` (ledger.ts:141), `computeNav` (scoring.ts:757).

## Related findings

F-01 (stale counts), F-03 (realism stub), F-04 (variety coverage gap).

## Resolved / now-fixed

**Confirmed fixed:** flower crops `cut_flowers` and `sunflower_flowers` now have catalog variety rows (`cut_flowers_mixed_early/_full`, `sunflower_flowers_ornamental_early/_tall`), closing the historical "no flower variety" portion of the coverage finding; five non-flower crops remain uncovered.

## Evidence class note

All claims **source-verified** by direct JSON count; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-zones.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-01`, `F-03`, `F-04`. No runtime provider or full suite was run.

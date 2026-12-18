# Stage 1 — Catalog identity

Claim under test: `mineral-mix` and `sheep-mineral` load with distinct copper levels and
species scope; a caller-declared composition is rejected.

**Result: fully functional** (with the MIN-03 authority caveat). All evidence is
**source-verified** unless labelled otherwise.

## Evidence matrix

| Gate | Status | Public tool / symbol | Handler / mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| E — Exposed | pass | `order_input` (`registry/inputs.ts#inputsToolEntries`, order 51) | catalog lookup by product id | — | tool schemas and `get_inventory` after delivery | none at read | `feed.json#mineral-mix` (200c/kg), `feed.json#sheep-mineral` (240c/kg) | source-verified + committed-artifact |
| R — Reachable | pass | `order_input` available in M/A/E with cash; `manage_livestock` requires livestock domain | `placeInputOrder` | — | tool list via `availableToolsForState` | none | `registry.ts#availableToolsForState`, `registry.ts#TOOL_REGISTRY` | source-verified |
| X — Executed | pass | `order_input` | `placeInputOrder` mints `L-PO-…` lot | morning delivery tick | `get_inventory` | one prepaid expense + one receiving posting | `input-market.ts#placeInputOrder`, lines 851-852, 921-933, 1073-1116 | source-verified |
| F — Effective | pass | `assess_copper_risk` | `assessCopperPoisoning` reads engine composition profile only | `applyNightlyCopperDose` | dry-run assessment | none | `livestock-nutrition.ts#assessCopperPoisoning`, lines 580-587 | source-verified |
| O — Observable | pass | `assess_mineral_status`, `assess_copper_risk` | read-only projections | — | inventory, daily need, band, recommendation | none | `w3-read-tools.ts#assessMineralStatusTool`, `#assessCopperRiskTool` | source-verified |
| S — Settled | pass | catalog load | `parseProductCatalog` rejects duplicate ids / dangling links | — | product catalog | none | `catalog/products.ts#parseProductCatalog` | source-verified |
| P — Repeatable | n/a | — | — | — | — | — | — | — |

## Complete trace (section 4)

1. **TOOL_REGISTRY** — `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (line 844) sorts the
   ordered tool arrays; `availableToolsForState` (line 1054) filters by phase, agent
   admission, `tool.available`, `tool.prerequisite` and the livestock-only set. Both
   `order_input` and `manage_livestock` are admitted when cash and a herd exist.
   **source-verified**.
2. **Schemas** — `registry/inputs.ts#inputActionSchema` → `registry/schema-extras.ts#schemaWithExtraArgs`
   sets `additionalProperties: false` (line 27), so a caller cannot smuggle a
   `copperMgPerKg`/`speciesScope` field through `order_input`. **source-verified**.
3. **Catalog authority** — `catalog/products.ts#loadProductCatalog` (lines 211-259) globs
   `data/products/*.json`, checks them against `manifest.json`, and `parseProductCatalog`
   (line 288) rejects duplicate ids and missing price-index links. `feed.json` carries
   `mineral-mix` (id at line 69, 200c/kg) and `sheep-mineral` (id at line 85, 240c/kg),
   distinct ids, distinct prices, distinct names. **source-verified / committed-artifact**.
4. **Handler → composition** — `FEED_COMPOSITION_CATALOG` in
   `engine/livestock-ration.ts` (lines 330-349) assigns `mineral-mix` `copperMgPerKg: 160`,
   `speciesScope: ['beef_cow_calf','feedlot','dairy_cow']` and `sheep-mineral`
   `copperMgPerKg: 0`, `speciesScope: ['sheep']`. `assessCopperPoisoning` indexes this map
   by the **lot's** `productId` (lines 580-587) — never by a caller argument — so a
   caller-declared composition is ignored and an unknown product id yields `poisoned:false`.
   `COPPER_MG_PER_KG_CATTLE_MINERAL` is derived from this map (`livestock-nutrition.ts`,
   lines 82-83), not a separate authority. **source-verified**.
5. **Species normalization** — `copperSpeciesTolerance` (`livestock-nutrition.ts`, lines
   125-142) and `feedHazardFromCatalog` (`livestock-ration.ts`, lines 351-366) call
   `normalizeLivestockSpeciesId` (`calibrated-livestock.ts`, line 167); aliases `ewe`,
   `ram`, `lamb` map to `sheep` (lines 128-130). The newer `normalizeCalibratedSpeciesId`
   (line 173) and `WELFARE_MINIMUM_STANDARD` (`livestock-welfare.ts`, line 21) are present
   as the current species/welfare authorities. **source-verified**.
6. **Observation** — `assess_mineral_status` and `assess_copper_risk` are read-only
   (`w3-read-tools.ts`, lines 491-598); the latter returns the full assessment plus
   `enablingTool: 'manage_livestock'` when poisoned. **source-verified**.
7. **Invariants** — `state/invariants-livestock.ts#assertLivestock` → internal `assertHerdMilkingAndStamps` (lines 169-180) bounds
   `copperDoseStamps` to `MAX_HERD_COPPER_STAMPS` and requires unique non-empty strings.
   **source-verified**.

## Caveat

**MIN-03 (Low)** — copper composition and species scope live in the engine
`FEED_COMPOSITION_CATALOG`, not in the feed product catalog. The two authorities cannot
drift at runtime today because nothing writes composition from a caller, but a catalog
editor cannot change copper content without a code edit. See
[findings-and-fixes.md](findings-and-fixes.md).

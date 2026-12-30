# Stage 01 — Identity, catalog and acquisition

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler → mutation | Night/scheduler | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|
| Catalog identity | — | `loadAnimalCatalog` → `parseAnimalCatalog` | validates `AnimalCatalogSchema`, rejects duplicate ids | — | `src/farmbench/catalog/data/animals/animals.json` `id: layer`, `name: "Laying hen"` | — | — | `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | source-verified |
| Starter size | `get_livestock_guide` | order `81.15`, domain `livestock`, phase `*`, readOnly | `livestockGuide` returns `layerStarterHead: layerAnimal.starter_head ?? null` (60) | — | — | guide response | — | `src/farmbench/tools/livestock/livestock.ts#livestockGuide`; `src/catalog/data/animals/animals.json` | source-verified |
| Buy cap | `buy_livestock` | order `81.1`, domain `livestock`, phase `M/A/E`, no `available` predicate | `currentHead + head > HERD_CAPACITY_CAPS.layer (1500)` → `HOUSING_CAP_EXCEEDED`, no mutation | — | `state.livestock[].head` | rejection data `{speciesId, cap, currentHead, requested}` | — | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `#HERD_CAPACITY_CAPS` | source-verified |
| Price + cash | `buy_livestock` | same | `pricePerHead = animal.purchase_price_cents_per_head (350)`; `costCents = 350 * head`; insufficient cash → `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` | — | `state.finance.cashCents` | rejection includes `requiredCents`, `animalCostCents` | `postLedgerEntry` debit `livestock` 350*head (+ `inventory` starter feed), credit `cash` total | `buyLivestock`, `postLedgerEntry` | source-verified |
| Starter reserve | `buy_livestock` | same | `starterFeedKg = head * 0.11 * 3`; `starterFeedCostCents = round(kg * nominal)` added to total; `feedReserveKg` / `waterReserveL` set | daily feed consumption (stage 03) | `herd.feedReserveKg`, `waterReserveL` | — | `inventory` debit | `buyLivestock` | source-verified |
| Real herd, stable id | `buy_livestock` | first buy creates new row with `allocateHerdId`; subsequent buy joins existing `layer` row | `createLivestockSystem` is only the tick system (not an acquirer) | tick consumes `state.livestock` | `state.livestock[]` | `get_herd_status`/observation | `herd.valueCents = costCents` | `buyLivestock` | source-verified |
| Distinct species | `buy_livestock` schema | `ANIMAL_IDS.filter(id => id !== 'bees')` — `layer` is a literal | `canonicalSpeciesId` normalizes; unknown → `UNKNOWN_SPECIES` | — | — | rejection | — | `registry-livestock-sales.ts#canonicalSpeciesId` | source-verified |
| Second purchase cannot mint | `buy_livestock` | cap re-checked on each call | `currentHead` summed across all layer herds; cap enforced before ledger | — | — | `HOUSING_CAP_EXCEEDED` | no ledger write on rejection | `buyLivestock` | source-verified |

## Trace

1. `parseAnimalCatalog` validates and loads `animals.json` (duplicate-id guard,
   manure-facility species guard). `layer` resolves as `id: layer`,
   `name: "Laying hen"`, `starter_head: 60`, `units: "60 starter, cap 1,500"`,
   `daily_feed_kg_per_head: 0.11`, `daily_water_l_per_head: 0.25`,
   `daily_product_units_per_head: 0.85`, `daily_manure_kg_per_head: 0.025`,
   `purchase_price_cents_per_head: 350`.
2. `get_livestock_guide` is the provider-visible consumer of `starter_head`
   (`layerStarterHead`), satisfying the "60-head starter is consumed by the
   livestock guide" requirement.
3. `buy_livestock` is a single registry entry in domain `livestock`, phase
   `M/A/E`, with an explicit `species` union that includes `layer`.
4. Over-cap purchase is rejected before any state or ledger mutation with
   `HOUSING_CAP_EXCEEDED` and structured `{cap, currentHead, requested}`.
5. A cash-short purchase is rejected with `INSUFFICIENT_FUNDS` and an
   enabling tool (`borrow_operating_line`).
6. Successful purchase posts a balanced ledger (debit `livestock` + optional
   `inventory` starter feed, credit `cash`) and instantiates a real herd with
   stable id and `valueCents = costCents`.

## Notes

- `starter_head` (60) is a catalog/guide value, not a hard minimum. `buy_livestock`
  accepts any `head >= 1` for `layer` (no `HERD_MIN_CAPACITY_CAPS.layer` entry).
  Documented as a soft starter, not a defect.
- `createLivestockSystem` is the registered tick system and is not an acquirer.

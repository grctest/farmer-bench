# Stage 1 — Identity, catalog and acquisition

## Scope

Is the `dairy_cow` herd one distinct catalog animal, purchasable in the 6–40
head range at 200,000 ¢/head, backed by a real herd record, genetics record and
ledger transfer, and rejected safely when out of range or unfunded?

## Trace

| Element | Evidence | Class |
|---|---|---|
| Catalog row | `catalog/data/animals/animals.json` — `id: "dairy_cow"`, `name: "Dairy cow"`, `units: "6-40"`, `housing: "freestall/parlor + bulk tank"`, `daily_feed_kg_per_head: 22`, `daily_water_l_per_head: 80`, `daily_product_units_per_head: 25`, `daily_manure_kg_per_head: 25`, `cycle: "283 d gestation, 305 d lactation, 60 d dry"`, `products: ["milk","beef-calf","cull-cow","manure"]`, `purchase_price_cents_per_head: 200000` | source-verified |
| Catalog load | `catalog/animals.ts#parseAnimalCatalog` validates the TypeBox schema, rejects duplicate ids and asserts facility species references; `loadAnimalCatalog` reads the file | source-verified |
| Distinct species | `catalog/schemas.ts#ANIMAL_IDS` lists `dairy_cow`; `speciesForLivestockProduct` maps `milk` to `dairy_cow` only (not an alias) | source-verified |
| Min/max cap | `registry-livestock-sales.ts#HERD_CAPACITY_CAPS.dairy_cow = 40`; `#HERD_MIN_CAPACITY_CAPS.dairy_cow = 6`; enforced in `#buyLivestock` before any state/cash write (`BATCH_BELOW_MINIMUM`, `HOUSING_CAP_EXCEEDED`) | source-verified |
| Housing / facility | optional `housingId` and catalog `facilityId` (`facility_dairy_freestall_medium` 300 head, `_large` 600 head) are validated and capped by the species 40-head ceiling (`HOUSING_CAP_EXCEEDED`) | source-verified |
| Funds guard | `buyLivestock` computes `costCents = 200000 * head` plus 3-day starter feed at nominal value; returns `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` before posting | source-verified |
| Ledger posting | `buyLivestock` debits `livestock` + starter `inventory` and credits `cash` via `postLedgerEntry`; creates a real `HerdState` and a `purchase` movement | source-verified |
| Guide publication | `tools/livestock/livestock.ts#livestockGuide` (tool `get_livestock_guide`) publishes `catalogUnits`, `catalogCycle`, `ration` (required/substitutes/`tmrComponents`), `cycle` (gestation 283, lactation 305, dry 60, dryOffDay 245, peakYield band), `forecast`, and dairy prerequisites | source-verified |
| Live herd reads | `get_herd_status` (`tools/registry/foundation.ts`) and `manage_dairy action=get_dairy_status` publish lactation day, tank temp, cooler, SCC, mastitis, withdrawal, milking schedule, parlor qualification | source-verified |
| Genetics catalog | `catalog/data/genetics/genetics.json` — `sire-dairy-001` (`milk_lb: 1200`, `fat_lb: 45`, `protein_lb: 38`, `daughter_pregnancy: 1.2`, `productive_life: 2.4`) and `dam-dairy-001` (`milk_lb: 900`) | source-verified |
| Genetics selection | `selectionIndex` is reached by the `get_genetics` path (`registry-livestock-depth.ts#matingRecommendations` → `selectMatings`, where caller EPDs are discarded and catalog reference EPDs are used) | source-verified |
| Acquisition genetics | `buyLivestock` appends an active `replacement` record per purchased head with the catalog dam (or first same-species) EPDs; `breedLivestock` banks the chosen catalog sire as an active `sire` record | source-verified |
| Genetics → later lactation | `livestock-genetics.ts#dairyPeakYieldKgForHerd` averages active dairy records and scales the peak yield, consumed by `advanceHerdForTick` (`productUnitsPerHead`) | source-verified |

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed (one registry entry, correct domain/phase, schema admits args) | pass — `buy_livestock`, order 81.1, `M/A/E`; `get_livestock_guide` read-only | source-verified |
| Reachable (opening state, cash, cap, enabling tools) | pass — no dairy herd in opening state; buy path and enabling tools exist | source-verified |
| Executed (dispatcher → handler → ledger → state) | wired — `buyLivestock` → `postLedgerEntry` → `HerdState` + movement + genetics | source-verified |
| Effective (real herd record, genetics persists) | pass — EPDs stored and consumed by peak yield | source-verified |
| Observable / recoverable (specific rejection codes) | pass — `BATCH_BELOW_MINIMUM`, `HOUSING_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` | source-verified |
| Settled / durable (ledger posts once) | wired — ledger posting inside the buy handler | source-verified |
| Repeatable / economical | not probed | — |

## Findings

- **F-09 (Low):** `dairyPeakYieldKgForHerd` does not filter on `record.herdId`, so
  multiple dairy herds share a state-wide mean EPD (single-human-scale herd
  makes this low).
- **F-12 (Low):** `BREEDING_WINDOWS` is keyed by species class `cow`, not
  `dairy_cow`; dairy resolves through `herdBreedingSpecies`. No functional gap.

**Stage outcome:** source-verified as implemented; runtime not re-probed.

# Stage 1 — Identity, catalog and acquisition

**Verdict:** Fully functional (source-verified; no runtime probe).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Catalog identity | `{ id: "guardian_dog", name: "Guardian dog", units: "0-4 working dogs", housing: "yard", feed: ["cattle-grain"], cycle: "working animal", products: [], daily_feed_kg_per_head: 0.5, daily_water_l_per_head: 4, daily_product_units_per_head: 0, daily_manure_kg_per_head: 0.5, purchase_price_cents_per_head: 40000 }` | `src/farmbench/catalog/data/animals/animals.json` | source-verified |
| Schema admits ID | `ANIMAL_IDS` includes `guardian_dog`; `AnimalIdSchema` union covers it | `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` | source-verified, committed-artifact |
| Loader admits ID | `parseAnimalCatalog` validates the entry; `loadCatalogBundle` exposes it | `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | source-verified, committed-artifact |
| Buy tool schema | `buy_livestock{ species: union(ANIMAL_IDS \ {bees}), head: integer>=1, housing: confined\|range, housingId?, ... }`, phase `M/A/E`, animal cost from catalog | `src/farmbench/tools/livestock/livestock.ts` (name `buy_livestock`) | source-verified |
| Handler | `buyLivestock` resolves `canonicalSpeciesId`, reads catalog price 40,000¢/head, enforces cap, books ledger | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified |
| 0–4 cap (buy side) | `HERD_CAPACITY_CAPS.guardian_dog = WORKING_DOG_CAP` (4); overrun → `WORKING_DOG_LIMIT_EXCEEDED` before mutation | `registry-livestock-sales.ts#HERD_CAPACITY_CAPS`, `engine/livestock-constants.ts#WORKING_DOG_CAP` | source-verified, committed-artifact |
| 0–4 cap (engine side) | `HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP` (4); `HERD_HOUSING_CAPS` has an entry (brief premise refuted) | `engine/livestock-constants.ts#HERD_HOUSING_CAPS` | source-verified |
| Working-animal identity | Purchase writes `workingAnimal: true`; invariant validates boolean; sale gate uses species tables; predation uses `speciesId` | `buyLivestock`; `state/invariants-livestock.ts#assertLivestock`; `livestock-sale-gate.ts#workingAnimalNotSaleable`; `predation.ts#assignedGuardianReduction` | source-verified |
| Persisted acquisition state | `head`, `valueCents: costCents`, `feedReserveKg` (3-day starter), `waterReserveL` (3-day starter), `healthPct: 100`, `manureKg: 0`, `housing`, `workingAnimal`, `yardSiting`, `movements[]` purchase row | `buyLivestock` new-herd branch | source-verified |
| Ledger / NAV | Debit `livestock` (capital asset) 40,000¢/head + starter feed, credit `cash`; no revenue/receivable; NAV includes herd book value via `livestockNavValueCents` (no cull quote) | `buyLivestock`; `engine/zone-observability.ts#livestockNavValueCents` | source-verified |
| Observation | `get_herd_status` exposes `herdId`, `speciesId`, `head`, health, care, housing mode; `get_species_status` exposes `speciesDetail` | `tools/registry/foundation.ts#herdStatus`; `registry/species-husbandry.ts` | source-verified |
| Availability | `buy_livestock` has no state `available` predicate (always admitted in M/A/E); `manage_predation` / `perform_species_chore` are also always admitted | `tools/registry.ts#availableToolsForState` | source-verified |

## Trace

`manage_predation`/`buy_livestock` → `buyLivestock` → catalog price 40,000¢/head →
cap check `currentHead + head > 4` → `WORKING_DOG_LIMIT_EXCEEDED` (no ledger or
herd write) → cost = 40,000 × head + 3-day starter feed at
`NOMINAL_FEED_VALUE_CENTS_PER_KG` → cash affordability check →
`postLedgerEntry([debit livestock, debit inventory, credit cash])` → new herd row
with `workingAnimal: true`, `yardSiting`, starter reserves, purchase movement.

The 40,000¢/head is booked to the `livestock` capital account (asset), never to
sales/receivables. `livestockNavValueCents` prices the dog at book value adjusted
by health/condition and `herdMaturityFactor` = 1 (no cull quote, no growth curve),
so the working-animal cost is carried defensively in NAV and cannot be realized
through any sale (see stage 8/9).

## Gaps

- GD-07: `workingAnimal` is persisted and invariant-checked but no downstream logic
  reads it (predation and sale gates key off `speciesId`).
- GD-08: `buy_livestock` description omits `guardian_dog` even though the schema
  and handler accept it.

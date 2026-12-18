# Stage 1 - Identity, catalog and acquisition

**Verdict: pass** with two Low notes. The species is a first-class catalog animal with a 40,000c/head price and a 0-4 purchase cap, and buying it posts a balanced capital entry. The `workingAnimal` flag is persisted but no downstream logic reads it.

## What the brief expects

- Catalog id `guardian_dog`, display name `Guardian dog`, 40,000c/head, 0-4 working-dog limit, working-animal classification.
- `parseAnimalCatalog` loads it; `ANIMAL_IDS` includes it; `buy_livestock` exposes the head-count schema and refuses a fifth dog with a specific code; herd status publishes the count.
- The 40,000c is a capital/labour cost, never revenue or a saleable asset.
- The working-animal flag is persisted and read by predation logic, not only a description.

## What the source does

- `src/farmbench/catalog/data/animals/animals.json` row 133-148: `id: "guardian_dog"`, `name: "Guardian dog"`, `units: "0-4 working dogs"`, `housing: "yard"`, `feed: ["cattle-grain"]`, `cycle: "working animal"`, `products: []`, `daily_feed_kg_per_head: 0.5`, `daily_water_l_per_head: 4`, `daily_product_units_per_head: 0`, `daily_manure_kg_per_head: 0.5`, `purchase_price_cents_per_head: 40000`.
- `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` includes `'guardian_dog'`; `AnimalIdSchema` is the union of that tuple.
- `src/farmbench/catalog/animals.ts#parseAnimalCatalog` validates the schema, rejects duplicate animal ids and resolves manure-facility species references. It does not require a species product list, so `products: []` loads cleanly.
- `src/farmbench/engine/livestock-constants.ts#WORKING_DOG_CAP = 4`; `#HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP`.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS.guardian_dog = WORKING_DOG_CAP`; `#buyLivestock` refuses an over-cap purchase with `WORKING_DOG_LIMIT_EXCEEDED` (registered in `src/farmbench/tools/tool-codes.ts`), returning no ledger or livestock change.
- `#buyLivestock` debits `livestock` (capital asset) and optionally `inventory` (three-day starter feed), credits `cash`, and stamps a `purchase` movement. No revenue account is touched.
- For a **new** dog herd row it persists `workingAnimal: true` and `yardSiting: {secured, sheltered, water}` from the purchase contract (`housing`, `housingId`, starter water). Restocking an existing dog herd only merges head/feed/water/value; it does not refresh `workingAnimal` or `yardSiting`.
- `src/farmbench/engine/state/invariants-livestock.ts` only type-checks `workingAnimal` as an optional boolean; a repo-wide search finds no other reader. Deterrence (`species-husbandry.ts#guardianWalkReduction`) keys on `speciesId` and `yardSiting`, welfare (`livestock-welfare.ts#herdWelfare`) keys on `yardSiting`, and the buy cap keys on `speciesId`.

## Trace

| Step | Public surface | Registration / availability | Handler | Engine mutation | Persisted state | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|
| Read species | `get_livestock_guide`, `get_herd_status` | foundation tool group, phase `*` | `foundationToolEntries` | none | herds listed with `head` | dog count visible in herd rows | none | source-verified |
| Acquire | `buy_livestock {species, head, housing?, housingId?, lactating?, lactationDay?, daysBred?}` | order 81.1, phase `M/A/E`, no availability predicate; `species` schema is `ANIMAL_IDS` minus `bees` | `registry-livestock-sales.ts#buyLivestock` | new herd row / merge, cap check, starter reserves | `HerdState` with `workingAnimal`, `yardSiting`, `feedReserveKg`, `waterReserveL`, `valueCents`, movement | purchase data echoes herd id | debit `livestock` + `inventory`, credit `cash` | source-verified |
| Cap refusal | same tool, 5th head | cap from `HERD_CAPACITY_CAPS` | `#buyLivestock` | none | none | code `WORKING_DOG_LIMIT_EXCEEDED` with `cap`, `currentHead`, `requested` | none | source-verified |
| Working flag | - | - | - | persisted at purchase | `HerdState.workingAnimal` | none | none | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Catalog row is 40,000c/head, 0.5 kg feed, 4 L water, 0.5 kg manure, no products | source-verified | `catalog/data/animals/animals.json` |
| `guardian_dog` is in the closed id union | source-verified | `catalog/schemas.ts#ANIMAL_IDS` |
| Parser accepts the row and rejects duplicates | source-verified | `catalog/animals.ts#parseAnimalCatalog` |
| 0-4 cap is enforced on the buy path with a specific code | source-verified | `registry-livestock-sales.ts#buyLivestock`, `livestock-constants.ts#WORKING_DOG_CAP` |
| Purchase is capitalised, not revenue | source-verified | `registry-livestock-sales.ts#buyLivestock` ledger block |
| `workingAnimal` is persisted but unread | source-verified | `state/herd-state.ts:242`, `invariants-livestock.ts:142`, repo-wide search |

## Findings

- **GD-20 (Medium):** `workingAnimal` is a persisted label with no consumer. See `findings-and-fixes.md`.
- **GD-28 (Low):** the `buy_livestock` description lists layer/broiler/beef/feedlot/sheep/swine/dairy but omits `guardian_dog`, even though the schema admits it.
- **GD-27 (Low):** `MANAGE_LIVESTOCK_ACTIONS` is exported but unused, so the advertised action list is prose only.

Low observation: no mechanism allocates the dog's capital, feed or chore cost to the protected enterprise's books. The dog is a standalone asset herd; the guarded enterprise benefits only through the risk reduction, and the cost sits on the dog's own ledger rows.

Not a defect here: the 40,000c value is legitimately a NAV asset as capital stock while the dog is held. The stage-9 auction finding (GD-10) is what converts it into a cash-realizable sale.

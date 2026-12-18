# Stage 2 — Acquisition

## Scope

Buying the flock and its guardian dogs, buying feed and sheep mineral, assigning/leasing
pasture, and housing. Checks species catalog, age/weight defaults, starter reserves,
pasture/fence gates, cash, and unique herd ids.

## Evidence matrix

| Public tool / action | Registration & availability | Handler → engine mutation | Persisted state / read | Evidence |
| --- | --- | --- | --- | --- |
| `buy_livestock` (`speciesId|species`, `head`, `housing`, `housingId`, `facilityId`, `replacesHerdId`, `daysBred`, ...) | `livestockToolEntries`; required alternative `speciesId|species` (`REQUIRED_TOOL_ARGS`); hidden until a livestock domain exists — true at opening via layer herd | `registry-livestock-sales.ts#buyLivestock` | New herd (`species`, `head`, `valueCents`, 3-day feed/water reserve, `housing`, premises, movements purchase row) or head added to the existing same-species herd; ledger livestock/inventory debit, cash credit | source-verified: `src/farmbench/tools/livestock/registry-livestock-sales.ts:1812-2402`; `src/farmbench/tools/registry.ts:495` |
| Species caps | `HERD_CAPACITY_CAPS` | buy rejects `currentHead + head > cap` with `HOUSING_CAP_EXCEEDED` (dogs: `WORKING_DOG_LIMIT_EXCEEDED`) | sheep cap 80, guardian_dog cap `WORKING_DOG_CAP` (4) | source-verified: `registry-livestock-sales.ts:1636-1645, 1870-1897` |
| Minimum batch | `HERD_MIN_CAPACITY_CAPS` | `BATCH_BELOW_MINIMUM` | sheep minimum 8 | source-verified: `registry-livestock-sales.ts:1653-1658, 1841-1853` |
| Housing capacity | `checkHousingCapacity` | `HOUSING_FULL` when assigned + incoming exceeds `capacityHead` | `HousingState.capacityHead` | source-verified: `src/farmbench/engine/housing.ts:668-685`; `registry-livestock-sales.ts:1898-1916` |
| Purchase price | catalog only | `purchase_price_cents_per_head`; sheep 25,000c, guardian dog 40,000c | caller price never read | source-verified: `src/farmbench/catalog/data/animals/animals.json` sheep/dog rows; `registry-livestock-sales.ts:1990-1996` |
| Starter reserve | 3 days | feed at nominal 30c/kg booked to inventory, water to reserve | `feedReserveKg`/`feedReserveValueCents`/`waterReserveL` | source-verified: `registry-livestock-sales.ts:1660, 1997-2014, 2166-2169` |
| Herd id uniqueness | `allocateHerdId` | next id above live ids and persisted `extendedSystems.herdIdHighWater` | `extendedSystems.herdIdHighWater`; invariant checks it is not behind live ids | source-verified: `registry-livestock-sales.ts:126-139, 2198-2200, 2362-2369`; `src/farmbench/engine/state/invariants-livestock.ts:639-658` |
| `order_input` | `inputsToolEntries` | `placeInputOrder` with catalog base price × macro/shock/standing; arrival scheduled next morning | inventory order + `input_delivery` item | source-verified: `lat.md/tool-catalog.md#Markets and logistics`; `lat.md/marketing-channels.md#Input market quote derivation` |
| `manage_pasture action=assign|status|cut` | `fieldWorkToolEntries` (order 24) | `invokeAssignPasture` / cut; `validatePastureAssignment` | `FieldState.pastureAcres`, `forageKgHa`, `lastForageCutYearIndex`; cut mints hay/silage lot at catalog price × maturity factor | source-verified: `src/farmbench/tools/registry/field-work.ts:1505-1674`; `src/farmbench/engine/housing.ts:572-604` |
| `assign_pasture` (housing group) | `housingToolEntries` | `invokeAssignPasture` | same field fields | source-verified: `src/farmbench/tools/registry/housing.ts:1027-1071, 1320-1326` |
| `lease_pasture` | `leasesToolEntries` | lease creation; requires `acres|animalUnitMonths` and a rate | lease + pasture field | source-verified: `src/farmbench/tools/registry.ts:526-534`; `lat.md/land-water.md#Leases` |
| `create_housing` / `move_herd` | `housingToolEntries` (81.3/81.4) | create facility (`pasture` kind accepted), move whole herd with capacity + fence gates | `housings[]`, `HerdState.housingId` | source-verified: `src/farmbench/tools/registry/housing.ts:258-348, 1090-1112` |

## Trace

1. **Exposed.** `buy_livestock` is the only species purchase path. `canonicalSpeciesId`
   normalizes aliases through `normalizeLivestockSpeciesId` (so `ewe`/`lamb` resolve to
   `sheep` when the alias table maps them in `calibrated-livestock.ts#SPECIES_ID_ALIASES`).
2. **Reachable.** Cash 10,000,000c at opening; 8 sheep cost 200,000c + starter reserve;
   one guardian dog 40,000c + reserve. Housing is optional for sheep because the species
   cap (80) is the default capacity.
3. **Executed.** One herd row per species: a second purchase of the same species adds
   head to the existing herd (`existingIndex` by species) instead of creating a second
   sheep herd. Unique ids come from the persisted high-water mark.
4. **Effective.** `buy_livestock` explicitly ignores caller `ageDays`, `adult`, `bred`,
   `veterinaryCleared`, etc. Sheep purchase therefore carries **no age stamp and no
   weight** (`catalogPurchaseAge`/`catalogAdult`/curve/feedlot paths all miss sheep) —
   the root of SRL-01.
5. **Observable.** The result reports `herdId`, cost, starter feed/water, housing, age
   (null for sheep), lactation, `ignoredArgs`.
6. **Settled.** Ledger debits `livestock` (and `inventory` for starter feed), credits
   `cash`, and `finance.cashCents` is re-derived from the ledger.
7. **Repeatable.** Buying again merges head; pasture assignment is reusable; the
   high-water mark prevents id reuse after a herd is removed.

## Gaps recorded at this stage

- **No age/weight seed for sheep.** `source-verified`:
  `registry-livestock-sales.ts:1949-1983` (no sheep branch) and `2201-2250` (no
  `daysSinceBirth`/`avgWeightKg`). Consequence: growth is capped at zero (SRL-01).
- **`manage_pasture action=cut` has no labour cost or work order** and can mint a hay/
  silage lot at catalog price × maturity; it is a free conversion of standing pasture
  (`source-verified`: `field-work.ts:1605-1674`). Low economic drift, recorded here.
- **Guardian yard siting on a range purchase is unsecured**, and `repair_yard` refuses
  unless the dog has confined housing or an assigned structure; the alert names the
  repair but not the required `move_herd` intermediate step
  (`source-verified`: `registry-livestock-sales.ts:2221-2230`;
  `species-husbandry.ts:493-516, 713-741`).

## Stage verdict

**Functional for the headline purchase** (sheep and guardian dogs buy, price, house and
record correctly) **but not effective for growth**: the purchase leaves the flock without
the age/weight state the rest of the husbandry tree needs.

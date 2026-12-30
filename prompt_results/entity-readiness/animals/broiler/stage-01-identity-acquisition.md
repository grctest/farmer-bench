# Stage 01 — Identity, catalog and acquisition

## Scope

The catalog ID is `broiler`, display name `Broiler`. Verify `parseAnimalCatalog` loads it, that a batch is placed in the 300–2,500-head range per `HERD_CAPACITY_CAPS`, that `broiler` is a distinct choice from `layer`, that `createLivestockSystem` instantiates a real herd with a stable ID, that acquisition debits cash at the published 400¢/head, that the placement tool is provider-visible in the livestock domain, that <300 or >2,500 is rejected with a specific code, and that cash cannot mint birds.

**Stage verdict: fully functional (source-verified).**

## Evidence matrix

| Check | Public tool/action — schema | Handler | Engine mutation / state | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| `broiler` is a closed animal id and distinct from `layer` | n/a (catalog) | `parseAnimalCatalog` | `AnimalCatalog` | `get_livestock_guide species=broiler` | n/a | `src/farmbench/catalog/animals.ts#parseAnimalCatalog`, `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` | source-verified |
| Catalog row names Broiler, 300–2,500/batch, 400¢/head | n/a | `loadAnimalCatalog` | `catalog/data/animals/animals.json` id `broiler` | `get_livestock_guide` | n/a | `src/farmbench/catalog/data/animals/animals.json` | source-verified |
| Buy tool is visible in the livestock domain, phases `M/A/E` | `buy_livestock {species: union of ANIMAL_IDS (incl. broiler), head:int>=1, housing?, housingId?, facilityId?, lactating?, lactationDay?, daysBred?}` | `buyLivestock` | appends/extends `state.livestock`, records `purchase` movement, `valueCents += 400*head` | `get_herd_status`, `get_observation` | `postLedgerEntry`: debit `livestock` 400¢/head + 3-day starter feed, credit `cash` total | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified |
| Below-minimum batch rejected with a specific code | same | `buyLivestock` | no state mutation | code `BATCH_BELOW_MINIMUM` `{speciesId, head, min:300, reason}` | none posted | `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_MIN_CAPACITY_CAPS` | source-verified |
| Over-cap batch rejected with a specific code | same | `buyLivestock` | no state mutation | code `HOUSING_CAP_EXCEEDED` `{speciesId, cap:2500, currentHead, requested}` | none posted | `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | source-verified |
| Cash cannot mint birds | same | `buyLivestock` | no state mutation when short | code `INSUFFICIENT_FUNDS` `{enablingTool:'borrow_operating_line', requiredCents, animalCostCents, starterFeedCostCents, cashCents}` | none posted | `buyLivestock` | source-verified |
| Stable herd id | n/a | `allocateHerdId` | id from high-water (`herdIdHighWater`), never reused | `herdId` in result | n/a | `src/farmbench/tools/livestock/registry-livestock-sales.ts#allocateHerdId` | source-verified |
| Day-old stock start | n/a | `buyLivestock` sets `daysSinceBirth: 0` for broiler (never purchase age) | `HerdState.daysSinceBirth = 0`; `avgWeightKg` left undefined so the tick seeds `weightAtAgeKg('broiler', 0)` | `get_herd_status` | n/a | `buyLivestock` (`curveMaturityDays = 0` for `broiler`) | source-verified |
| Livestock system instantiates and advances | `manage_livestock`, `manage_poultry`, `perform_species_chore`, ... | `createLivestockSystem` → `advanceHerdForTick` | `state.livestock` mutated each tick | `buildObservation` | per-tick | `src/farmbench/engine/livestock.ts#createLivestockSystem` | source-verified |
| Provider visibility gate | `availableToolsForState` | n/a | `buy_livestock` and `manage_poultry` have no `available` predicate (always in M/A/E); `manage_livestock` becomes available once `state.livestock.length > 0` | n/a | n/a | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |

## Trace

- **Exposed:** one `buy_livestock` registration in the `livestock` domain; schema admits `species: 'broiler'`, `head`, `housing`, `housingId`, `facilityId` (facility_id validated against the catalog, so a wrong species fails `UNKNOWN_ID`). The handler also accepts `speciesId`/`species` aliases, but the schema admits `species`.
- **Reachable:** no prerequisite and no phase lock beyond `M/A/E`; the opening farm has no livestock row for broiler, so `buy_livestock` is the entry. Cash gate uses the ledger-authoritative `finance.cashCents`.
- **Executed:** `buyLivestock` -> `postLedgerEntry` (debit `livestock`, debit `inventory` starter feed, credit `cash`) -> `state.livestock` push with `valueCents = 400*head`; the tick (`advanceHerdForTick`) then runs `updateLivestock` on it.
- **Effective:** the batch's head, value, feed/water reserve and age (`daysSinceBirth: 0`) are persisted; every downstream read uses this row. Cash debit equals `head*400 + starterFeedCost`; it cannot be driven below zero (checked before mutation).
- **Observable and recoverable:** specific codes `BATCH_BELOW_MINIMUM`, `HOUSING_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `UNKNOWN_SPECIES`, `VALIDATION_ERROR`; all return the original state. `get_herd_status` exposes the new herd.
- **Settled and durable:** the purchase posts once to the ledger; `livestock` book value matches `head*400`; it survives ticks and the year boundary.
- **Repeatable:** a second `buy_livestock` restocks the existing broiler herd (existingIndex >= 0) and adds head up to 2,500. A comma/quirk: `housingId` and `facilityId` are only checked for the species cap and the optional structure; a structure's own headroom is layered on top.

## Findings

None for this stage. (The `avgWeightKg` gap on new broiler herds affects the live-sale quote and is recorded as finding **F-05** under stage 09.)

## Regression scenarios

- **Positive:** `buy_livestock {species:'broiler', head:300}` on a funded farm -> `OK`, `valueCents` 120,000, cash debited `120,000 + 3*0.11*300*30` and a `purchase` movement recorded.
- **Negative:** `buy_livestock {species:'broiler', head:299}` -> `BATCH_BELOW_MINIMUM` and state byte-identical; `head:2501` -> `HOUSING_CAP_EXCEEDED`; an unfunded farm -> `INSUFFICIENT_FUNDS` with `animalCostCents`.

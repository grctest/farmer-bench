# Stage 1 — Identity, catalog and acquisition

## Scope

Is the `beef_cow_calf` herd one distinct catalog animal, purchasable in the
6–40-head range at 150,000¢/head, backed by a real herd record and a ledger
transfer, and rejected safely when out of range or unfunded?

## Trace

| Element | Evidence | Class |
|---|---|---|
| Catalog row | `src/farmbench/catalog/data/animals/animals.json` — `id: "beef_cow_calf"`, `name: "Beef cow-calf"`, `units: "6-40"`, `purchase_price_cents_per_head: 150000`, `products: ["beef-calf","cull-cow","manure"]`, `daily_feed_kg_per_head: 12`, `daily_water_l_per_head: 50`, `daily_manure_kg_per_head: 25` | source-verified |
| Catalog load | `src/farmbench/catalog/animals.ts#parseAnimalCatalog` validates the TypeBox schema, rejects duplicate ids, and asserts facility species references. `loadAnimalCatalog` reads that file. | source-verified |
| Distinct species | `ANIMAL_IDS` schema union lists `beef_cow_calf` separately from `dairy_cow` / `feedlot`; `speciesForLivestockProduct` maps `beef-calf` to `beef_cow_calf` only (`registry-livestock-sales.ts:~163`). Not an alias. | source-verified |
| Buy cap | `registry-livestock-sales.ts#HERD_CAPACITY_CAPS.beef_cow_calf = 40` and `#HERD_MIN_CAPACITY_CAPS.beef_cow_calf = 6`; enforced inside `#buyLivestock` before any state/cash write, returning `BATCH_BELOW_MINIMUM` / `HOUSING_CAP_EXCEEDED`. | source-verified |
| Funds guard | `#buyLivestock` computes `costCents = 150000 * head` plus a 3-day starter feed debit, returns `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` before posting. | source-verified |
| State mutation | On success `#buyLivestock` creates a real `HerdState` (id from `allocateHerdId`, `valueCents`, `healthPct`, `manureKg`, `housing`) and a `purchase` movement; it does not create a `TickSystem`. | source-verified |
| Tick system only | `src/farmbench/engine/livestock.ts#createLivestockSystem` returns a `TickSystem` (`name: 'livestock'`); it is registered in `src/farmbench/engine/systems.ts` only. | source-verified |
| Ledger posting | `#buyLivestock` calls `postLedgerEntry` (debit `livestock` + `inventory` starter feed, credit `cash`) and posts `head` only on the herd, not as an inventory lot. | source-verified |
| Exposure | `buy_livestock` is in `livestockToolEntries` (`order 81.1`, domain `livestock`, `phase: M/A/E`); `availableToolsForState` exposes the livestock-only group once `hasDomain(state,'livestock')`. | source-verified |
| Opening state | `src/farmbench/engine/scenario.ts` `LIVESTOCK` contains only a layer flock — a beef herd must be bought; there is no opening beef herd. | source-verified |

## Notes

- The buy-side cap map is duplicated from `livestock-constants.ts#HERD_HOUSING_CAPS`
  (both `beef_cow_calf: 40`) rather than imported, per the documented
  cycle-avoidance rule.
- The catalog row carries `feed: [layer-ration, hay, silage, mineral-mix]`;
  `SPECIES_RATIONS.beef_cow_calf` (stage 3) lists only `hay + mineral-mix` as
  required with `silage`/`cattle-grain` substitutes. That is a documentation
  mismatch inside the catalog row rather than a live payload, because the engine
  reads `SPECIES_RATIONS`.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed (one registry entry, correct domain/phase, schema admits args) | pass | source-verified |
| Reachable (opening state, cash, cap, enabling tools) | pass | source-verified |
| Executed (dispatcher → handler → ledger → state) | wired | source-verified |
| Effective (real herd record, no hidden state) | pass | source-verified |
| Observable / recoverable (specific rejection codes) | pass | source-verified |
| Settled / durable (ledger posts once) | wired | source-verified |
| Repeatable / economical | not probed | — |

**Stage outcome:** source-verified as implemented; runtime not re-probed.


# Stage 1 - Identity, catalog and acquisition

Probe basis: seed 1, ruleset `realism_v1`, default opening, 365-day horizon.
Runtime behavior **not re-probed** (no runtime probe authorized).

## What is claimed

The catalog id is `layer`, display name `Laying hen`, with a 1,500-head cap
(`HERD_CAPACITY_CAPS`), a 60-head `starter_head` consumed by the
provider-visible livestock guide, a real distinct species (not a
`chicken` alias), a real herd instantiated by `buyLivestock` at 350 c/head, and a
second purchase that cannot exceed the cap or mint birds without cash.

## Trace

| Element | Evidence |
| --- | --- |
| Tool / schema | `buy_livestock` in `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (order 81.1), hand-written `inputSchema` with `species` (`ANIMAL_IDS` minus `bees`), `head` (integer >= 1), optional `housing` (`confined`/`range`), `housingId`, `lactating`, `lactationDay`, `daysBred`. |
| Registration / availability | No `available` predicate and no `prerequisite`, so provider-visible in `M/A/E` even with no herd. `TOOL_REGISTRY` -> `availableToolsForState` (`src/farmbench/tools/registry.ts#availableToolsForState`); `buy_livestock` is not in `LIVESTOCK_ONLY_TOOLS`. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (line 1812). |
| Engine mutation | Species normalize via `canonicalSpeciesId` -> `normalizeLivestockSpeciesId`; cap check against `HERD_CAPACITY_CAPS` (line 1870-1897); housing structure capacity via `checkHousingCapacity`; `postLedgerEntry` (debit `livestock` + `inventory` starter feed, credit `cash`); herd head/value/reserves updated or a new herd appended with an id from `allocateHerdId` (persisted `extendedSystems.herdIdHighWater`); purchase movement appended via `appendHerdMovement`; genetics rows appended. |
| Scheduler / Night caller | None needed: synchronous tool mutation. The tick system is `src/farmbench/engine/livestock.ts#createLivestockSystem` - it is only the daily herd tick, never the purchase path. |
| Persisted state / invariants | `state.livestock[]` (`HerdState`), `state.ledger`, `state.finance.cashCents`, `state.genetics`, `extendedSystems.herdIdHighWater`; validated by `src/farmbench/engine/state/invariants.ts#assertStateInvariants` -> `assertLivestock` and `assertHousingInvariants`. |
| Observation | `get_livestock_guide` (`livestockGuide`) publishes `layerStarterHead: 60` from the catalog `starter_head` (line 54); `get_herd_status` / `buildObservation` publish herd state. |
| Ledger / NAV | Purchase: `cash` credit = `costCents + starterFeedCostCents`; herd `valueCents` = `costCents`; starter feed posted to `inventory` and to the herd `feedReserveValueCents`; NAV `livestock` bucket = herd `valueCents` (`src/farmbench/engine/scoring.ts#collectRawSums`). |
| Exact source symbols | `src/farmbench/catalog/animals.ts#parseAnimalCatalog`; `src/farmbench/catalog/data/animals/animals.json` (`layer` row); `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `#HERD_CAPACITY_CAPS`, `#HERD_MIN_CAPACITY_CAPS`, `#allocateHerdId`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`; `src/farmbench/tools/livestock/livestock.ts#livestockGuide`. |
| Evidence class | source-verified (all rows). |

## Identity facts (source-verified)

- `animals.json` `layer`: `starter_head` 60, `units` "60 starter, cap 1,500",
  `housing` "coop + range", `feed` ["layer-ration"], `products`
  ["eggs","spent-hens","manure"], `daily_feed_kg_per_head` 0.11,
  `daily_water_l_per_head` 0.25, `daily_product_units_per_head` 0.85,
  `daily_manure_kg_per_head` 0.025, `purchase_price_cents_per_head` 350.
- `parseAnimalCatalog` rejects duplicate animal ids, duplicate manure-facility
  ids and facilities naming an unknown species.
- `layer` is a first-class id, not an alias: `SPECIES_ID_ALIASES` maps
  `hen`/`layers` -> `layer` and `chicken`/`meat_chicken` -> `broiler`
  (`src/farmbench/engine/calibrated-livestock.ts`). There is no generic
  `chicken` animal that `layer` collapses into.
- `HERD_CAPACITY_CAPS.layer` = 1500 and `HERD_HOUSING_CAPS.layer` = 1500 agree;
  `divergentHerdCapacitySpecies` is the assertion surface for drift.
- The opening scenario already ships a layer herd `H-001` (60 head, age 126,
  value 48,000 c) and 2,000 kg layer-ration, so the "starter" is both an opening
  herd and a purchasable quantity.

## Evidence matrix

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | pass | one `buy_livestock` registration; provider-visible in M/A/E; no duplicate. |
| Reachable | pass | no prerequisite, no hidden state; cash 10,000,000 c covers 60 head (21,000 c + starter feed). |
| Executed | pass (source) | handler validates species/head/cap/cash and mutates herd + ledger synchronously. |
| Effective | pass (source) | head, reserves, value and cash change; cap enforced unconditionally on this path. |
| Observable / recoverable | pass | `HOUSING_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (with `enablingTool: borrow_operating_line`), `BATCH_BELOW_MINIMUM`, `UNKNOWN_SPECIES` are specific and non-destructive. |
| Settled / durable | pass (source) | one balanced posting; herd persists across ticks; id high-water persists. |
| Repeatable / economical | partial | a second purchase adds to the same herd under the cap; but the cap is not enforced on the hatchery path (see LH-01). No runtime run. |

Stage verdict: **fully functional on the purchase path**, but the stocking cap
is only enforced here, not on every head-creating path (LH-01).

## Findings touching this stage

- **LH-01 (Critical)** - species cap bypassed by `placeChicks`/`move_herd` and
  by free facility-backed housing.
- **LH-11 (Medium)** - buy-time `housingId` does not reconcile `herd.housing`
  with the facility kind.
- **LH-13 (Medium)** - `create_housing` is free and the housing guide's cost
  constants are dormant.

## Runtime status

No dispatcher call was made. The `buy_livestock` success path is asserted only
from source; a fixed-seed public-dispatcher probe would be required to claim it
runs.

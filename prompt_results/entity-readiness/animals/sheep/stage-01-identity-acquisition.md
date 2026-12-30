# Stage 01 — Identity, catalog and acquisition

Evidence class: `source-verified` (2026-12-28). Verdict: **Fully functional (source)**.

## What is expected

`sheep` is a first-class catalog animal, distinct from cattle, purchaseable in an 8–80 head flock at 25,000¢/head, debits cash, adds head and inventory, and is visible to the provider in the livestock domain.

## Evidence matrix

| Gate | Observation | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `sheep` in `ANIMAL_IDS`; `buy_livestock` registered domain `livestock`, phase `M/A/E`, no prerequisite, description enumerates `sheep` | `ANIMAL_IDS`; `livestockToolEntries` (`src/farmbench/tools/livestock/livestock.ts:128`) | source-verified |
| Exposed | `buy_livestock` schema admits `species: 'sheep'`, `head`, `housing`, `housingId` | `buy_livestock` entry (`livestock.ts` ~128–190) | source-verified |
| Reachable | Tool is available in the opening state because it is not in `LIVESTOCK_ONLY_TOOLS` and has no `available` predicate | `availableToolsForState` (`src/farmbench/tools/registry.ts:1092`) | source-verified |
| Reachable | Sub-minimum flock rejected: `head < HERD_MIN_CAPACITY_CAPS.sheep (8)` → `BATCH_BELOW_MINIMUM` | `buyLivestock` (`registry-livestock-sales.ts` ~1972) | source-verified |
| Reachable | Over-cap flock rejected: `currentHead + head > HERD_CAPACITY_CAPS.sheep (80)` → `HOUSING_CAP_EXCEEDED`, checked before the structure-capacity branch | `buyLivestock` ~2001 | source-verified |
| Reachable | Unfunded purchase rejected before mutation (`INSUFFICIENT_FUNDS`, names `borrow_operating_line`) | `buyLivestock` ~2145 | source-verified |
| Executed | `increase`/`create` herd path → `state.livestock` with stable `herd.id`, `valueCents`, `head` | `createLivestockSystem` (`src/farmbench/engine/livestock.ts:397`) | source-verified |
| Executed | Cash debit via `postLedgerEntry` (livestock asset vs cash) + 3-day starter feed/water reserve | `buyLivestock` ~2130–2260 | source-verified |
| Effective | Herd carries species, head, feed reserve, starter water, condition/health; price comes from catalog `purchase_price_cents_per_head` (25,000), not caller | `animals.json` `sheep` row; `buyLivestock` | source-verified |
| Observable | `get_herd_status` / `buildObservation` publishes the herd (`id`, `speciesId`, `head`, capacity detail) | `buildObservation` | source-verified |
| Settled | Inventory/NAV: herd `valueCents` included by `livestockNavValueCents`; `scoreFarmRun` sums livestock | `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1408`) | source-verified |
| Durable | `assertStateInvariants` runs `assertLivestock` over the flock | `src/farmbench/engine/state/invariants-livestock.ts:514` | source-verified |

## Catalog identity

`src/farmbench/catalog/data/animals/animals.json`:

| Field | Value |
|---|---|
| `id` / `name` | `sheep` / `Sheep` |
| `units` | `8-80` |
| `housing` | `pasture` |
| `feed` | `layer-ration`, `hay`, `silage`, `sheep-mineral` |
| `cycle` | `147 d gestation` |
| `products` | `lamb`, `wool`, `manure` |
| `daily_feed_kg_per_head` | `2` |
| `daily_water_l_per_head` | `5` |
| `daily_manure_kg_per_head` | `1` |
| `purchase_price_cents_per_head` | `25000` |

`parseAnimalCatalog` (`src/farmbench/catalog/animals.ts`) validates this row through `AnimalCatalogSchema`. `sheep` is a distinct literal species, not an alias of cattle (`beef_cow_calf`/`dairy_cow`/`feedlot` are separate rows and separate `ANIMAL_IDS`).

## Purchase path trace

`TOOL_REGISTRY.buy_livestock` → `buyLivestock(state, args, context)`:

1. `canonicalSpeciesId('sheep')` → `sheep` (normalize path).
2. `HERD_MIN_CAPACITY_CAPS.sheep = 8` → rejects 1–7 head before any state write.
3. `HERD_CAPACITY_CAPS.sheep = 80` compared with current flock head across all sheep herds → rejects overflow even with a large housing structure.
4. Optional `housingId` structure capacity checked with `checkHousingCapacity`.
5. Cash check against `catalog purchase_price × head + starter feed`, then `postLedgerEntry` (livestock asset debit, cash credit) and herd creation with starter feed (3 days × 2 kg/head) and starter water (3 days × 5 L/head).
6. `createLivestockSystem` supplies stable herd identity and opening state used by every later stage.

## Findings

None. (Historical claim that "1-head purchase succeeds / housing cap can be bypassed" is refuted by the live minimum-8 gate and the unconditional species cap check before the structure branch.)

## Required verification

A fixed-seed dispatcher probe buy of 8 head should succeed and post 200,000¢ + starter feed to the ledger; 7 and 81 head must fail with no state change.

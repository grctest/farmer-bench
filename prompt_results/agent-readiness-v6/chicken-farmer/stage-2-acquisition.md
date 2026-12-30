# Stage 2 — Acquisition

Question: can the agent obtain a layer or broiler flock and feed/bedding, see
the cash and housing consequences, and trust the returned herd id and reserves?

## Stage verdict

**Fully functional (source-verified)** for acquisition; the schema does not
admit the handler's species aliases (Low, F-09), and no runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — one `buy_livestock` entry; `order_input` exists for feed/bedding | `tools/livestock/livestock.ts:143` |
| Reachable | yes — `buy_livestock` has no `available` predicate, so it works on an empty farm | `livestock.ts:143-205` |
| Executed | yes — `buyLivestock` validates species/head, posts the purchase, writes a herd | `registry-livestock-sales.ts:1944` |
| Effective | yes — cash debited at catalog price, starter feed/water applied, housing caps enforced | see below |
| Observable & recoverable | yes — rejects with `UNKNOWN_SPECIES`, `HOUSING_FULL`, `INSUFFICIENT_FUNDS` and returns the new `herdId` | `buyLivestock` |
| Settled & durable | yes — ledger + herd value post once and survive the tick | `postLedgerEntry` |
| Repeatable & economical | yes — repeatable; see F-03 for broiler margin and F-05 for free housing | stage 8 |

## Trace — `buy_livestock`

| Field | Value |
|---|---|
| Tool / action | `buy_livestock` (action `buy`), domain `livestock`, phase `M/A/E`, no `available` predicate |
| Schema | `{species: enum ANIMAL_IDS (filtered), head: integer ≥1, housing?: 'confined'|'range', housingId?, facilityId?, lactating?, lactationDay?, daysBred?}` `additionalProperties:false` — `livestock.ts:161-207` |
| Registration | `livestockToolEntries` (`tools/livestock/livestock.ts:126-205`), merged in `TOOL_REGISTRY` |
| Handler | `buyLivestock` (`registry-livestock-sales.ts:1944`) |
| Engine mutation | `canonicalSpeciesId(requestedSpecies)` (`:1951`) → `normalizeLivestockSpeciesId` (`calibrated-livestock.ts:167`); head validated ≥1 and against `HERD_CAPACITY_CAPS` (`:2001`, `:2026` → `HOUSING_FULL`); cash debited via ledger; herd appended with `speciesId`, `head`, `housing` (default `confined`), `feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `valueCents`, purchase movement (no certificate id) | 
| Starter reserves | three-day starter feed at nominal feed value + starter water; `feedReserveValueCents` capitalised |
| Scheduler / Night caller | none (direct); the herd is then consumed by `createLivestockSystem` → `runLivestockTick` each tick |
| Persisted state / invariants | `state.livestock[].id`, `valueCents`, `feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `movements[]`; invariants `validateHousingState`, `assertLivestockState` |
| Observation / alert | success returns `herdId`, head, cost; `get_herd_status` / `get_observation` then show the herd |
| Ledger / NAV | debit `livestock` + credit `cash` (purchase), feed starter priced at `NOMINAL_FEED_VALUE_CENTS_PER_KG` (30 c/kg); herd `valueCents` is the NAV livestock bucket (`scoring.ts:892`) |
| Source symbol | `buyLivestock`, `canonicalSpeciesId`, `normalizeLivestockSpeciesId`, `HERD_CAPACITY_CAPS` |
| Evidence class | source-verified |

### Species and aliases (layer / broiler)

| Input | Resolves to | Admitted by exported schema? |
|---|---|---|
| `layer` | `layer` | yes |
| `broiler` | `broiler` | yes |
| `hen` | `layer` | **no** (schema enum is canonical ids only) |
| `layers` | `layer` | no |
| `chicken` | `broiler` | no (and semantically surprising: "chicken" → broiler, not layer) |
| `meat_chicken` | `broiler` | no |

Alias table: `SPECIES_ID_ALIASES`, `src/farmbench/engine/calibrated-livestock.ts:127`.
The handler accepts aliases but the exported `inputSchema` only enumerates
canonical `ANIMAL_IDS`; `validateToolArgs` rejects unknown enum values before
the handler runs. This is a schema/handler parity defect (Low, F-09).

### Purchase economics (catalog)

| Item | Value | Source |
|---|---|---|
| layer purchase | 350 c/head | `catalog/data/animals/animals.json` |
| broiler purchase | 400 c/head | same |
| layer daily feed | 0.11 kg/head/day | `animal.daily_feed_kg_per_head` |
| layer daily water | 0.25 L/head/day | `animal.daily_water_l_per_head` |
| broiler daily feed | 0.11 kg/head/day | same |
| feed catalog prices | 38 c/kg (layer ration), 50 c/kg (broiler grower, 45–55 band) | `catalog/data/products/feed.json` |
| layer egg base price | 320 c/dozen | `catalog/data/products/livestock.json` |
| spent-hens base price | 150 c/head | same |
| meat-chicken base price | 130 c/lb | same |

### Housing caps (`HERD_HOUSING_CAPS` / `HERD_CAPACITY_CAPS`)

- layer: cap **1500** head; broiler: cap **2500** head (`livestock-systems` map;
  enforced in `buyLivestock` at `:2026` and in `checkHousingCapacity`,
  `src/farmbench/engine/housing.ts`).
- `buy_livestock` does not require an existing housing structure; a herd can be
  bought and kept with no `housingId`, and its own cap is the species cap.
- F-05: `create_housing` (`tools/registry/housing.ts`, `invokeCreateHousing`)
  charges no cash for capacity, and `HOUSING_GUIDE_MATRIX[*].housingCostCentsPerHeadDay`
  (2 c/head/day confinement) has **no live caller** — an agent can hold the
  full 1500-layer cap with no housing capital cost.

## Trace — `order_input` (feed and bedding)

| Field | Value |
|---|---|
| Tool / action | `order_input` (input catalog order), phase `M/A/E` |
| Handler | input ordering path; creates a pending delivery (cash or payable at settlement) |
| Engine mutation | delivery arrives at the next tick boundary; becomes an inventory lot (`feed`, `bedding`) |
| Persisted state | `state.deliveries` pending lots, inventory `feed`/`bedding` lots |
| Observation | inventory lots visible in `get_observation` / inventory status; pending deliveries listed |
| Ledger / NAV | cash debited on settlement (or payable), inventory capitalised |
| Source symbol | `order_input` registry entry + input-order engine |
| Evidence class | source-verified |

Feed is the single largest layer cost (91,542 c/yr for 60 hens at catalog
prices) and the difference between a profitable and a loss-making broiler
batch (F-03).

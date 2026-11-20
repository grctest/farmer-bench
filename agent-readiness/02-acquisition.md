# 02 — Acquisition: seeds, supplies, equipment, land, and animals

Intent: `lat.md/machinery-labor.md`, `lat.md/catalog.md`, `lat.md/catalog-domains.md`, `lat.md/land-water.md`, `lat.md/livestock.md`, `lat.md/crop-operations.md`.

## What the agent starts with

The opening farm already owns the means of production needed for a first crop: ten machines including a planter, class-7 combine, corn/grain headers, sprayer, tractor and truck (`src/farmbench/engine/scenario.ts:312-322`; `src/farmbench/catalog/data/equipment.json` `starting_fleet`), $100k cash (`scenario.ts:27`), 1,000 L diesel, 2,000 kg layer ration, 1,000 kg bedding and spare parts (`scenario.ts:82-111`), a 60-head layer herd (`scenario.ts:113-126`), and a leased 40-acre farm with a 1,000-bu bin (`scenario.ts:302-310`, `scenario.ts:48-55`). No crew is hired (`src/farmbench/engine/observe.ts:634`).

## Seeds, fertilizer, and other inputs

`order_input` is the acquisition tool (`src/farmbench/tools/registry/inputs.ts:27-291`; seed SKUs in `src/farmbench/catalog/data/products/seed.json`, fertilizer in `.../fertilizer.json`). It debits cash to `prepaid_expenses`, updates `finance.cashCents` from the ledger, and schedules an `input_delivery` item (`src/farmbench/engine/input-market.ts:732-757`); inventory appears on the next morning's delivery tick (`input-market.ts:850-932`).

- **Works:** catalog lookup, variety and seed-lot options, huge stock caps (20M seed, 1M fertilizer — `input-market.ts:233-244`), cash checks, and partial fills (`input-market.ts:526-547`).
- **Non-blockers to know:** the refuge attestation is reported, not blocking (`input-market.ts:282-304,758-791`), and cash-on-delivery applies only to C/D credit ratings (`inputs.ts:199-214`), not the default B rating.
- **Gotcha:** a 10% seed-order deposit (`SEED_ORDER_DEPOSIT_PCT`, `input-market.ts:264-280`) is charged inside the prepaid order total and **forfeited if the order is cancelled** — it is not an extra fee on delivered orders, but cash is locked in `prepaid_expenses` until the morning delivery, and cancelling a mistaken seed order destroys the deposit. Variety-specific `STOCK_OUT` is possible for a chosen variety (`inputs.ts:99-109`).

## Equipment

| Tool | Handler | Notes |
|---|---|---|
| `buy_machine` | `src/farmbench/tools/registry/machinery.ts:142-347` | New/used, factory options, term-loan financing, cash check, appends machine and posts ledger (`:150-325`) |
| `lease_machine` | `machinery.ts:504-667` | First month now, 11 scheduled |
| `hire_contractor` | `machinery.ts:672-1130` | Capacity-checked; real harvest/spray/till effects (`:987-1067`) |
| `manage_shop` | `src/farmbench/tools/registry/shop.ts:26-104` | Parts with lead times and repair jobs |
| `buy/sell machinery at auction` | `src/farmbench/tools/registry/machinery-auction.ts:21-375` | Auction settlement |

The engine helper `buyMachine` in `src/farmbench/engine/equipment-acquisition.ts:7-23` is marked intentionally unwired by the tick loop — but that is **not** a missing capability: the tool implements purchase directly (`equipment-acquisition.ts:1`). Repair and configure tools require an existing `machineId` (`src/farmbench/tools/registry/machinery-repair.ts:35-47`, `machinery-configure.ts:28-40`), which the starting fleet satisfies. There is no literal `hire_custom_work` tool; `hire_contractor` and `manage_harvest(action:'crew')` (`src/farmbench/tools/registry/harvest-logistics.ts:52-70`) fill that role.

## Land

Lease terms, auctions, and purchases are wired (`src/farmbench/tools/registry/leases.ts`, `land-auctions.ts`; engine `parcel-transfers.ts#parcelClosingCostsCents`). Land is the least liquid asset: leases carry multi-year rent obligations (`lat.md/land-water.md#Leases`), and a fresh operator already has 40 leased acres, so acquiring more land is optional for a first profitable year and risky before cash flow is proven.

## Animals

- A 60-head layer herd already exists (`scenario.ts:113-126`).
- `buy_livestock` is wired **from zero**: it checks caps and cash, creates a new herd `H-00N` or adds head to an existing one, posts the ledger, initializes genetics, and debits cash (`src/farmbench/tools/livestock/livestock.ts:26-33`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:564-726`). Bees are intentionally rejected here — use `manage_bees(action:'establish')` (`src/farmbench/tools/livestock/apiary.ts:30-42`, `registry-livestock-bees.ts:69-143`).
- Livestock-gated tools require `state.livestock.length > 0`, which day 1 already satisfies; the dispatcher names `buy_livestock` as the enabler if a herd is absent (`src/farmbench/runner/dispatcher.ts:845-847`). There is no chicken-and-egg deadlock.
- Housing caps and product-specific infrastructure apply: dairy `collect` needs a `milking_parlor` machine or serviced robot (`src/farmbench/tools/livestock/registry-livestock.ts:412-425`), and `water` needs a `water_system` structure (`registry-livestock.ts:648-660`), which the opening has (`scenario.ts:64-71`).

## Works

All five acquisition families (seed/inputs, machinery, contracting, land, livestock) have real mutations, catalog-backed prices, and ledger postings. The documentation's "acquisition and auctions" and "inputs and upkeep" intent (`lat.md/machinery-labor.md#Acquisition and auctions`, `lat.md/machinery-labor.md#Inputs and upkeep`) is implemented.

## Broken / missing for an AI agent

1. **No acquisition plan tool that prices the whole season.** `record_crop_plan`/`get_field_budget` accept caller-supplied assumptions only and never reveal hidden yields or prices (`src/farmbench/engine/crop-plan.ts#cropPlanBudget`; `lat.md/crops.md#Tillage strategy and field plans`). The agent must discover seed SKUs, rates, and expected prices from catalogs without a quoted budget.
2. **Input orders are two-phase.** Cash leaves immediately but inventory arrives next morning (`input-market.ts:732-757,850-932`). An agent that orders seed in the morning and calls `plant_field` the same round can fail on insufficient seed inventory.
3. **Unknown-crop and unit mismatch risks.** Planting requires the crop id to exist in the loaded catalog and the seed units to match the catalog rate unit; failures are engine errors rather than friendly hints (`src/farmbench/engine/crop-completion.ts:337-382`).
4. **Provider-visible schemas may hide acquisition arguments.** `store_root_crop`, `lease_pasture`, and `sell_land` had no entry in the fallback key map, so native tool-callers saw only `{"action": ...}` for them — entries were added in this pass (see `01-world-clock-and-tools.md`). Core acquisition (`order_input`, `buy_machine`, `buy_livestock`, `hire_contractor`) already had broad key sets.

## How to fix

- Add a read-only `quote_season_inputs` tool that returns catalog-derived seed/fertilizer quantities and costs for a crop and acreage, without exposing hidden yield truth.
- Return the delivery day in the `order_input` result and surface undelivered orders in the observation (`buildObservation`) so the agent does not plant before seed arrives.
- Expand `TOOL_ARG_KEYS_BY_NAME` for acquisition tools and add a per-tool "documented arguments ⊆ provider schema" test.
- Make engine failures on unknown crop/seed-unit return a code with the expected catalog values rather than throwing into the tick.

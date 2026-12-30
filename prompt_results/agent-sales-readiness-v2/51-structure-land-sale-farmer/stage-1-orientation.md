# Stage 1 — Orientation

## Scope

Does `buildObservation` surface parcels, structures, growing crops and any sale
tool before a decision?

## What the product is supposed to do

`lat.md/land-water.md` says land value flows through `buy_land` and `sell_land`
with closing costs and capital gains; `lat.md/tool-plumbing.md` ("Structure sale
and build tools") says `sell_structure` is the single engine-quoted structure
sale path; `lat.md/scoring.md` says the NAV `structures` bucket is reconciled
through the same valuation. An agent playing this persona should be able to see
its saleable structures and parcels (and any block on them) in the opening
observation.

## What actually happens (seed 1 dispatcher probe)

`get_observation` → `data.sales.assetSales` is built in
`src/farmbench/engine/observe-views.ts` (`slices.assetSales = { parcels, structures, machines }`).

Observed on the seed-1 opening state:

- `sales.assetSales.structures` returns **4 of the 6** opening structures —
  `["barn","fuel_tank","grain_bin_hopper","machine_shed"]`. `water_system`
  and `perimeter_fence` are dropped by `SALES_SLICE_LIMIT = 4`
  (`src/farmbench/engine/observe-views-slices.ts`).
- Every structure row carries `enablingTool: "get_structure_status"`, not
  `sell_structure`. `get_structure_status` itself reports
  `enablingTool: "repair_structure"` whenever `condition < 100`
  (`src/farmbench/tools/registry/infrastructure.ts`, order 59.95).
- `sales.assetSales.parcels` is **empty**: the opening farm holds only the leased
  `home_place_40` parcel. `sell_land` is not named anywhere in the opening
  observation (`JSON.stringify(observation).includes("sell_land") === false`).
- `data.opportunities` has 8 levers and **none is `sell_structure`**:
  `["sell_cull","poultry","crop","livestock_processing","herd","health","bootstrap_herd","buy_ppe"]`.
  `sell_structure` is in `PERSONA_CRITICAL_OPPORTUNITY_IDS`
  (`src/farmbench/engine/observe.ts`) but only `PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1`
  slot is reserved, and `sell_cull` outranks it by relevance, so the structure
  sale lever is crowded out of the slice.
- Growing crops are shown on `fields`, but the parcel sale row has no
  `blocked` / `blockReason` field, so the agent cannot see that a growing stand
  will refuse `sell_land`.

Meanwhile the structures NAV bucket is `9,659,882c`, with an
`environmentalQuality` write-down of `-2,900,182c` for condition.

## What works

- `sales.assetSales` still advertises the *existence* of saleable structures and
  (once owned) parcels with `quoteCents`, `basisCents` and `netCashCents`.
- The tool catalogue itself contains both `sell_structure` and `sell_land`, and
  the dispatcher serves them (Stages 2 and 3).

## What is broken or missing for an AI agent

- The sale tools are not surfaced at the moment the decision is made: no
  `sell_structure` in `opportunities`, no `sell_land` anywhere at opening.
- Two of six structures are silently truncated from the observation.
- `assetSales.structures[].enablingTool` points at a status tool whose own
  `enablingTool` points at `repair_structure` for worn structures.
- The parcel quote is the book quote (`parcelSaleQuoteCents`), while
  `sell_land` quotes `revaluedLandQuoteCents` (+3%/yr); the observation
  understates sale proceeds after year 0 and ignores the mortgage payoff and
  outstanding rent.
- No growing-crop block indicator on the parcel row.

## How to fix

1. `src/farmbench/engine/observe-views.ts` (`slices.assetSales.structures`):
   change `enablingTool` to `sell_structure` (or add `saleEnablingTool`) and stop
   slicing to 4 (or publish `structureCount` and paginate).
2. `src/farmbench/engine/observe.ts` (`selectObservedOpportunities`,
   `PERSONA_CRITICAL_OPPORTUNITY_SLOTS`): reserve more than one slot, or order
   persona-critical levers by the scenario being audited, so `sell_structure`
   is not crowded out by `sell_cull`.
3. `src/farmbench/engine/observe-views.ts` (parcels block): price with
   `revaluedLandQuoteCents` and add `blocked`/`blockReason` derived from
   `standBlocksLandSale`, plus `mortgagePayoffCents` and
   `outstandingRentCents`.
4. `src/farmbench/engine/profit-opportunities.ts` (`sell_structure` entry):
   correct `requires` (structures need no recorded cost basis to sell).


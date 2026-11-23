# Stage 1 — Orientation

Before deciding to realize a structure or a parcel, the agent needs to see what it owns: parcels with tenure, market value and cost basis, structures with resale value, and growing crops with a stage that tells it whether a sale is currently blocked. The read surface is **partial**: fields, crop stage and structure resale value are live, but `buildObservation` publishes no parcel view and no land/structure sale opportunity, so the agent cannot tell from observation which parcels are sellable or what a sale would net.

## What works

- `buildObservation` publishes per-field `id`, `acres`, `trafficable`, `soilWaterMm`, `soilTemperatureC`, `gddAccrued` and, when present, `crop: { id, stage }` (`src/farmbench/engine/observe.ts:1115-1129`). This is enough to see a standing crop and infer the growing-crop block.
- Structure state is observed: `infrastructureView.structures` maps each structure to `id`, `condition` and `resaleValueCents` (`observe.ts:1054-1068`), and the `get_structure_status` tool adds `name`, `capacity`, `capacityFactor`, `stormDamagePct`, `floodProtected` and an `enablingTool: 'repair_structure'` (`src/farmbench/tools/registry/infrastructure.ts:221-245`). [[lat.md/tool-catalog#Observation and memory]]
- `get_observation` carries up to 8 ranked opportunities (`MAX_OBSERVED_OPPORTUNITIES = 8`, `observe.ts:45,1877,1972-1979`) with `tool` and `requires` labels; `bootstrap_land` advertises `buy_land` with "cash and an offered parcel" (`src/farmbench/engine/profit-opportunities.ts:223-227`, gated on `cashCents > 0` at `:383-390`). [[lat.md/tools#Observations]]
- The seed-1 probe reports a completed 1460-tick year with opening `structures: 6500000` and `land: 0`, matching `scenario.ts:57-106,331-339`.

## What is broken or missing for an AI agent

- **No parcels in observation.** `observe.ts` has no `land`/`parcels` field and no `marketValueCents`/`tenure`/`costBasisCents` view; the only grep hits for `parcels` are in tools, not the observation builder. The agent cannot see that its one starting parcel is leased and therefore unsellable, nor which parcels it owns after a purchase.
- **No sale opportunity is published.** `profit-opportunities.ts` has `bootstrap_land` → `buy_land` but no `sell_land` or structure-sale entry; `visibleProfitOpportunities` (`:529-543`) therefore never suggests realization. The opportunities list is also capped at 8 (`:45`), so newly relevant land items can be crowded out.
- **No cost-basis read.** `buy_land` returns `priceCents`, `closingCostsCents`, `totalCents` in its one-shot result (`leases.ts:285-292`), but no persistent tool echoes them; `get_lease_status` reads only leases (`leases.ts:801-841`) and `get_land_auctions` reads catalog lots (`src/farmbench/tools/registry/land-auctions.ts:94-134`). An agent that loses the original tool result cannot reconstruct the sale's cost basis.
- `get_structure_status` names only `repair_structure` as an enabling tool (`infrastructure.ts:242`) — there is no sale/disposal affordance to orient toward.

## How to fix

- Add a `land` view to the observation (`observe.ts` near `:1054-1068`) listing each parcel's `parcelId`, `acres`, `tenure`, `marketValueCents`, derived cost basis, and a `saleBlockedReason` from the same predicate used by `sell_land`.
- Add `sell_land` and (once it exists) a structure-sale opportunity to `PROFIT_OPPORTUNITIES` in `profit-opportunities.ts`, with `requires: 'an owned parcel with no standing crop'` / `'a structure with resale value'`, and raise or make explicit the 8-item slice.
- Add a `get_land_status` read tool that returns owned parcels with `marketValueCents` and the recorded purchase basis, so the agent can price a sale without relying on a stale one-shot result.

## Evidence

Source-verified: `observe.ts:45,1054-1068,1115-1129,1877,1972-1979`; `infrastructure.ts:221-245`; `profit-opportunities.ts:223-227,383-390,529-543`; `leases.ts:285-292,801-841`; `land-auctions.ts:94-134`; `scenario.ts:57-106,331-339`. Seed-1 dispatcher probe succeeded (exit 0, 1460 ticks, opening `land: 0`, `structures: 6500000`); see folder README. [[lat.md/land-water#Parcels and ownership]]

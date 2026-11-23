# Stage 1 — Orientation

Before selling, the agent needs to see each buyer's basis, freight, occupancy and net revenue so it can form an offer ranking without first committing to a haul. The public read surface shows buyer **ids** and delivery slots, plus a single spot price, but it exposes none of the ranking inputs; competitor elevator slots are readable yet are not the slots the ranking consumes. The agent is therefore blind to the very comparison it is supposed to make.

## What works

- `get_market_offers` returns `spotPriceCents`, `forwardPriceCents`, `buyers` (channel ids) and `deliverySlotsByBuyer` per crop from the catalog, with direct channels filtered out exactly as in ranking (`src/farmbench/tools/registry/observe.ts:1321-1356`). [[lat.md/tool-catalog#Observation and memory]]
- `get_market_prices` returns the live market state (`observe.ts:743-752`), and `manage_markets action=bid` returns a seeded noisy cash bid (`src/farmbench/tools/registry/market-rhythm.ts:55-61`). [[lat.md/events-markets#Market report rhythm]]
- `get_elevator_slots` / `get_shared_market` (`src/farmbench/tools/registry/foundation.ts:588-597`, builders at `:441-473`) and `get_competitors` (`src/farmbench/tools/registry/advanced-systems.ts:1670-1703`) publish `capacityUnits`, `bookedUnits`, `availableUnits` and NPC rows. `buildObservation` also folds `competitorArenaSummary(...).npcContractorCapacityPct` into the contractor view (`observe.ts:1160`). [[lat.md/events-markets#Supply shocks and competitors]]
- The ranked-offer array is echoed in mutation results: `haul_load` returns `rankedDestinations` with `netRevenueCents`, `basisCents`, `premiumCents`, `queueWaitHours` (`logistics.ts:464-470`), and `settle_elevator` returns price, grade, queue and ticket lines (`logistics.ts:966-1011`).

## What is broken or missing for an AI agent

- **No pre-sale ranking read.** There is no tool that calls `rankHaulDestinations` without mutating state; the only way to see the ranking is to invoke `haul_load` (which books, charges freight and creates a work order) or settle. `get_market_offers` lists buyer ids but no basis, freight, occupancy or net revenue (`observe.ts:1341-1356`). [[lat.md/tool-domains#Registry groups]]
- **No buyer view in observation.** `buildObservation` (`observe.ts:667-...`) exposes fields, herds, apiary `buyerStanding`, opportunities and contractor NPC capacity, but no elevator buyer offers; `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:16-307,526-540`) has no elevator-ranking lever. [[lat.md/tools#Observations]]
- **The occupancy the agent can read is not the occupancy that prices the offer.** `get_elevator_slots` reports `state.competitors.elevatorSlots` (`foundation.ts:454-472`), while `rankHaulDestinations` builds `queuedBu` from `bookedDeliveryBu(state, channel.id, clock.day, clock.yearIndex)` (`logistics.ts:154-159,169-185`). They are different stores, so a filled NPC slot cannot warn of a longer wait or a lower offer (F-04).
- In default runs the competitor arena is not even created: `createRun` seeds it only when `explicitConfig` or `options.competitors === true` (`src/farmbench/engine/facade.ts:90-100,142-152`), so those reads can be empty for a plain `--seed 1` season.

## How to fix

1. Add a read-only `get_elevator_offers { crop, quantityBu, moisturePct }` tool that calls `rankHaulDestinations` against a cloned state and returns each offer's gross, basis, premium, discount, drying, freight, queue wait, accepted/deferred bushels and net revenue, with `enablingTool: 'haul_load'`.
2. Add an `elevator` view to `buildObservation` (`observe.ts:667-...`) carrying the ranked offers and the competitor `elevatorSlots` **for the same destination ids**, so an agent can compare before committing.
3. Publish a `rank_haul_destinations` lever in `PROFIT_OPPORTUNITIES` (`profit-opportunities.ts:16-307`) with `requires: 'a saleable grain lot'`.

## Evidence

Source-verified: `observe.ts:743-752,1160,1321-1356`; `market-rhythm.ts:55-61`; `foundation.ts:441-473,588-597`; `advanced-systems.ts:1670-1703`; `logistics.ts:154-159,169-185,464-470`; `profit-opportunities.ts:16-307,526-540`; `facade.ts:90-100,142-152`. Runtime seeded probe unavailable (probe exited 1 with a canonical-JSON error; brief documents EIO), see folder README.

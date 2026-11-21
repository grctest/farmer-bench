# Stage 2 — Destination ranking

## Intended behavior

The persona's edge is choosing the best net haul destination. `lat.md/marketing-channels#Marketing channels#Elevator and freight` names the freight rate, queue, and buyer-comparison helpers: `PROVISIONAL_FREIGHT_CENTS_PER_KM`, `haulDistanceKm`, `rankHaulDestinations`, `selectElevatorBuyer`, `elevatorBuyerAlternatives`. `lat.md/tool-catalog#Tool catalog#Markets and logistics` groups these under markets/logistics.

## What works now

- `rankHaulDestinations` is genuinely wired into the tool layer: it builds comparable `ElevatorBuyerTerms` from the market price, catalog channels, handling profile, distance, and current booking queue, then calls `elevatorBuyerAlternatives` (`src/farmbench/tools/registry/logistics.ts:79-154`). Ranking sorts by `netRevenueCents`, then queue wait, then buyer id (`src/farmbench/engine/elevator.ts:505-510`).
- Freight is a real cash charge: `haul_load` computes `truckLoadsForBushels` × `haulDistanceKm` × `PROVISIONAL_FREIGHT_CENTS_PER_KM` and posts a balanced `marketing`/`cash` ledger entry (`src/farmbench/tools/registry/logistics.ts:337-345,394-420`; probe: 4,000 bu corn, 5 loads, 18 km, 16,650c).
- Distances and channels are non-uniform (18 km elevator, 28 coop, 42 processor, 24 feed mill; `logistics.ts:55-68`), so the ranking produces a real order (`spot_elevator` 453,340c > `coop_contract` 449,640c on the seed-1 probe).

## What is broken or missing now

- **Ranking does not reach realized price.** `sell_spot` asks only for `counterpartySalePriceCents(state, COUNTERPARTY.elevator, crop)` (`src/farmbench/tools/registry/markets.ts:203-207`) and applies the same quote for `destination: 'elevator'`, `'processor'`, and `'feed_mill'` (probe: 460c/bu in all three cases). The ranked list is returned as `data` only (`:307-313,696-702`). `settle_elevator` takes no destination argument at all and prices from the engine market quote (`src/farmbench/tools/registry/logistics.ts:567-576,801-812`). The "edge" is therefore cosmetic.
- **`selectElevatorBuyer` is dead.** It is exported through public barrels but has no live caller (`src/farmbench/engine/elevator.ts:514-528`; `src/farmbench/public/engine-markets.ts:40`, `public/engine.ts:813`). `rankHaulDestinations` calls `elevatorBuyerAlternatives` directly instead.
- **Handling fee duplication.** `ELEVATOR_HANDLING_CENTS_PER_BU` is declared in `logistics.ts:52` but `applyHaulWorkOrder` uses its own private copy in `src/farmbench/engine/crop-haul.ts:10-11,30-31`. They agree today (3c/bu) but can drift.
- **No pre-haul read path** (see stage 1): the ranking is only visible in mutation results (`haul_load`, `scheduleHaulBooking`, `sell_spot`), after the agent has already committed.

## Exact fixes

1. In `settle_elevator`, accept a `dest` argument (default `elevator`), resolve the chosen buyer via `rankHaulDestinations(...)` and use that offer's `priceCentsPerBu`/`premiumCentsPerBu`/`basisCentsPerBu` as the base price handed to `settledLotPriceCents`; post the resulting `netRevenueCents` to cash. Mirror the same base in `sell_spot` when `enforceDelivery` is true so the ranked destination determines `effectivePrice`.
2. Have `rankHaulDestinations` call `selectElevatorBuyer` for the final pick (or delete the dead helper) and import the single `ELEVATOR_HANDLING_CENTS_PER_BU` from `logistics.ts` into `crop-haul.ts` via a shared leaf module to remove the duplicate constant.
3. Add the `get_elevator_matrix` read tool from stage 1 so ranking is available before any truck rolls.

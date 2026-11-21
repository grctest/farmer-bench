# Stage 6 — Execution

## Intended behavior

The agent should convert a timing decision into a real sale: spot sales against explicitly graded lots at the engine quote, with drying, scale shrink, friction and delivery enforcement, plus forward offers and collection of what was sold. `lat.md/events-markets.md#Markets and prices` states that `sell_spot` settles the explicitly graded lot by id through `sellSpotLot`, so grade/drying/inventory math cannot split across two lots; `lat.md/marketing-channels.md#Elevator and freight` and `#Forward contracts and collections` cover freight, settlement tickets and collections. Scope guardrail: contract mechanics are not audited here except where a timing decision changes them, so this stage verifies pricing integrity, lot settlement, offer reads and collection reachability rather than the full contract tree.

## What works now

- `sell_spot` is registered in the `markets` domain, evening phase only (`src/farmbench/tools/registry/markets.ts:162-168`), so the agent must commit a timing decision before the evening close.
- Caller pricing is rejected: probe D passed `priceCents:99999` and got `INVALID_SALE: spot price is engine-controlled` (`src/farmbench/tools/registry/markets.ts:187-196`). The quote comes from `counterpartySalePriceCents`, derived from state market price and reputation (`src/farmbench/engine/market-system.ts:778-792`).
- Graded-lot settlement is real. Probe D injected a disclosed 1000 bu corn lot (grade `2`, moisture 14%), sold 100 bu by `lotId`, and observed: engine quote 472¢, effective 448¢ after grade discount, 44,800¢ gross, lot quantity 1000 → 900, and cash 9,315,407 → 9,357,694 after spread/fee/slippage friction (`spotSaleFrictionCents` at `src/farmbench/tools/registry/markets.ts:546-577`; `sellSpotLot`, `src/farmbench/engine/markets.ts:376-502`). Drying fees, moisture gates, severe-moisture rejection and scale shrink are handled in the same handler (`src/farmbench/tools/registry/markets.ts:317-361`).
- Delivery is enforced when the run opts in: a lot not at the elevator/buyer storage returns `DELIVERY_REQUIRED` unless hauled or `scheduleHaul:true`, and ranked destinations with net revenue/basis/fees are published (`src/farmbench/tools/registry/markets.ts:220-316`). Contract settlement, maintenance margin and delivery misses run in the market tick (`src/farmbench/engine/market-system.ts:183-187`).
- Forward-offer pricing is readable: `get_market_offers` publishes `forwardPriceCents` derived from the same engine spot (`src/farmbench/tools/registry/observe.ts:1339-1356`), and `sign_marketing_contract`, `price_hta`, `collect` family tools are registered in the current 401-tool registry (verified via `listTools()`).
- Probe F confirmed `schedule_delivery` writes a real `kind:'delivery'` schedule entry with quantity and due day, which the night pass later settles into a standing penalty (stage 5).

## What is broken or missing now

- No execution-level blocker was found for this persona; the sale path is functional and caller-trust-free. The caveats below are timing-relevant rather than sale-relevant:
  - PFM-09: neither supply shocks nor competitors change the quote the seller receives, so "sell into strength" has no signal beyond report days, seasonality and bid noise (`src/farmbench/engine/input-market.ts:588`, `:605`; `src/farmbench/engine/competitor-arena.ts:202-220`).
  - PFM-07: the observation does not publish the current bid or a price-path view, so the agent must spend an explicit round on `manage_markets bid` or `get_market_offers` before the evening sale (`src/farmbench/engine/observe.ts:1191-1198`).
  - Forward offers publish only spot and plain forward price; variant prices/fee bands are not in any read tool, which limits timing comparisons to the spot leg (this was also observed in the sibling `contract-derivatives-marketer-farmer` audit and re-derived here from `src/farmbench/tools/registry/observe.ts:1339-1356`).
- The injection used for probe D had to use a valid `qualityGrade` (`standard|feed|malt|food`); an arbitrary string grade throws in `assertInventorySeams` on the next tick (`src/farmbench/engine/state/invariants-foundation.ts:132-137`). This is a correct guard, not a defect, but it is a constraint an agent constructing lots indirectly should know.

## Exact fixes

1. No fix required for pricing/lot settlement. To close the timing gap, apply the stage-5 fix that lets shocks move `counterpartySalePriceCents` and the stage-1 fix that puts bid/price-path data into `buildObservation`.
2. If variant forward prices matter to this persona's replanning, add HTA/basis/min-price quote fields to `get_market_offers` alongside `forwardPriceCents` (`src/farmbench/tools/registry/observe.ts:1347-1356`), sourced from the existing engine helpers in `src/farmbench/engine/marketing-contracts.ts`.

# Markets and risks

Prices, contracts, events, supply shocks, and NPC competitors create the stochastic pressure a run must survive.

All randomness is stream-addressed, so market and event paths replay exactly. See [[simulation#Determinism]] for stream isolation and [[crops#Yield and harvest]] for what gets sold.

## Markets and prices

Prices follow seeded seasonal and noise paths, and sales settle against inventory lots.

[[src/farmbench/engine/markets.ts#createMarketState]] opens the market and [[src/farmbench/engine/markets.ts#stepMarketPrices]] advances it with [[src/farmbench/engine/markets.ts#seasonalMarketFactor]]. [[src/farmbench/engine/markets.ts#sellSpot]] and [[src/farmbench/engine/markets.ts#sellSpotLot]] price sales, while [[src/farmbench/engine/market-system.ts#createMarketSystem]] applies delivery windows and [[src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses]] penalizes misses. `sell_spot` settles the explicitly graded lot by id through `sellSpotLot`, so grade, drying, and inventory math can no longer split across two lots of the same crop.

## Contracts and futures

Forward contracts and futures positions let agents hedge, with margin and delivery consequences.

[[src/farmbench/engine/markets.ts#ForwardMarketingContract]] carries contracted quantity, price, and delivery slot, while [[src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE]] and the maintenance rate define leverage limits. [[src/farmbench/engine/market-system.ts#futuresSettlementEntries]] builds the balanced margin-release and P&L posting for both voluntary `close_position` and forced liquidation: cash returns `max(0, margin + P&L)`, losses debit marketing, and any loss beyond posted margin becomes an accounts-payable obligation, so an adverse hedge cannot throw an unbalanced-ledger error. Speciality and direct channels price differentiated sales through the same ledger.

## Events

Events are rolled, staged, revealed, and scored for response quality.

[[src/farmbench/engine/events.ts#rollEvents]] selects events and [[src/farmbench/engine/events.ts#stageForTick]] advances their lifecycle. [[src/farmbench/engine/events.ts#isEventActive]] gates effects, [[src/farmbench/engine/events.ts#scoreEventResponse]] grades responses, and [[src/farmbench/engine/events.ts#createEventSystem]] wires them into the tick. Calibrated return intervals, impact bands and opt-in extreme packs for derecho, flood, drought, heat dome, hail, late frost, early freeze and blizzard are in [[src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES]], with [[src/farmbench/engine/calibrated-weather.ts#extremeEnabled]] gating heavier scenarios. The catalog in [[src/farmbench/catalog/data/events/events.json]] is the probability authority: derecho 0.057 from the 15–20 year band, flood 0.08 from 10–15 years, severe drought 0.10 from 10 years, blizzard 0.25 from 4 years, hail 0.20, storm 0.35, wind 0.18, wildfire smoke 0.12, replant squeeze 0.12 and grid outage 0.20. Heat dome stays at 1-in-6 with a five-hot-day streak gate; every event is reachable in normal play. Compound campaigns can additionally be armed at cost through [[src/farmbench/engine/events.ts#armDisasterCampaign]] or a `disasterCampaign` run-config selection, whose retainer is charged to professional fees.

## Supply shocks and competitors

Supply shocks ration inputs and competitors occupy the same market beside the agent.

[[src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem]] runs shocks, with [[src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier]] and [[src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity]] shaping availability. [[src/farmbench/engine/competitor-arena.ts#createCompetitorSystem]] advances NPC farms, and [[src/farmbench/engine/competitor-arena.ts#competitorJitter]] keeps them deterministic.

## Event magnitude and breadth

Event severity maps to bounded magnitude, stock-out impact, and loss estimates.

[[src/farmbench/engine/events-breadth.ts#eventMagnitude]] scales severity and [[src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDE_CEILING]] caps it. [[src/farmbench/engine/events-breadth.ts#stockOutImpact]] and [[src/farmbench/engine/events-breadth.ts#eventLossCents]] quantify damage, while [[src/farmbench/engine/events-breadth.ts#summarizeEventBreadth]] reports breadth.

## Market report rhythm

Scheduled report days add timed information risk to the existing continuous price path.

[[src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS]] publishes report days, affected products and volatility bands; [[src/farmbench/engine/market-rhythm.ts#reportStepBps]] draws a bounded step on the isolated `markets.report` stream, and [[src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight]] applies each due report once to the existing market prices. [[src/farmbench/engine/market-rhythm.ts#cashBidCents]] gives a noisy daily bid and [[src/farmbench/engine/market-rhythm.ts#weightClassAdvice]] covers live-animal weight classes. Tools are [[src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries]] (`manage_markets`).

# Stage 5 — Timing

## Intended behavior

The agent should be able to sell into strength using report-day price steps, the seasonal price shape, noisy cash bids, disciplined delivery windows, and competitor/shock context. `lat.md/events-markets.md#Market report rhythm` specifies `[[src/farmbench/engine/market-rhythm.ts#reportStepBps]]` drawing a bounded step on an isolated stream and `advanceMarketRhythmNight` applying each due report once; `lat.md/events-markets.md#Markets and prices` specifies `stepMarketPrices`/`seasonalMarketFactor` and `[[src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses]]`; `lat.md/events-markets.md#Supply shocks and competitors` specifies shocks and NPCs as market pressure.

## What works now

- Report steps are real and seed-addressed. `reportStepBps` draws from stream `markets.report` and clamps to the published band (`src/farmbench/engine/market-rhythm.ts:54-63`). Probe C computed seed-1 steps: planting_intentions (90) −30 bps, crop_progress (190) −34 bps, supply_demand (250) −91 bps, livestock_on_feed (210) −83 bps.
- `advanceMarketRhythmNight` applies each due report exactly once (`appliedReports` guarded by `id@year`), rewrites `state.market.pricesCents`, and emits a `MARKET_REPORT` notice (`src/farmbench/engine/market-rhythm.ts:78-129`). Probe C advanced to days 91/191/251 and saw `appliedReports` grow to `planting_intentions@0`, `crop_progress@0`, `livestock_on_feed@0`, `supply_demand@0`, with four matching notices and changed prices.
- The night call is wired: `createFinanceSystem` invokes `advanceMarketRhythmNight` in the night pass (`src/farmbench/engine/finance-system.ts:54`, `:121`), and `createSession` auto-enables the seam (`src/farmbench/runner/dispatcher.ts:366-377`).
- Continuous pricing and seasonality are live: `stepMarketPrices` advances only on the evening close, mean-reverts a common and crop-specific shock around the seasonal target (`src/farmbench/engine/markets.ts:253-322`), and a `price_spike` event multiplies the new close by 1.15 (`src/farmbench/engine/market-system.ts:129-156`). Probe D saw corn move 460 → 470 → 474 across days 1 → 89 → 91.
- The cash bid is a separate noisy read on the same cadence (`src/farmbench/engine/market-rhythm.ts:131-147`), so an agent can compare bid to quote before selling.
- Delivery-window discipline mutates real state: a missed `delivery` schedule entry lowers buyer standing by the published delta, emits `DELIVERY_WINDOW_MISSED`, and is removed so the penalty charges once (`src/farmbench/engine/market-system.ts:537-594`, applied from `:186`). Probe F booked a 100 bu elevator delivery for day 2, advanced past it, and observed standing 70 → 64, one notice, and the booking removed.
- Shocks and competitors are observable through `get_supply_shocks` (`src/farmbench/tools/registry/advanced-systems.ts:212`) and `get_competitors` (`:1680`), with deterministic jitter (`src/farmbench/engine/competitor-arena.ts:35`, `:134`).

## What is broken or missing now

- **PFM-05 — the day-210 report is a notice-only step.** It targets `cattle`/`hog` (`src/farmbench/engine/market-rhythm.ts:26`) but those keys do not exist in `state.market.pricesCents` (`src/farmbench/engine/markets.ts:116-182`), so the price loop skips them (`:99-103`). The applied marker and notice make it look informative while no sale-relevant price moves.
- **PFM-09 — shocks and competitors do not move the crop sale price.** `supplyShockPriceMultiplier` is consumed only by input orders (`src/farmbench/engine/input-market.ts:588`, `:605`), and `rationedSupplyQuantity` likewise (`:588`); the competitor system reports `npcLabourCrew` and `npcContractorCapacityPct` (`src/farmbench/engine/competitor-arena.ts:202-220`), not a price or a competing-sale pressure. A grain seller reading shock/competitor context cannot translate it into a better sale day — it changes input cost and contractor availability, not the bid it receives.
- Report alerts are only emitted within seven days and at low severity (`src/farmbench/engine/market-rhythm.ts:165-187`), so timing guidance arrives late relative to a 365-day plan.
- `manage_markets` is phase-gated to M/A/E (`src/farmbench/tools/registry/market-rhythm.ts:27`); a reflection-phase probe call returned `PHASE_NOT_ALLOWED` (probe C). This is correct gating but costs rounds if the agent does not batch its reads before `end_phase`.

## Exact fixes

1. Give the day-210 report a price subject or remove it from the published crop calendar, as described in `stage-1-orientation.md` fix 3 (`src/farmbench/engine/market-rhythm.ts:26`, `:85-103`).
2. Feed `supplyShockPriceMultiplier` into the crop-sale quote path used by `sell_spot` (e.g. an applied shock factor in `counterpartySalePriceCents`, `src/farmbench/engine/market-system.ts:778-792`) so a supply shock creates a visible, exploitable sale-price move; alternatively rename the read tool's framing to "input-cost and contractor context" so the agent does not expect a price signal.
3. Widen `marketRhythmAlerts` to a 14-day horizon and raise a report-day alert to medium severity when the crop the agent holds is affected (`src/farmbench/engine/market-rhythm.ts:165-187`), surfacing it through `buildObservation` (`src/farmbench/engine/observe.ts:937`).

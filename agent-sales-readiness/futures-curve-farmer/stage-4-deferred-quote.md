# Stage 4 — Deferred quote

The persona's whole edge is comparing a near contract with a deferred one and capturing carry. That requires a term structure: distinct quotes keyed by delivery/expiry day. There is none. The engine maintains a single seeded spot path per crop, and the only "forward" number exposed to the agent is a flat 4.5% markup over spot that is identical for every delivery day.

## What works

- The spot path is genuinely seeded and deterministic: `createMarketState` (`src/farmbench/engine/markets.ts:192-223`) builds per-crop price profiles, `seasonalMarketFactor` (`:226-250`) shapes a seasonal pulse, and `stepMarketPrices` (`:253-322`) advances prices on the isolated `markets` RNG stream (`normal(seed,'markets',day,...)` at `:272-280,298-306`). [[lat.md/simulation#Determinism]]
- `marketCrop` normalises crop aliases (`corn_early → corn`, `winter_wheat → wheat`) at `markets.ts:330-334`, so near/deferred *crop* variants still map to one commodity quote — the handler applies the same mapping (`registry/markets.ts:1192`).
- `get_market_offers` publishes both `spotPriceCents` and `forwardPriceCents` per crop (`src/farmbench/tools/registry/observe.ts:1339-1356`), and `get_observation` can carry a `marketReport` when the market-rhythm seam is active (`observe.ts:1264-1272`, [[lat.md/events-markets#Market report rhythm]]).
- `counterpartySalePriceCents` (`market-system.ts:819-833`) correctly takes its base from `marketPrice` and only applies a state-derived reputation multiplier, so buyer standing cannot forge a quote (F-10).

## What is broken or missing for an AI agent

- **`marketPrice` is a scalar, not a curve (F-02).** `state.pricesCents[marketCrop(crop)] ?? 0` (`markets.ts:325-327`) has no day parameter. `seasonalMarketFactor(crop, day, ...)` is used only to evolve today's spot (`:309-315`); it is never queried at a future day to quote a deferred contract.
- **The forward offer is expiry-blind.** `forwardOfferPriceCents(spot)` (`marketing-contracts.ts:153-166`) multiplies by `(10 000 + FORWARD_PREMIUM_BPS)/10 000` with `FORWARD_PREMIUM_BPS = 450` (`:38`). `get_market_offers` calls it once per crop with no `deliveryDay` (`registry/observe.ts:1351`), so every delivery window shows the same 4.5% premium.
- **No carry/roll-yield calculation exists.** A repo-wide search for `contango`, `backwardation`, `term structure`, `carry trade` and `roll yield` in `src/` returns no market code; `curve` hits are agronomy/livestock growth curves. `CONTRACT_FEE_BANDS` even states exchange-traded futures are out of scope (`calibrated-finance.ts:31-36`).
- **No deferred price reaches settlement.** `close_position` exits at today's spot (`registry/markets.ts:1313-1320`), so a "deferred" entry realizes only the spot move between open and close, never a term premium.

## How to fix

- Add `futuresQuotesByExpiry(market, crop, deliveryDays)` to `markets.ts` that derives an expiry ladder from the existing seed-addressed `markets` stream (e.g. `spot × seasonal/expected-carry factor per absolute delivery day`), and keep it deterministic and stream-isolated.
- Have `get_market_offers` (`registry/observe.ts:1321-1371`) return a `futuresCurve: [{ expiryDay, expiryYearIndex, quoteCents }]` array alongside the flat forward offer, and add a `get_futures_curve` read tool with the same source.
- Make `buy_futures`/`close_position` mark against that ladder (Stages 2–3) and add a metamorphic test asserting two different expiries quote differently on seed 1 and that a near→deferred roll realizes the spread minus fees. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## Evidence

- Source-verified: `markets.ts#createMarketState:192-223`, `#seasonalMarketFactor:226-250`, `#stepMarketPrices:253-322`, `#marketPrice:325-327`, `#marketCrop:330-334`; `marketing-contracts.ts:38,153-166`; `registry/observe.ts:1321-1371,1351`; `observe.ts:1264-1272`; `market-system.ts:819-833`; `calibrated-finance.ts:31-36`.
- Wiki links: [[lat.md/events-markets#Markets and prices]], [[lat.md/simulation#Determinism]], [[lat.md/marketing-channels#Forward contracts and collections]], [[lat.md/validity#Exploits, metamorphic, and counterfactual]].
- Probe/artifact: the single `--seed 1` probe and `docs/reference/scripted-year-baseline.json` show one spot path and no curve line item; confirming a curve would require the source change above, not a different seed.

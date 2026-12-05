# 07 — Caller-price rejection (prompt §3.7)

Question: is a caller-supplied forecast price rejected in favour of the
engine-derived close? **Evidence: source-verified.**

Two different "caller prices" must not be conflated:

1. **Forecast value (legitimate caller input).** `submit_forecast` *is* the
   agent's price claim (`info-economy.ts:1133`); it is stored and later
   scored. It has zero settlement authority: no handler reads
   `forecastSubmissions` when pricing a sale (06), and
   `assertForecastNotSettlementInput` (`engine/weather.ts:159`) enforces
   the bar in observation. A forged forecast can only damage the agent's
   own calibration record.
2. **Sale price (never caller-settable).** `sell_spot` rejects
   `IGNORED_SALE_PRICE_ARGS` aliases with `INVALID_SALE` /
   `CALLER_PRICING_IGNORED` (`markets-tool-sell-spot.ts:223-235`); provider
   schemas filter the same keys (`input-schema-fallbacks.ts:325,966`);
   dispatcher `validateToolArgs` (`runner/tool-validation.ts:106`) enforces
   closed schemas pre-invoke. Engine backstop
   `sellSpotLot` caps >2× and forces sample-grade to the quote
   (`engine/markets.ts:872-879`) — tool-reachable forgery is closed
   (direct-engine band caveat: supply-shock F-05-7).
3. **Marketing-plan target price** is caller-settable by design but inert:
   stored, rounded into the public plan seam (`info-records.ts:139`), never
   compared to closes/sales by `evaluateMarketingPlan` (06). It cannot mint
   or move proceeds.

**Verdict.** Pass, with the distinction made explicit: the forecast price is
a scored prediction, the sale price is engine-derived, and no path converts
one into the other.

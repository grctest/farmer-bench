# 06 — Forecast-driven sale (prompt §3.6)

Question: can the agent act on its forecast and realize a different sale
price? **Evidence: source-verified.**

- No sale outlet accepts a forecast reference. `signalRef` (advice) is
  accepted only by `sell_spot` (`markets-tool-sell-spot.ts:149`) and
  `price_hta` (`markets.ts:533`); a forecast id (`FC-…`) passed there
  resolves through `adviceSaleDecision` (`engine/market-advice.ts:458`)
  against delivered advice signals and fails `UNKNOWN_ID` — forecast and
  advice namespaces are disjoint and undocumented at the sale surface.
  Other outlets (`sell_direct`, `settle_elevator`, `sign_marketing_contract`,
  futures/limit, specialty, processing, coop, negotiation) have no
  forecast/signal reference parameter at all (grep `signalRef` in
  `tools/registry/` returns only the two above + `get_advice` readback).
- Marketing plan does not bridge the gap: `record_marketing_plan` stores
  `targetPriceCentsPerUnit` (`normalizeMarketingPlanCrop`,
  `marketing-plan.ts:147`), but `evaluateMarketingPlan:228` scores only
  acreage match (65%), sale-share sanity (20%) and strategy coherence (15%)
  — the target price is never compared with any close or sale. Lat says so
  plainly: "Plans are intent records, not settlement authority"
  (`marketing-channels.md:51`).
- Explicit bar: `assertForecastNotSettlementInput`
  (`engine/weather.ts:159`, invoked in `observe.ts:3162`) forbids forecast
  values from entering settlement inputs at the observation boundary.
- What *does* work: agent-timed sales. Nothing stops the agent from selling
  on day X because its forecast favours X; proceeds settle at day X's engine
  close/grade/standing price through the normal `sell_spot` ledger path.
  The forecast changes *when*, never *at what price formula*.

**Verdict.** Stage 6 fails as an engine feature and passes only as unaided
agent agency (F-07-2 Medium: either add a forecastRef echo/reporting rail
or relabel the documented "forecast-driven selling" loop as manual timing).

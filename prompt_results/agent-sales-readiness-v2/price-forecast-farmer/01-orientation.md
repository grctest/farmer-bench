# 01 — Orientation (prompt §3.1)

Question: can the agent see the forecast submission tools and any published
intervals before planning a sale? **Evidence: source-verified.**

- Registry: `submit_forecast` + `get_forecast_calibration` in
  `tools/registry/info-economy.ts:1067,1229` (spread into
  `tools/registry.ts` via info-economy entries); `set_marketing_plan`/
  `get_marketing_plan` aliases in `tools/registry/info-value.ts:66-75`;
  `get_value_of_information` at `info-value.ts:77`. All `phase:'*'`.
- Discovery: `informationNetworkSnapshot` (`info-economy.ts:133`) publishes
  `forecastSubmissions` count + catalogues in observation-adjacent reads;
  `V6` observation forecast view (`engine/observe.ts:613-619`) publishes
  subjects/count/resolved/spread + `enablingTool:'get_forecast_calibration'`;
  marketing slice (`engine/observe-views.ts:1461-1479`) lists recent
  forecasts with `enablingTool:'sell_spot'` — but that slice is built from
  the legacy `state.forecasts` seam (`toForecastRecordState`,
  `info-records.ts:148`), which **drops p10/p90** (03) and collapses topic
  to price/weather. The full submission (with interval) is only in
  `extendedSystems.infoNetwork.forecastSubmissions`, visible via tool
  results/`get_value_of_information` calibration, not in the observation
  slice.
- Intervals pre-sale: none are *published by the engine* — intervals are
  agent-authored (`p10`/`p90` args, `info-economy.ts:1139-1160`). The engine
  offers no reference interval (e.g. from `seasonalMarketFactor` bands); the
  agent invents width. That is the documented design ("agent-authored
  forecast"), but an agent with no prior sees no suggested calibration.

**Works.** Tools are registered, phase-free, and discoverable; calibration
entry points are named from observation.
**Gaps.** Observation slice loses intervals (F-07-4); no engine-published
reference interval to anchor p10/p90 (Info, design).

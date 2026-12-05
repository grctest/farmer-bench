# 08 — Settlement and evidence (prompt §3.8)

Question: does a fixed-seed 365-day year show the forecast-driven difference
landing in cash, receivables, NAV or buyer standing, or is the forecast
cosmetic? **Evidence: source-verified chains; no 365-day probe run
(operator override).**

- Direct landing: **none.** `submit_forecast` posts no ledger entry, moves
  no standing, writes only `forecastSubmissions`/`state.forecasts` records
  (`info-economy.ts:1186-1207`). Calibration reads are pure
  (`get_forecast_calibration` returns `state` unchanged `:1250`;
  `get_value_of_information` likewise `info-value.ts:119`).
- Indirect landing (timing): if the agent sells on a forecast-favoured day,
  `sellSpotLot` posts cash/`crop_sales` (`engine/markets.ts:928`),
  `recordBuyerSale` moves buyer standing, and NAV reflects the day's close —
  indistinguishable in the ledger from a forecast-free sale. No memo/result
  field names the forecast that motivated the timing (contrast advice-led
  sales, whose memo echoes `signal=… value=…±…`,
  `engine/market-advice.ts:484`).
- Evidence quality caveat: even the *scorekeeping* landing is against the
  replayed close (05/F-07-1), so a 365-day run's calibration report can
  certify forecast skill against closes the agent never traded at.
- Historical context only: `README.md:3` scripted baseline (seeds 1–3
  negative) exercises no forecast flow and attributes nothing to forecasts.

**Verdict.** Forecast = measurement cosmetic at settlement, real as
scorekeeping (with the replay caveat). Economic edge exists only through
agent timing discipline, which the engine neither measures against realized
sale prices nor rewards. Filed F-07-1 (High, replay divergence),
F-07-2 (Medium, no forecast→sale reporting rail).

# Stage 1 — Orientation

**Question:** can the agent see weather forecast, sale-ready animals, processor pickup schedule and channel terms?

**Design intent:** `lat.md/weather.md#Forecasts` publishes `forecastWeather`/`forecastWeatherWithConfidence` with p10/p50/p90 bands; `lat.md/marketing-channels.md` describes channel terms; `lat.md/events-markets.md#Events` stages hazards.

**Source-verified surfaces (no runtime probe run):**
- `src/farmbench/engine/weather.ts#forecastWeather`, `#forecastWeatherWithConfidence` produce horizon 0–7 day outlooks keyed to seeded truth (`lat.md/weather.md:17`); observation surfaces a `weather`/forecast view (`observe-views.ts:2102-2124` today weather, `observe-alerts.ts:1772` forecast).
- Sale-ready inventory and animal lots: `get_inventory` / `get_herd_status` (`tool-catalog.md#Observation and memory`).
- Processing bookings live in `state.scheduled` items with `kind === 'processing'`, `dueDay`, `dueYearIndex`, `amountCents` (`livestock.ts:616-668`); `sell_product` with `channel: 'processor'` stamps the scheduled pickup day in its result (`registry-livestock-sales.ts:1292-1303`, `:423-425`).
- Channel terms: `buyerStanding` / `channelCapLb` in `apiary-quality.ts` for honey; processor welfare floor `PROCESSOR_WELFARE_MINIMUM = 50` (`livestock-health.ts:289`).

**Assessment:** Inputs exist separately (weather forecast, schedule, channel), but there is **no composed "pickup risk" view** tying the next due pickup to forecast rain/heat. The agent must compute the risk from raw weather itself. See stage 6.

**Fix:** publish `pickupRiskForNextDueDay(state)` in the observation using the same `precipMm`/`tMaxC` thresholds as `processorPickupOutcome`.

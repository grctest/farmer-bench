# Stage 12 - Profit and repeatability

**Gate (Repeatable and economical):** reconcile the 2,000¢ fee against an avoided weather loss in a fixed-seed season across all three sources; a second subscription period works with fresh advice and a new freshness clock. Report technical support and economic viability separately.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Per-visit and annual price published | `paid_weather_service` 2,000¢/visit (`src/farmbench/engine/info-network.ts:123-131`); `weather_premium` 18,000¢/365 days (`src/farmbench/engine/info-subscriptions.ts:47-58`); lever label "18,000¢/year, 2,000¢/visit" (`src/farmbench/engine/profit-opportunities.ts:398-402`) | source-verified |
| Free point forecast covers 7 days | `get_weather_forecast` returns point forecasts with coarse free bands at zero cost (`src/farmbench/tools/registry/observe.ts:497-589`); premium only unlocks the detailed 80% band (`:544-551`, `:584`) | source-verified |
| Free engine frost gate already avoids frost loss | `harvest_field` gates frost from seeded weather without buying advice (`src/farmbench/tools/registry-work-order-harvest.ts:506-570`) | source-verified |
| Free work-window lightning gate already avoids storm work | `workWindowGateForOrder` refuses on cached lightning/smoke/trafficability independently of advice (`src/farmbench/tools/registry-work-orders.ts:1058-1074`; `src/farmbench/engine/work-windows.ts:304-329`) | source-verified |
| Free advice sources ground the same weather truth | `weatherAdviceGround` is source-independent; `extension_bulletin` (0.78) and `neighbour_coffee` (0.55) return the same seeded truth at 0¢ with more noise (`info-advice.ts:104-153`, `:513-603`) | source-verified |
| Second period is technically supported | `subscribe` allows re-subscription after inclusive expiry via `pruneExpiredSubscriptions` + `hasActiveSubscription` (`info-economy.ts:511-527`; `info-state.ts#infoNotExpired`); a new read gets a new `adviceRequestKey` and new `expiresAt` (`info-advice.ts:473-487`, `:614`) | source-verified |
| Technical repeatability | 0 lag / 0 hours, idempotent per day, dispatcher cache, bounded 24-key ring (stage 5); no capacity dependency | source-verified |
| **Economic value not established** | Source can show the fee and the free substitutes, but cannot show that 2,000¢ buys a net avoided loss; no fixed-seed 365-day run was executed, and a scripted reference or single seed cannot prove entity profitability | not re-probed |

## Trace

- **Public tool/action and exact schema:** `get_advice`, `get_weather_forecast`, `subscribe`, `get_subscriptions`, `get_profit_levers`.
- **Registration/availability predicate:** as stages 1/3/5.
- **Handler:** purchase and subscription handlers; no profitability calculator exists for the entity beyond `profit-opportunities.ts` disclosure.
- **Engine mutation:** fee/subscription posting; no direct yield/loss effect.
- **Scheduler/Night caller:** signal delivery at Night; weather-loss settlement is elsewhere in agronomy/harvest.
- **Persisted state and invariants:** freshness clock resets on re-purchase; no paid-service-specific NAV bucket.
- **Observation/alert:** profit lever advertises both prices; no measured value-of-information readout for the paid weather service specifically (`infoValueToolEntries` scores interval coverage generically, `lat.md/information-programs.md:17`, committed-artifact).
- **Ledger/NAV settlement:** 2,000¢/visit and 18,000¢/year reduce cash/NAV once each.
- **Exact source symbols:** `PUBLISHED_ADVICE_SOURCES`, `SUBSCRIPTION_CATALOG`, `get_weather_forecast`, `harvest_field` frost gate, `workWindowGateForOrder`, `visibleProfitOpportunities`.
- **Evidence class:** source-verified for prices and free substitutes; economic outcome not re-probed.

## Assessment

**Not verifiable at runtime; economic viability not established.** Technically the service is repeatable — a second subscription period and a fresh freshness clock are supported. Economically, source-first comparison shows the paid service is dominated on the two headline weather decisions (frost and storm) by free engine gates and a free forecast, with only a cosmetic band improvement and a possible false frost block as the paid delta. No fixed-seed season was run, so no profitability claim is made. See PW-H4.

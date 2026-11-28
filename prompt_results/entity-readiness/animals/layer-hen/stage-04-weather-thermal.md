# Stage 4 — Weather and thermal conditions

Verdict: works. Evidence: source-verified.

Daily `tMaxC`/humidity reach `heatIntakeFactor` at `livestock-tick.ts:236-237`, which cuts intake above 32 °C and applies a further 0.1 penalty when `waterAvailable === false` (`livestock-ration.ts:800-842`). The reduced intake flows to egg output through `livestock-tick-helpers.ts:549-557` and `layerProductionFactor`; mortality density/risk is in `settleMortality`.

Forward-looking alert: `observe-alerts.ts:1164-1186` emits `herd:heat_window:<herd>:<day+1>` for layers with the forecast tMax, the 32 °C threshold and an enabling tool `manage_livestock action:microclimate/shelter` or water action. `buildObservation` also publishes `heatDome` state (`observe-views.ts:1469-1532`).

Seasonality: `layerFeedIndex` (feed supply) and `layerProductionFactor` (photoperiod/molt) are real tick state, not cosmetic text. Finding L-F5 covers the missing days-to-molt forecast.

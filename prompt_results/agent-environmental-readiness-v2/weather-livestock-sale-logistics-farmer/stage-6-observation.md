# Stage 6 — Observation

**Question:** do pickup risk and discount signals surface *before* the sale is committed?

**Source-verified findings:**
- `src/farmbench/engine/observe.ts:913` declares `processorPickupRisk?: string` on the herd view built by `buildObservation` (`:2280-2286` → `observe-views.ts#buildObservationContext/#buildObservationTail`).
- `src/farmbench/engine/observe-views.ts` does **not** populate `processorPickupRisk` — the only population site in the repo is `src/farmbench/tools/registry/foundation.ts:497`, which implements **`get_herd_status`** (`:112`) and derives the field from `herd.pickupMisses >= 2 ? 'high' : 'low'`.
- `pickupMisses` is incremented only *after* a miss (`livestock.ts:611,645`) and persisted on `HerdState` (`state/herd-state.ts:178`); it is a historical count, not a forecast. So even `get_herd_status` cannot warn about tomorrow's weather.
- The only forward signal is generic weather forecast data (`weather.ts#forecastWeather`), which the agent must map to the 8/28 mm and 32/35 °C thresholds itself.
- After a miss, `observe-alerts.ts:2272` maps `PROCESSOR_PICKUP_MISSED` → `sell_product`, which is reactive.

**Assessment (HIGH):** No tool or observation publishes a forward-looking `pickupRisk` tied to the next due pickup and forecast rain/heat. The typed field is populated by a different tool from the one that declares it, and even there it is backward-looking. This is the main agentic-readiness gap for this lens.

**Fix:** (1) populate `processorPickupRisk` in `observe-views.ts` from `processorPickupOutcome`-equivalent thresholds applied to `forecastWeather(targetDay = next processing due day)`; (2) rename the `foundation.ts` field to `pickupMissHistoryBand` to stop the two tools disagreeing.

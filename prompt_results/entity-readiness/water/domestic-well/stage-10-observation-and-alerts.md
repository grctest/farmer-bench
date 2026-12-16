# Stage 10 — Observation and alerts (domestic well)

Verdict: **Partially functional** [source-verified].

- `get_water_status` publishes rights, limits, remaining volume, well capacity and window advice; `irrigationWindowAdvice` publishes current weight and peak stages; `fieldWaterBudgetView` publishes per-field rights/used/drought advice; winterisation and burst alerts reach the observation; `buildObservation` is bounded.
- **Gap WATER-D (Medium, prompt WRA-01)**: right expiry and acres are not surfaced in the budget view before they bite (expiry returns `undefined` from `ensureFieldWater`), so a right can lapse without a visible deadline.
- Trace: `water-rights.ts#fieldWaterBudgetView` (2091), `#irrigationWindowAdvice` (880), `observe-alerts.ts`.

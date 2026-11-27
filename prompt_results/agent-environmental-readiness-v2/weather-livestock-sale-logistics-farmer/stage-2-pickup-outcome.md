# Stage 2 — Pickup outcome

**Question:** does weather actually drive missed processor pickups?

**Design intent:** `lat.md/events-markets.md#Events` and `lat.md/weather.md` make rain/heat the exogenous pressure; `lat.md/community-welfare.md#Counterparty reputation` notes processor standing gates admission.

**Source-verified chain:**
- `src/farmbench/engine/livestock.ts:381-386` resolves `runWx = weatherForRunDay({seed, climate, yearIndex, day})`; at Night `:613` passes `{precipMm: runWx.precipMm, tMaxC: runWx.tMaxC}` into `processorPickupOutcome` for each due `kind: 'processing'` item (`:616-643`).
- `src/farmbench/engine/livestock-health.ts#processorPickupOutcome` (`:292-358`):
  - `precipExcess = max(0, (precipMm-8)/20)`, `heatExcess = max(0, (tMaxC-32)/8)`, `weatherSeverity = min(1, max(...))`.
  - `missProbability = 0.03 + (welfare<50 ? 0.04 : 0) + severity×0.25`; forced at `precipMm >= 28 || tMaxC >= 35` → `missProbability = 1`.
  - Seeded `uniform(seed,'livestock',day,rngPhaseCoordinate(year,phase,'processing_pickup',itemId),0)` decides; returns `{missed, reason: OK|WELFARE_REFUSAL|WEATHER|CAPACITY, penaltyPct, weatherSeverity}`.
- `:344-355` — penalty 15% for welfare refusal, otherwise `10 + round(severity×10)%`; reason precedence welfare > weather > capacity.

**Assessment:** Fully live, seeded, and weather-driven — heavy rain and extreme heat truly force a miss, not just a notice. The source-derived thresholds are 8 mm onset / 28 mm forced and 32 °C onset / 35 °C forced, so mild rain only nudges probability.

**No runtime probe was executed**; probabilities are read from source, not sampled.

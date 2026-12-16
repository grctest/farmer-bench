# Stage 2 — Trigger

Question: does the seeded draw add the published maximum and minimum uplift only on eligible summer days?

## What works

- **source-verified** `heatSpikeUpliftC(seed, day)` is the single draw: active only when the weather month is 6–8 and `bernoulli(HEAT_SPIKE_PROBABILITY, seed, 'weather', day, 'heat-spike', 0)`; the uplift is `MIN + (MAX − MIN) × uniform(seed,'weather',day,'heat-spike',1)` (5–9 °C).
- **source-verified** both regime appliers use it (`applyClimateRegime` at 1435-1437: `tMaxC += spike; tMinC += spike × 0.4`; and the other applier at 1974-1976), and the comment states it is the single owner so chaining cannot double-apply.
- **source-verified** the draw is on the isolated `weather` stream keyed by day, so it is deterministic and does not perturb other streams.

## Gaps

- **source-verified** `HEAT_SPIKE_PROBABILITY` is a constant 0.05 regardless of the climate regime, so a drought or heat regime does not raise the spike probability (the prompt's regime-blind caveat confirmed).
- `heatSpikeUpliftC` is private (no export), so tests and readouts cannot call it; the published band is a duplicate.
- The uplift is applied to the daily record, not to a specific field's microclimate, so every field sees the same spike.

## Fix

- Multiply the probability by a regime factor (e.g. from `climateRegimeForYear`) and export `heatSpikeUpliftC` so the band can be derived from it.

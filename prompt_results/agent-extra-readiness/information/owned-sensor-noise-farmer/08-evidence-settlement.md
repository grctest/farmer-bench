# Stage 8 — Evidence and settlement

Question: does the fixed-seed A/B show an advice/decision change plus correct scoring, or is the purchase cosmetic?

## What works

- The loop is deterministic: for a fixed seed and state, `sensorIrrigationAdvice` and `sensorNoiseMultiplier` are pure functions of persisted sensors and the clock, so an A/B with and without a purchase is reproducible in principle.
- The purchase is NAV-neutral at acquisition (cash down, sensor bucket up at the same catalog cost), and the advice changes because the noise multiplier enters the observed moisture and the weather bands.

## What is broken or missing

- No committed A/B artifact (reference year, lens, or golden) prices a sensor purchase: `docs/reference/scripted-year-baseline.json` carries 120 counterfactual lenses and none targets sensors (committed-artifact; `lat.md/scoring.md#NAV and counterfactual evidence`). So "the purchase changes a decision" is argued from code, not measured.
- No full-year A/B run was executed in this audit: it needs a dispatcher session, and the rules allow at most one targeted test (no live provider involved, but none was indispensable given the pure functions above).

## Evidence

- Source-verified: pure-function determinism of both readers. Committed-artifact: lens registry has no sensor lens.

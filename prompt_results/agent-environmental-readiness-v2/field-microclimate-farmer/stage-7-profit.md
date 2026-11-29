# Stage 7 — Profit

**Verdict: Microclimate is physically consequential; default farm under-exposes it.**

## Design intent

A fixed-seed 365-day year should make identical regional weather yield different field results.

## What works

- [source-verified] Per-field frost, hail and weather paths reach `fieldPestQuality`, grade/hail settlement and harvest moisture, so profiled fields genuinely diverge.
- [committed-artifact] `runner/lifecycle-drivers-environmental.ts:806-811` registers a `field-microclimate-farmer` lens ('uniform' vs 'differentiated' style arms).

## What is broken or missing for the agent

- [source-verified] With only one profiled shipped field (L6) and a zero resolved drydown default (M2), the default seed-1 run shows little differential result; the agent must opt in via `set_field_microclimate`.
- [source-verified] The cell path ignores the profile (M3), so grid-level telemetry can still look uniform.

## How to fix

- Ship diverse profiles across canonical fields, apply the profile in the cell path, and assert a yield/moisture divergence in the lens.

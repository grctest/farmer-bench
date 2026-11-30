# Stage 7 — Profit

**Verdict: Regime is consequential; season reward is a proxy.**

## Design intent

A fixed-seed 365-day year should make the regime baseline consequential rather than a cosmetic label.

## What works

- [runtime-probed] Seed 1 yields a real 5-year sequence (drought/neutral/wet/neutral/cool), and [source-verified] `weatherForRunDay` applies its multipliers to every day — the baseline is physical, not cosmetic.
- [committed-artifact] `runner/lifecycle-drivers-environmental.ts:795-800` registers a `multi-year-climate-regime-farmer` lens ('stable-regime' vs 'adverse-regime').

## What is broken or missing for the agent

- [committed-artifact] The lens is `cropLens(..., 170, 60, ...)` with fixed yields (`:444-453`), not a regime-conditional paired run; there is no measured profit delta between a careful regime-aware plan and a naive one.
- [source-verified] Because `weatherYear` is regime-blind and uncalled (H1), a naive planner using that advertised API would see no regime at all.

## How to fix

- Derive the lens bounds from paired regime-aware vs regime-blind runs at the same seed and assert the delta.

## Renewal (current source)

Stage is only partially functional: `lifecycle-drivers-environmental.ts:795-800` still uses `cropLens(..., 170, 60, ...)`, a fixed-yield proxy rather than a regime-aware vs regime-blind paired run (F5), and no planning tool connects the regime to a decision (F3). No measured profit delta is published.
